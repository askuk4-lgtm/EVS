import {
  EVENT_META,
  type AqiCategory,
  type BuzzerStatus,
  type DeviceConfig,
  type EventRecord,
  type FilterActivation,
  type FilterStatus,
  type SimulationControls,
  type TelemetryReading,
} from "@/lib/telemetry/schema";
import { clamp, downsample, round } from "@/lib/utils";

/**
 * Demo calibration model. These constants are illustrative only:
 * the ESP32 dust sensor output is not a certified particulate monitor,
 * and the derived index is not an official AQI.
 */
export const ADC_MIN = 0;
export const ADC_MAX = 4095;
export const ADC_BASELINE = 120;
export const ADC_UG_M3_PER_COUNT = 0.145;

export function adcToConcentration(adc: number): number {
  return Math.max(0, (adc - ADC_BASELINE) * ADC_UG_M3_PER_COUNT);
}

export function concentrationToAdc(concentration: number): number {
  return clamp(Math.round(ADC_BASELINE + concentration / ADC_UG_M3_PER_COUNT), ADC_MIN, ADC_MAX);
}

/** Piecewise illustrative mapping from estimated µg/m³ to demo index. */
export function concentrationToDemoAqi(ugM3: number): number {
  const value = Math.max(0, ugM3);
  if (value <= 35) return round((value / 35) * 50, 1);
  if (value <= 75) return round(50 + ((value - 35) / 40) * 50, 1);
  if (value <= 115) return round(100 + ((value - 75) / 40) * 50, 1);
  if (value <= 250) return round(150 + ((value - 115) / 135) * 150, 1);
  return round(clamp(300 + (value - 250) * 1.5, 0, 500), 1);
}

/** Slider (0–100) to unfiltered ambient particulate estimate (µg/m³). */
export function pollutionLevelToAmbient(level: number): number {
  return Math.pow(clamp(level, 0, 100) / 100, 1.55) * 240;
}

export function getAqiCategory(aqi: number, config: DeviceConfig): AqiCategory {
  if (aqi <= 50) return "good";
  if (aqi <= config.warning_threshold) return "moderate";
  if (aqi <= config.high_pollution_threshold) return "warning";
  return "high";
}

export interface EngineFlags {
  warning_active: boolean;
  high_active: boolean;
  sensor_anomaly_active: boolean;
  smoke_event_id: string | null;
}

export interface EngineState {
  concentration: number;
  ambient_concentration: number;
  spike: number;
  smoke_ticks: number;
  temperature_c: number;
  relative_humidity_pct: number;
  filter_status: FilterStatus;
  buzzer_status: BuzzerStatus;
  below_recovery_sec: number;
  filter_runtime_sec: number;
  total_filter_runtime_sec: number;
  current_activation: FilterActivation | null;
  activations: FilterActivation[];
  history: TelemetryReading[];
  events: EventRecord[];
  flags: EngineFlags;
  sequence: number;
}

export interface StepResult {
  state: EngineState;
  reading: TelemetryReading;
  newEvents: EventRecord[];
}

const MAX_HISTORY = 4500;
const MAX_EVENTS = 240;
const MAX_ACTIVATIONS = 120;
const FILTRATION_EFFICIENCY = 0.16;

function makeEvent(
  state: EngineState,
  type: EventRecord["type"],
  timestamp: number,
  aqiValue: number,
  detail?: string,
): EventRecord {
  const meta = EVENT_META[type];
  state.sequence += 1;
  return {
    id: `evt-${timestamp}-${state.sequence}`,
    type,
    severity: meta.severity,
    title: meta.label,
    description: detail ?? meta.description,
    timestamp,
    // Informational lifecycle events (filtration ON/OFF) are completed logs,
    // not outstanding alerts that need acknowledgement.
    status: meta.severity === "info" ? "resolved" : "active",
    acknowledged: false,
    aqi_value: round(aqiValue, 1),
  };
}

