import {
  filterByRange,
  getBeforeAfterFiltration,
  getCategoryDistribution,
  getCorrelations,
  getDailyPatterns,
  getFilterFrequency,
  getHourlyPatterns,
  getPollutionSpikes,
  summarize,
  type TimeRange,
} from "@/lib/analytics/derive";
import type {
  DeviceConfig,
  EventRecord,
  FilterActivation,
  TelemetryReading,
} from "@/lib/telemetry/schema";
import { round } from "@/lib/utils";

export type Confidence = "high" | "medium" | "low";

export interface InvestigationFinding {
  id: string;
  kind: "anomaly" | "correlation" | "pattern" | "normal";
  severity: "info" | "warning" | "critical" | "anomaly";
  confidence: Confidence;
  title: string;
  /** Strictly measured / logged values. */
  observed: string;
  /** Transparent rule-based hypothesis — explicitly not a proven cause. */
  possibleExplanation: string;
  evidence: { label: string; value: string }[];
  suggestedAction: string;
  timestamp?: number;
}

export interface InvestigationReport {
  generatedAt: number;
  windowLabel: string;
  observed: {
    samples: number;
    avgAqi: number;
    peakAqi: number;
    avgTemperature: number;
    avgHumidity: number;
    spikes: number;
    highEvents: number;
    smokeEvents: number;
    sensorAnomalies: number;
    filterActivations: number;
  };
  findings: InvestigationFinding[];
  correlations: ReturnType<typeof getCorrelations>;
  disclaimer: string;
}

function correlationStrength(r: number | null): string {
  if (r === null) return "insufficient data";
  const abs = Math.abs(r);
  const strength = abs >= 0.6 ? "strong" : abs >= 0.3 ? "moderate" : "weak";
  return `${strength} ${r >= 0 ? "positive" : "negative"} (r = ${round(r, 2)})`;
}

