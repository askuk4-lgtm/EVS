import { z } from "zod";

/**
 * Shared telemetry contract for AERONICS.
 * Raw ADC values are intentionally kept separate from estimated particle
 * concentration and the illustrative demo AQI index.
 */
export const AqiCategorySchema = z.enum(["good", "moderate", "warning", "high"]);
export type AqiCategory = z.infer<typeof AqiCategorySchema>;

export const AqiSourceSchema = z.enum([
  "simulated_estimate",
  "esp32_estimate",
  "certified_reference",
]);
export type AqiSource = z.infer<typeof AqiSourceSchema>;

export const ConnectionStateSchema = z.enum([
  "demo_simulation",
  "connecting",
  "connected",
  "disconnected",
  "error",
]);
export type ConnectionState = z.infer<typeof ConnectionStateSchema>;

export const SensorQualitySchema = z.enum(["nominal", "degraded", "fault"]);
export type SensorQuality = z.infer<typeof SensorQualitySchema>;

export const FilterStatusSchema = z.enum(["off", "on"]);
export type FilterStatus = z.infer<typeof FilterStatusSchema>;

export const BuzzerStatusSchema = z.enum(["off", "on"]);
export type BuzzerStatus = z.infer<typeof BuzzerStatusSchema>;

export const OperatingModeSchema = z.enum(["automatic", "manual"]);
export type OperatingMode = z.infer<typeof OperatingModeSchema>;

export const TelemetryReadingSchema = z.object({
  device_id: z.string().min(1),
  timestamp: z.number().int().positive(),
  /** 12-bit ESP32 ADC sample (0–4095). Not an AQI or µg/m³ value. */
  dust_adc_raw: z.number().min(0).max(4095),
  /** Calibrated demo estimate derived from the raw dust ADC sample. */
  dust_estimate_ug_m3: z.number().min(0).max(1000),
  temperature_c: z.number().min(-20).max(80),
  relative_humidity_pct: z.number().min(0).max(100),
  /** Illustrative demo index derived from dust_estimate_ug_m3. */
  aqi_value: z.number().min(0).max(500),
  aqi_source: AqiSourceSchema,
  filter_status: FilterStatusSchema,
  buzzer_status: BuzzerStatusSchema,
  operating_mode: OperatingModeSchema,
  sensor_quality: SensorQualitySchema,
  aqi_category: AqiCategorySchema,
  /** Estimated concentration entering the filter (pre-filtration). */
  ambient_estimate_ug_m3: z.number().min(0).max(1000),
  /** Estimated demo AQI before the active filtration stage. */
  pre_filtration_aqi: z.number().min(0).max(500),
  /** Estimated demo AQI at the sensor (post-filtration when filter is ON). */
  post_filtration_aqi: z.number().min(0).max(500),
  manual_override: z.boolean(),
  smoke_anomaly_active: z.boolean(),
});

export type TelemetryReading = z.infer<typeof TelemetryReadingSchema>;

export const DeviceConfigSchema = z
  .object({
    device_name: z.string().min(1).max(60),
    device_id: z.string().min(3).max(40),
    warning_threshold: z.number().int().min(40).max(140),
    high_pollution_threshold: z.number().int().min(80).max(300),
    recovery_threshold: z.number().int().min(10).max(100),
    recovery_duration_sec: z.number().int().min(2).max(60),
    operating_mode: OperatingModeSchema,
    manual_filter_on: z.boolean(),
    buzzer_enabled: z.boolean(),
    buzzer_muted: z.boolean(),
    simulation_speed: z.number().min(0.5).max(4),
  })
  .superRefine((value, ctx) => {
    if (value.recovery_threshold >= value.warning_threshold) {
      ctx.addIssue({
        code: "custom",
        path: ["recovery_threshold"],
        message: "Recovery threshold must be below the warning threshold.",
      });
    }
    if (value.warning_threshold >= value.high_pollution_threshold) {
      ctx.addIssue({
        code: "custom",
        path: ["warning_threshold"],
        message: "Warning threshold must be below the high pollution threshold.",
      });
    }
  });

export type DeviceConfig = z.infer<typeof DeviceConfigSchema>;