function setEventStatus(
  events: EventRecord[],
  type: EventRecord["type"],
  status: EventRecord["status"],
  detail?: string,
): EventRecord[] {
  let changed = false;
  const next = events.map((event) => {
    if (event.type === type && event.status === "active") {
      changed = true;
      return {
        ...event,
        status,
        description: detail ?? event.description,
      };
    }
    return event;
  });
  return changed ? next : events;
}

function pushEvents(existing: EventRecord[], additions: EventRecord[]): EventRecord[] {
  if (additions.length === 0) return existing;
  return [...additions.reverse(), ...existing].slice(0, MAX_EVENTS);
}

function compactHistory(history: TelemetryReading[], now: number): TelemetryReading[] {
  if (history.length <= MAX_HISTORY) return history;
  const cutoff = now - 24 * 60 * 60 * 1000;
  const older = history.filter((reading) => reading.timestamp < cutoff);
  const recent = history.filter((reading) => reading.timestamp >= cutoff);
  const compactedOlder = downsample(older, 700);
  const cappedRecent = recent.slice(-3200);
  return [...compactedOlder, ...cappedRecent];
}

export function createEngineState(initial: {
  timestamp: number;
  config: DeviceConfig;
  controls: SimulationControls;
}): EngineState {
  const ambient = pollutionLevelToAmbient(initial.controls.pollution_level);
  return {
    concentration: ambient,
    ambient_concentration: ambient,
    spike: 0,
    smoke_ticks: 0,
    temperature_c: initial.controls.temperature_target,
    relative_humidity_pct: initial.controls.humidity_target,
    filter_status: "off",
    buzzer_status: "off",
    below_recovery_sec: 0,
    filter_runtime_sec: 0,
    total_filter_runtime_sec: 0,
    current_activation: null,
    activations: [],
    history: [],
    events: [],
    flags: {
      warning_active: false,
      high_active: false,
      sensor_anomaly_active: false,
      smoke_event_id: null,
    },
    sequence: 0,
  };
}

/**
 * Advances the simulated device by dtSec simulated seconds and returns the new
 * engine state, the validated-shape telemetry reading, and any newly emitted events.
 */