export function analyzeEnvironment(input: {
  history: TelemetryReading[];
  events: EventRecord[];
  activations: FilterActivation[];
  config: DeviceConfig;
  range: TimeRange;
}): InvestigationReport {
  const { history, events, activations, config, range } = input;
  const readings = filterByRange(history, range);
  const latest = readings[readings.length - 1];
  const summary = summarize(readings);
  const correlations = getCorrelations(readings);
  const spikes = getPollutionSpikes(readings);
  const beforeAfter = getBeforeAfterFiltration(readings);
  const hourly = getHourlyPatterns(readings);
  const daily = getDailyPatterns(readings);
  const category = getCategoryDistribution(readings, config);
  const frequency = getFilterFrequency(activations, readings);
  const windowEvents = events.filter((e) =>
    readings.length > 0
      ? e.timestamp >= (readings[0]?.timestamp ?? 0)
      : true,
  );

  const highEvents = windowEvents.filter((e) => e.type === "high_pollution_alert");
  const smokeEvents = windowEvents.filter((e) => e.type === "smoke_anomaly");
  const sensorEvents = windowEvents.filter((e) => e.type === "sensor_anomaly");

  const findings: InvestigationFinding[] = [];

  if (latest?.smoke_anomaly_active || smokeEvents.length > 0) {
    const smoke = smokeEvents[0];
    findings.push({
      id: "smoke-anomaly",
      kind: "anomaly",
      severity: "anomaly",
      confidence: "high",
      title: "Experimental smoke anomaly detected",
      observed: latest?.smoke_anomaly_active
        ? `Smoke anomaly is active now; estimated index ${Math.round(latest.aqi_value)}, dust ${latest.dust_estimate_ug_m3} µg/m³, sensor quality ${latest.sensor_quality}.`
        : `${smokeEvents.length} simulated smoke anomaly event(s) logged in this window; peak recorded index ${Math.round(Math.max(...smokeEvents.map((e) => e.aqi_value ?? 0)))}.`,
      possibleExplanation:
        "Injected smoke particulate load raises the dust ADC signal far above the ambient baseline and can temporarily degrade sensor signal quality. This is a simulated test input, not an outdoor wildfire detection.",
      evidence: [
        { label: "Events", value: String(smokeEvents.length) },
        { label: "Smoke flag", value: latest?.smoke_anomaly_active ? "Active" : "Cleared" },
        { label: "Sensor quality", value: latest?.sensor_quality ?? "nominal" },
      ],
      suggestedAction:
        "Confirm filtration is running, verify the buzzer is audible (unless intentionally muted), and wait for the recovery hysteresis to clear.",
      timestamp: smoke?.timestamp,
    });
  }

  if (sensorEvents.length > 0) {
    findings.push({
      id: "sensor-anomaly",
      kind: "anomaly",
      severity: "anomaly",
      confidence: "high",
      title: "Dust sensor signal deviation",
      observed: `${sensorEvents.length} sensor anomaly event(s) in the selected window; latest sensor quality is ${latest?.sensor_quality ?? "nominal"}.`,
      possibleExplanation:
        "High particulate concentration or smoke drives the simulated ADC toward its upper limit (4095), reducing calibration confidence. On real hardware this could also indicate lens fouling or an unstable supply.",
      evidence: [
        { label: "Raw ADC", value: String(latest?.dust_adc_raw ?? 0) },
        { label: "ADC ceiling", value: "4095" },
        { label: "Events", value: String(sensorEvents.length) },
      ],
      suggestedAction:
        "Inspect the raw dust_adc_raw trace and treat the estimated concentration as degraded until the signal returns below saturation.",
    });
  }

  if (spikes.length > 0) {
    const strongest = [...spikes].sort((a, b) => b.delta - a.delta)[0];
    if (strongest) {
      findings.push({
        id: "pollution-spikes",
        kind: "anomaly",
        severity: "warning",
        confidence: "high",
        title: "Abrupt pollution spike",
        observed: `${spikes.length} sharp rise(s) detected. Largest increase: +${round(strongest.delta, 0)} demo index points to ${Math.round(strongest.aqi)} at ${new Date(strongest.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.`,
        possibleExplanation:
          "A short-term particulate burst — simulated via the spike or smoke control, or caused by local source emission in a real deployment — can outpace filtration until the source subsides.",
        evidence: [
          { label: "Spike count", value: String(spikes.length) },
          { label: "Peak rise", value: `+${round(strongest.delta, 0)}` },
          { label: "Peak dust", value: `${round(strongest.dustUgM3, 1)} µg/m³` },
        ],
        suggestedAction:
          "Use the spike control to reproduce the event and observe the automatic filter activation and recovery cycle.",
        timestamp: strongest.timestamp,
      });
    }
  }

  if (highEvents.length > 0) {
    findings.push({
      id: "high-pollution",
      kind: "anomaly",
      severity: "critical",
      confidence: "high",
      title: "Repeated high pollution alerts",
      observed: `${highEvents.length} high pollution alert(s) crossed the ${config.high_pollution_threshold} demo threshold. ${category.find((c) => c.category === "high")?.percentage ?? 0}% of samples in this window were in the high category.`,
      possibleExplanation:
        "Ambient particulate load repeatedly exceeded the activation threshold, keeping adaptive filtration engaged and triggering the audible buzzer whenever unmuted.",
      evidence: [
        { label: "High alerts", value: String(highEvents.length) },
        { label: "Activation threshold", value: String(config.high_pollution_threshold) },
        { label: "Recovery threshold", value: String(config.recovery_threshold) },
      ],
      suggestedAction:
        "Review the pollution source slider, check the recovery threshold and duration, and confirm the filter runtime is sufficient to bring levels below recovery.",
    });
  }

  if (correlations.humidityAqi !== null && Math.abs(correlations.humidityAqi) >= 0.2) {
    findings.push({
      id: "humidity-correlation",
      kind: "correlation",
      severity: "info",
      confidence: Math.abs(correlations.humidityAqi) >= 0.5 ? "medium" : "low",
      title: "Humidity ↔ dust correlation",
      observed: `Relative humidity and the estimated demo index show ${correlationStrength(correlations.humidityAqi)} across ${correlations.samples} samples.`,
      possibleExplanation:
        "Higher humidity can promote hygroscopic particle growth and affect optical/charge-based dust sensor response. This is a statistical association in simulated data, not proof of causation.",
      evidence: [
        { label: "r (humidity / index)", value: round(correlations.humidityAqi, 2).toString() },
        { label: "Mean humidity", value: `${summary.avgHumidity}%` },
        { label: "Samples", value: String(correlations.samples) },
      ],
      suggestedAction:
        "Hold pollution steady and sweep the humidity control to isolate moisture effects from particulate load.",
    });
  }

  if (correlations.temperatureAqi !== null && Math.abs(correlations.temperatureAqi) >= 0.2) {
    findings.push({
      id: "temperature-correlation",
      kind: "correlation",
      severity: "info",
      confidence: Math.abs(correlations.temperatureAqi) >= 0.5 ? "medium" : "low",
      title: "Temperature ↔ dust correlation",
      observed: `Temperature and the estimated demo index show ${correlationStrength(correlations.temperatureAqi)} across ${correlations.samples} samples.`,
      possibleExplanation:
        "Diurnal temperature cycles often coincide with traffic and mixing-layer changes, so the two may share a daily rhythm rather than a direct physical link.",
      evidence: [
        { label: "r (temp / index)", value: round(correlations.temperatureAqi, 2).toString() },
        { label: "Mean temperature", value: `${summary.avgTemperature} °C` },
        { label: "Samples", value: String(correlations.samples) },
      ],
      suggestedAction:
        "Compare the hourly pollution and temperature patterns before attributing changes to thermal effects.",
    });
  }

  const peakHour = [...hourly].sort((a, b) => b.avgAqi - a.avgAqi)[0];
  if (peakHour && peakHour.samples > 0 && range !== "1h") {
    findings.push({
      id: "diurnal-pattern",
      kind: "pattern",
      severity: "info",
      confidence: "medium",
      title: "Recurring diurnal pollution pattern",
      observed: `Highest average demo index occurs around ${peakHour.label} (${peakHour.avgAqi} average, ${peakHour.peakAqi} peak).`,
      possibleExplanation:
        "The seeded historical profile includes morning and evening activity peaks, mirroring typical urban particulate cycles. In a live setting these would be compared against local traffic and ventilation schedules.",
      evidence: [
        { label: "Peak hour", value: peakHour.label },
        { label: "Hourly avg", value: String(peakHour.avgAqi) },
        { label: "Daily span", value: `${daily.length} day(s)` },
      ],
      suggestedAction:
        "Use the hourly pattern view to schedule pre-emptive filtration ahead of recurring high-exposure windows.",
    });
  }

  if (beforeAfter.samples > 0) {
    findings.push({
      id: "filtration-effectiveness",
      kind: "pattern",
      severity: "info",
      confidence: "high",
      title: "Observed filtration improvement",
      observed: `While filtration was active, estimated pre-filtration index averaged ${beforeAfter.avgBefore} versus ${beforeAfter.avgAfter} at the sensor — an estimated ${beforeAfter.improvementPct}% reduction across ${beforeAfter.samples} samples.`,
      possibleExplanation:
        "The rule-based engine models an 84% reduction of incoming particulates while the fan runs. Real-world performance depends on filter media, airflow and room volume.",
      evidence: [
        { label: "Before (avg)", value: String(beforeAfter.avgBefore) },
        { label: "After (avg)", value: String(beforeAfter.avgAfter) },
        { label: "Activations", value: String(frequency.activations) },
      ],
      suggestedAction:
        "Inspect the before/after chart in Environmental Analytics and the Adaptive Filtration control centre.",
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: "nominal-baseline",
      kind: "normal",
      severity: "info",
      confidence: "high",
      title: "No anomalies in the selected window",
      observed: `Average demo index ${summary.avgAqi}, peak ${summary.peakAqi}, ${spikes.length} spikes, and ${highEvents.length} high pollution alerts.`,
      possibleExplanation:
        "Conditions remained within the configured thresholds. Rule-based checks found no sensor degradation, abrupt rises, or unusual correlations.",
      evidence: [
        { label: "Mean index", value: String(summary.avgAqi) },
        { label: "Peak index", value: String(summary.peakAqi) },
        { label: "Sensor quality", value: latest?.sensor_quality ?? "nominal" },
      ],
      suggestedAction:
        "Increase pollution or trigger a smoke anomaly in Device Simulation to observe the investigation rules respond.",
    });
  }

  const rangeLabel =
    range === "1h" ? "1 hour" : range === "6h" ? "6 hours" : range === "24h" ? "24 hours" : "7 days";

  return {
    generatedAt: latest?.timestamp ?? Date.now(),
    windowLabel: `Last ${rangeLabel}`,
    observed: {
      samples: readings.length,
      avgAqi: summary.avgAqi,
      peakAqi: summary.peakAqi,
      avgTemperature: summary.avgTemperature,
      avgHumidity: summary.avgHumidity,
      spikes: spikes.length,
      highEvents: highEvents.length,
      smokeEvents: smokeEvents.length,
      sensorAnomalies: sensorEvents.length,
      filterActivations: frequency.activations,
    },
    findings,
    correlations,
    disclaimer:
      "Transparent rule-based explanations over simulated telemetry. No trained AI model or external inference service is connected; possible explanations are hypotheses, not confirmed causes.",
  };
}