export const EventTypeSchema = z.enum([
  "pollution_warning",
  "high_pollution_alert",
  "filtration_activated",
  "filtration_deactivated",
  "sensor_anomaly",
  "smoke_anomaly",
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const EventSeveritySchema = z.enum(["info", "warning", "critical", "anomaly"]);
export type EventSeverity = z.infer<typeof EventSeveritySchema>;

export const EventStatusSchema = z.enum(["active", "resolved"]);
export type EventStatus = z.infer<typeof EventStatusSchema>;

export const EventRecordSchema = z.object({
  id: z.string(),
  type: EventTypeSchema,
  severity: EventSeveritySchema,
  title: z.string(),
  description: z.string(),
  timestamp: z.number().int().positive(),
  status: EventStatusSchema,
  acknowledged: z.boolean(),
  aqi_value: z.number().optional(),
});
export type EventRecord = z.infer<typeof EventRecordSchema>;

export const SimulationControlsSchema = z.object({
  pollution_level: z.number().min(0).max(100),
  temperature_target: z.number().min(5).max(45),
  humidity_target: z.number().min(10).max(95),
  running: z.boolean(),
  smoke_anomaly_ticks: z.number().min(0),
});
export type SimulationControls = z.infer<typeof SimulationControlsSchema>;

export const FilterActivationSchema = z.object({
  id: z.string(),
  started_at: z.number().int().positive(),
  ended_at: z.number().int().positive().nullable(),
  duration_sec: z.number().min(0),
  peak_aqi: z.number().min(0),
  trigger: z.enum(["automatic", "manual", "smoke_anomaly"]),
});
export type FilterActivation = z.infer<typeof FilterActivationSchema>;

export const ProviderErrorSchema = z.object({
  code: z.enum(["NOT_CONNECTED", "STREAM_TIMEOUT", "VALIDATION_FAILED", "HARDWARE_UNAVAILABLE"]),
  message: z.string(),
  timestamp: z.number(),
});
export type ProviderError = z.infer<typeof ProviderErrorSchema>;

export const ProviderSnapshotSchema = z.object({
  connection: ConnectionStateSchema,
  last_error: ProviderErrorSchema.nullable(),
  latest: TelemetryReadingSchema.nullable(),
  history: z.array(TelemetryReadingSchema),
  events: z.array(EventRecordSchema),
  config: DeviceConfigSchema,
  controls: SimulationControlsSchema,
  activations: z.array(FilterActivationSchema),
  filter_runtime_sec: z.number().min(0),
  recovery_progress_pct: z.number().min(0).max(100),
  simulation_time: z.number().int().positive(),
});
export type ProviderSnapshot = z.infer<typeof ProviderSnapshotSchema>;

export const DEFAULT_CONFIG: DeviceConfig = {
  device_name: "AERONICS Node 01",
  device_id: "AER-ESP32-01",
  warning_threshold: 100,
  high_pollution_threshold: 150,
  recovery_threshold: 60,
  recovery_duration_sec: 8,
  operating_mode: "automatic",
  manual_filter_on: false,
  buzzer_enabled: true,
  buzzer_muted: false,
  simulation_speed: 1,
};

export const DEFAULT_CONTROLS: SimulationControls = {
  pollution_level: 24,
  temperature_target: 23.5,
  humidity_target: 46,
  running: true,
  smoke_anomaly_ticks: 0,
};

export const AQI_CATEGORY_META: Record<
  AqiCategory,
  { label: string; shortLabel: string; color: string; textClass: string; bgClass: string; borderClass: string }
> = {
  good: {
    label: "Good air quality",
    shortLabel: "Good",
    color: "#B7F33B",
    textClass: "text-lime",
    bgClass: "bg-lime/10",
    borderClass: "border-lime/30",
  },
  moderate: {
    label: "Moderate particulates",
    shortLabel: "Moderate",
    color: "#E8D44D",
    textClass: "text-amber-300",
    bgClass: "bg-amber-400/10",
    borderClass: "border-amber-400/30",
  },
  warning: {
    label: "Pollution warning",
    shortLabel: "Warning",
    color: "#F59E0B",
    textClass: "text-orange-400",
    bgClass: "bg-orange-500/10",
    borderClass: "border-orange-500/30",
  },
  high: {
    label: "High pollution alert",
    shortLabel: "High pollution",
    color: "#F43F5E",
    textClass: "text-rose-400",
    bgClass: "bg-rose-500/10",
    borderClass: "border-rose-500/30",
  },
};

export const EVENT_META: Record<
  EventType,
  { label: string; severity: EventSeverity; description: string }
> = {
  pollution_warning: {
    label: "Pollution warning",
    severity: "warning",
    description: "Estimated pollution index crossed the configured warning threshold.",
  },
  high_pollution_alert: {
    label: "High pollution alert",
    severity: "critical",
    description: "Estimated pollution index crossed the high pollution threshold.",
  },
  filtration_activated: {
    label: "Filtration activated",
    severity: "info",
    description: "The adaptive air filter started removing particulates.",
  },
  filtration_deactivated: {
    label: "Filtration deactivated",
    severity: "info",
    description: "Readings stayed below recovery threshold for the configured duration.",
  },
  sensor_anomaly: {
    label: "Sensor anomaly",
    severity: "anomaly",
    description: "Dust sensor signal deviated from nominal operating characteristics.",
  },
  smoke_anomaly: {
    label: "Experimental smoke anomaly",
    severity: "anomaly",
    description: "Simulated smoke event injected for test and demonstration purposes.",
  },
};