export function stepEngine(
  state: EngineState,
  config: DeviceConfig,
  controls: SimulationControls,
  dtSec: number,
  timestamp: number,
  rng: () => number = Math.random,
): StepResult {
  const dt = clamp(dtSec, 0.1, 900);
  const newEvents: EventRecord[] = [];
  let events = state.events;
  let activations = state.activations;
  let currentActivation = state.current_activation;
  let filterStatus = state.filter_status;
  let belowRecoverySec = state.below_recovery_sec;
  let filterRuntimeSec = state.filter_runtime_sec;
  let totalRuntimeSec = state.total_filter_runtime_sec;
  let flags = { ...state.flags };

  // 1. Environmental source model
  const ambientSource = pollutionLevelToAmbient(controls.pollution_level);
  const spike = state.spike * Math.exp(-dt / 16);
  const smokeActive = state.smoke_ticks > 0;
  const smokeTicks = Math.max(0, state.smoke_ticks - dt);
  const smokeBoost =
    smokeActive && smokeTicks > 0 ? 135 + 20 * Math.sin(timestamp / 4000) : 0;
  const unfilteredConcentration = ambientSource + spike + smokeBoost;

  const effectiveSource =
    filterStatus === "on"
      ? unfilteredConcentration * FILTRATION_EFFICIENCY
      : unfilteredConcentration;
  const tau = filterStatus === "on" ? 5.5 : 4.5;
  const easing = 1 - Math.exp(-dt / tau);
  const noiseAmplitude = (0.6 + unfilteredConcentration * 0.008) * clamp(dt, 0.2, 5);
  const concentration = Math.max(
    0,
    state.concentration + (effectiveSource - state.concentration) * easing +
      (rng() - 0.5) * noiseAmplitude,
  );

  // 2. Temperature / humidity drift with light sensor noise
  const tempEase = 1 - Math.exp(-dt / 9);
  const humidityEase = 1 - Math.exp(-dt / 11);
  const temperatureC = round(
    state.temperature_c +
      (controls.temperature_target - state.temperature_c) * tempEase +
      (rng() - 0.5) * 0.14 * clamp(dt, 0.2, 4),
    2,
  );
  const relativeHumidityPct = clamp(
    round(
      state.relative_humidity_pct +
        (controls.humidity_target - state.relative_humidity_pct) * humidityEase +
        (filterStatus === "on" ? -0.12 * (1 - Math.exp(-dt / 25)) : 0) +
        (rng() - 0.5) * 0.28 * clamp(dt, 0.2, 4),
      2,
    ),
    0,
    100,
  );

  // 3. Sensor model — raw ADC is the measurement, estimate & demo index derive from it
  const dustAdcRaw = clamp(
    Math.round(concentrationToAdc(concentration) + (rng() - 0.5) * 4),
    ADC_MIN,
    ADC_MAX,
  );
  const dustEstimateUgM3 = round(adcToConcentration(dustAdcRaw), 2);
  const aqiValue = concentrationToDemoAqi(dustEstimateUgM3);
  const preFiltrationAqi = concentrationToDemoAqi(unfilteredConcentration);
  const sensorQuality =
    smokeActive || dustAdcRaw >= 4050 ? "degraded" : "nominal";

  // 4. Threshold crossing events and hysteresis-based adaptive control
  const wasWarning = flags.warning_active;
  const isWarning = aqiValue > config.warning_threshold;
  if (isWarning && !wasWarning) {
    const event = makeEvent(
      state,
      "pollution_warning",
      timestamp,
      aqiValue,
      `Estimated demo index reached ${Math.round(aqiValue)} — above the ${config.warning_threshold} warning threshold.`,
    );
    newEvents.push(event);
    flags.warning_active = true;
  } else if (!isWarning && wasWarning && aqiValue <= config.warning_threshold - 5) {
    events = setEventStatus(
      events,
      "pollution_warning",
      "resolved",
      "Estimated demo index returned below the warning threshold.",
    );
    flags.warning_active = false;
  }

  const wasHigh = flags.high_active;
  const isHigh = aqiValue > config.high_pollution_threshold;
  if (isHigh && !wasHigh) {
    const event = makeEvent(
      state,
      "high_pollution_alert",
      timestamp,
      aqiValue,
      `Estimated demo index reached ${Math.round(aqiValue)} — above the ${config.high_pollution_threshold} high pollution threshold.`,
    );
    newEvents.push(event);
    flags.high_active = true;
  } else if (!isHigh && wasHigh && aqiValue <= config.high_pollution_threshold - 8) {
    events = setEventStatus(
      events,
      "high_pollution_alert",
      "resolved",
      "Estimated demo index fell below the high pollution threshold.",
    );
    flags.high_active = false;
  }

  if (sensorQuality !== "nominal" && !flags.sensor_anomaly_active) {
    const event = makeEvent(
      state,
      "sensor_anomaly",
      timestamp,
      aqiValue,
      smokeActive
        ? "Smoke particulates are saturating the simulated dust sensor signal; readings are flagged degraded."
        : "Dust ADC signal approached the upper ADC limit; readings are flagged degraded.",
    );
    newEvents.push(event);
    flags.sensor_anomaly_active = true;
  } else if (sensorQuality === "nominal" && flags.sensor_anomaly_active) {
    events = setEventStatus(
      events,
      "sensor_anomaly",
      "resolved",
      "Dust sensor signal returned to nominal operating range.",
    );
    flags.sensor_anomaly_active = false;
  }

  if (smokeActive && flags.smoke_event_id === null) {
    const event = makeEvent(
      state,
      "smoke_anomaly",
      timestamp,
      aqiValue,
      "Experimental smoke anomaly injected into the simulated environment.",
    );
    flags.smoke_event_id = event.id;
    newEvents.push(event);
  } else if (!smokeActive && flags.smoke_event_id !== null) {
    events = events.map((event) =>
      event.id === flags.smoke_event_id
        ? {
            ...event,
            status: "resolved",
            description: "Experimental smoke anomaly dissipated.",
          }
        : event,
    );
    flags.smoke_event_id = null;
  }

  // Buzzer follows the alert, but muting or disabling silences the output only.
  const buzzerStatus: BuzzerStatus =
    isHigh && config.buzzer_enabled && !config.buzzer_muted ? "on" : "off";
  const aqiCategory = getAqiCategory(aqiValue, config);

  const turnFilterOn = (trigger: FilterActivation["trigger"]) => {
    filterStatus = "on";
    belowRecoverySec = 0;
    filterRuntimeSec = 0;
    const activation: FilterActivation = {
      id: `act-${timestamp}-${state.sequence + 1}`,
      started_at: timestamp,
      ended_at: null,
      duration_sec: 0,
      peak_aqi: aqiValue,
      trigger,
    };
    state.sequence += 1;
    currentActivation = activation;
    activations = [activation, ...activations].slice(0, MAX_ACTIVATIONS);
    const event = makeEvent(
      state,
      "filtration_activated",
      timestamp,
      aqiValue,
      `${trigger === "manual" ? "Manual override" : "Automatic adaptive control"} switched the air filter ON at demo index ${Math.round(aqiValue)}.`,
    );
    newEvents.push(event);
  };

  const turnFilterOff = (reason: string) => {
    if (currentActivation) {
      const ended: FilterActivation = {
        ...currentActivation,
        ended_at: timestamp,
        duration_sec: round((timestamp - currentActivation.started_at) / 1000, 1),
      };
      activations = activations.map((item) =>
        item.id === ended.id ? ended : item,
      );
      currentActivation = null;
    }
    filterStatus = "off";
    belowRecoverySec = 0;
    filterRuntimeSec = 0;
    const event = makeEvent(
      state,
      "filtration_deactivated",
      timestamp,
      aqiValue,
      reason,
    );
    newEvents.push(event);
  };

  if (config.operating_mode === "manual") {
    if (config.manual_filter_on && filterStatus === "off") {
      turnFilterOn("manual");
    } else if (!config.manual_filter_on && filterStatus === "on") {
      turnFilterOff("Manual override switched the air filter OFF.");
    } else if (filterStatus === "on") {
      filterRuntimeSec += dt;
      totalRuntimeSec += dt;
      if (currentActivation) {
        currentActivation = {
          ...currentActivation,
          duration_sec: round((timestamp - currentActivation.started_at) / 1000, 1),
          peak_aqi: Math.max(currentActivation.peak_aqi, aqiValue),
        };
        activations = activations.map((item) =>
          item.id === currentActivation?.id ? currentActivation : item,
        );
      }
    }
  } else {
    if (filterStatus === "off" && aqiValue >= config.high_pollution_threshold) {
      turnFilterOn(smokeActive ? "smoke_anomaly" : "automatic");
    } else if (filterStatus === "on") {
      filterRuntimeSec += dt;
      totalRuntimeSec += dt;
      if (currentActivation) {
        currentActivation = {
          ...currentActivation,
          duration_sec: round((timestamp - currentActivation.started_at) / 1000, 1),
          peak_aqi: Math.max(currentActivation.peak_aqi, aqiValue),
        };
        activations = activations.map((item) =>
          item.id === currentActivation?.id ? currentActivation : item,
        );
      }
      if (aqiValue < config.recovery_threshold) {
        belowRecoverySec += dt;
      } else {
        belowRecoverySec = 0;
      }
      if (belowRecoverySec >= config.recovery_duration_sec) {
        turnFilterOff(
          `Readings stayed below the ${config.recovery_threshold} recovery threshold for ${config.recovery_duration_sec}s (hysteresis satisfied).`,
        );
      }
    }
  }

  const reading: TelemetryReading = {
    device_id: config.device_id,
    timestamp,
    dust_adc_raw: dustAdcRaw,
    dust_estimate_ug_m3: dustEstimateUgM3,
    temperature_c: temperatureC,
    relative_humidity_pct: relativeHumidityPct,
    aqi_value: aqiValue,
    aqi_source: "simulated_estimate",
    filter_status: filterStatus,
    buzzer_status: buzzerStatus,
    operating_mode: config.operating_mode,
    sensor_quality: sensorQuality,
    aqi_category: aqiCategory,
    ambient_estimate_ug_m3: round(unfilteredConcentration, 2),
    pre_filtration_aqi: preFiltrationAqi,
    post_filtration_aqi: aqiValue,
    manual_override: config.operating_mode === "manual",
    smoke_anomaly_active: smokeActive && smokeTicks > 0,
  };

  events = pushEvents(events, newEvents);
  const history = compactHistory([...state.history, reading], timestamp);

  return {
    state: {
      ...state,
      concentration,
      ambient_concentration: ambientSource,
      spike,
      smoke_ticks: smokeTicks,
      temperature_c: temperatureC,
      relative_humidity_pct: relativeHumidityPct,
      filter_status: filterStatus,
      buzzer_status: buzzerStatus,
      below_recovery_sec: belowRecoverySec,
      filter_runtime_sec: filterRuntimeSec,
      total_filter_runtime_sec: totalRuntimeSec,
      current_activation: currentActivation,
      activations,
      history,
      events,
      flags,
    },
    reading,
    newEvents,
  };
}

export function applyPollutionSpike(state: EngineState, magnitude = 115): EngineState {
  return {
    ...state,
    spike: Math.min(260, state.spike + magnitude),
  };
}

export function applySmokeAnomaly(state: EngineState, durationSec = 18): EngineState {
  return {
    ...state,
    smoke_ticks: Math.max(state.smoke_ticks, durationSec),
  };
}

export function getRecoveryProgressPct(
  state: EngineState,
  config: DeviceConfig,
  aqi: number,
): number {
  if (state.filter_status !== "on" || aqi >= config.recovery_threshold) return 0;
  return clamp((state.below_recovery_sec / config.recovery_duration_sec) * 100, 0, 100);
}

/** Generates 7 days of coherent simulated history using the same rule engine. */
export function generateSeedHistory(
  config: DeviceConfig,
  controls: SimulationControls,
  anchorTimestamp: number,
): EngineState {
  let state = createEngineState({ timestamp: anchorTimestamp - 7 * 24 * 60 * 60 * 1000, config, controls });
  const seedRng = mulberry32Seeded(0xa31702);
  const stepMs = 5 * 60 * 1000; // 5-minute resolution
  const steps = (7 * 24 * 60) / 5;
  const historicalRecoveryConfig: DeviceConfig = {
    ...config,
    recovery_duration_sec: 600, // 10 minutes at 5-minute resolution
  };

  for (let i = 0; i < steps; i += 1) {
    const timestamp = anchorTimestamp - 7 * 24 * 60 * 60 * 1000 + i * stepMs;
    const hourOfDay = new Date(timestamp).getUTCHours() + new Date(timestamp).getUTCMinutes() / 60;
    // Diurnal pattern: morning & evening traffic peaks, cleaner overnight.
    const morningPeak = Math.exp(-Math.pow((hourOfDay - 8.2) / 2.1, 2)) * 26;
    const eveningPeak = Math.exp(-Math.pow((hourOfDay - 18.1) / 2.6, 2)) * 21;
    const dayWave = Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2);
    const slowDrift = Math.sin(i / 47) * 7 + Math.sin(i / 173) * 5;
    const eventSpike =
      (i === 412 || i === 890 || i === 1290 || i === 1710 || i === 1940)
        ? 55 + seedRng() * 35
        : 0;
    const pollutionLevel = clamp(
      19 + morningPeak + eveningPeak + slowDrift + eventSpike + (seedRng() - 0.5) * 5,
      4,
      96,
    );
    const temperatureTarget = 21.5 + dayWave * 4.2 + Math.sin(i / 61) * 1.2;
    const humidityTarget = 48 - dayWave * 9 + Math.sin(i / 83) * 4;
    const steppedControls: SimulationControls = {
      ...controls,
      pollution_level: pollutionLevel,
      temperature_target: temperatureTarget,
      humidity_target: humidityTarget,
    };
    state = stepEngine(
      state,
      historicalRecoveryConfig,
      steppedControls,
      stepMs / 1000,
      timestamp,
      seedRng,
    ).state;
  }

  return state;
}

function mulberry32Seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
