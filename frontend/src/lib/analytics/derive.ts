import type {
  AqiCategory,
  DeviceConfig,
  FilterActivation,
  TelemetryReading,
} from "@/lib/telemetry/schema";
import { clamp, downsample, round } from "@/lib/utils";

export type TimeRange = "1h" | "6h" | "24h" | "7d";

export const TIME_RANGES: { value: TimeRange; label: string; ms: number }[] = [
  { value: "1h", label: "1 hour", ms: 60 * 60 * 1000 },
  { value: "6h", label: "6 hours", ms: 6 * 60 * 60 * 1000 },
  { value: "24h", label: "24 hours", ms: 24 * 60 * 60 * 1000 },
  { value: "7d", label: "7 days", ms: 7 * 24 * 60 * 60 * 1000 },
];

export function rangeMs(range: TimeRange): number {
  return TIME_RANGES.find((item) => item.value === range)?.ms ?? 24 * 60 * 60 * 1000;
}

export function filterByRange(
  history: TelemetryReading[],
  range: TimeRange,
  referenceTime?: number,
): TelemetryReading[] {
  const now = referenceTime ?? history[history.length - 1]?.timestamp ?? Date.now();
  const cutoff = now - rangeMs(range);
  return history.filter((reading) => reading.timestamp >= cutoff);
}

export interface ChartPoint {
  timestamp: number;
  aqi: number;
  pre_filtration_aqi: number;
  dust_estimate_ug_m3: number;
  temperature_c: number;
  relative_humidity_pct: number;
  filter_status: number;
  humidity: number;
  temperature: number;
}

export function toChartData(readings: TelemetryReading[], maxPoints = 110): ChartPoint[] {
  const sampled = downsample(readings, maxPoints);
  return sampled.map((reading) => ({
    timestamp: reading.timestamp,
    aqi: reading.aqi_value,
    pre_filtration_aqi: reading.pre_filtration_aqi,
    dust_estimate_ug_m3: reading.dust_estimate_ug_m3,
    temperature_c: reading.temperature_c,
    relative_humidity_pct: reading.relative_humidity_pct,
    filter_status: reading.filter_status === "on" ? 1 : 0,
    humidity: reading.relative_humidity_pct,
    temperature: reading.temperature_c,
  }));
}

export interface HourlyPattern {
  hour: number;
  label: string;
  avgAqi: number;
  peakAqi: number;
  avgTemperature: number;
  avgHumidity: number;
  samples: number;
}

export function getHourlyPatterns(readings: TelemetryReading[]): HourlyPattern[] {
  const buckets = new Map<number, TelemetryReading[]>();
  for (const reading of readings) {
    const hour = new Date(reading.timestamp).getUTCHours();
    const list = buckets.get(hour) ?? [];
    list.push(reading);
    buckets.set(hour, list);
  }
  return Array.from({ length: 24 }, (_, hour) => {
    const list = buckets.get(hour) ?? [];
    const avg = (fn: (r: TelemetryReading) => number) =>
      list.length === 0 ? 0 : round(list.reduce((sum, r) => sum + fn(r), 0) / list.length, 1);
    return {
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      avgAqi: avg((r) => r.aqi_value),
      peakAqi: list.length === 0 ? 0 : round(Math.max(...list.map((r) => r.aqi_value)), 1),
      avgTemperature: avg((r) => r.temperature_c),
      avgHumidity: avg((r) => r.relative_humidity_pct),
      samples: list.length,
    };
  });
}

export interface DailyPattern {
  label: string;
  dateKey: string;
  avgAqi: number;
  peakAqi: number;
  avgTemperature: number;
  avgHumidity: number;
  filterMinutes: number;
  samples: number;
}

export function getDailyPatterns(readings: TelemetryReading[]): DailyPattern[] {
  const buckets = new Map<string, TelemetryReading[]>();
  for (const reading of readings) {
    const date = new Date(reading.timestamp);
    const dateKey = date.toISOString().slice(0, 10);
    const list = buckets.get(dateKey) ?? [];
    list.push(reading);
    buckets.set(dateKey, list);
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, list]) => {
      const avg = (fn: (r: TelemetryReading) => number) =>
        round(list.reduce((sum, r) => sum + fn(r), 0) / list.length, 1);
      const filterSeconds = list.reduce(
        (sum, r, index) =>
          sum + (r.filter_status === "on" ? (list[index + 1]?.timestamp ?? r.timestamp) - r.timestamp : 0) / 1000,
        0,
      );
      return {
        dateKey,
        label: new Date(`${dateKey}T12:00:00Z`).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          timeZone: "UTC",
        }),
        avgAqi: avg((r) => r.aqi_value),
        peakAqi: round(Math.max(...list.map((r) => r.aqi_value)), 1),
        avgTemperature: avg((r) => r.temperature_c),
        avgHumidity: avg((r) => r.relative_humidity_pct),
        filterMinutes: round(filterSeconds / 60, 1),
        samples: list.length,
      };
    });
}

export interface CategoryShare {
  category: AqiCategory;
  label: string;
  percentage: number;
  sampleCount: number;
  color: string;
}

const CATEGORY_COLORS: Record<AqiCategory, string> = {
  good: "#B7F33B",
  moderate: "#E8D44D",
  warning: "#F59E0B",
  high: "#F43F5E",
};

export function getCategoryDistribution(
  readings: TelemetryReading[],
  config: DeviceConfig,
): CategoryShare[] {
  const counts: Record<AqiCategory, number> = { good: 0, moderate: 0, warning: 0, high: 0 };
  for (const reading of readings) {
    counts[reading.aqi_category] += 1;
  }
  const total = Math.max(1, readings.length);
  return (["good", "moderate", "warning", "high"] as const).map((category) => ({
    category,
    label: category === "high" ? "High pollution" : category.charAt(0).toUpperCase() + category.slice(1),
    percentage: round((counts[category] / total) * 100, 1),
    sampleCount: counts[category],
    color: CATEGORY_COLORS[category],
  }));
}

export interface SpikeRecord {
  timestamp: number;
  aqi: number;
  delta: number;
  dustUgM3: number;
  smoke: boolean;
}

export function getPollutionSpikes(readings: TelemetryReading[], threshold = 38): SpikeRecord[] {
  const spikes: SpikeRecord[] = [];
  for (let i = 1; i < readings.length; i += 1) {
    const current = readings[i];
    const prev = readings[i - 1];
    if (!current || !prev) continue;
    const windowStart = current.timestamp - 15 * 60 * 1000;
    const baseline = readings.find((r) => r.timestamp >= windowStart)?.aqi_value ?? prev.aqi_value;
    const delta = current.aqi_value - baseline;
    if (delta >= threshold) {
      const last = spikes[spikes.length - 1];
      if (last && current.timestamp - last.timestamp < 30 * 60 * 1000) {
        if (current.aqi_value > last.aqi) {
          spikes[spikes.length - 1] = {
            timestamp: current.timestamp,
            aqi: current.aqi_value,
            delta: round(delta, 1),
            dustUgM3: current.dust_estimate_ug_m3,
            smoke: current.smoke_anomaly_active,
          };
        }
      } else {
        spikes.push({
          timestamp: current.timestamp,
          aqi: current.aqi_value,
          delta: round(delta, 1),
          dustUgM3: current.dust_estimate_ug_m3,
          smoke: current.smoke_anomaly_active,
        });
      }
    }
  }
  return spikes;
}

export interface FiltrationComparison {
  avgBefore: number;
  avgAfter: number;
  improvementPct: number;
  peakImprovementPct: number;
  samples: number;
  series: { timestamp: number; before: number; after: number }[];
}

export function getBeforeAfterFiltration(readings: TelemetryReading[]): FiltrationComparison {
  const active = readings.filter((r) => r.filter_status === "on");
  if (active.length === 0) {
    return {
      avgBefore: 0,
      avgAfter: 0,
      improvementPct: 0,
      peakImprovementPct: 0,
      samples: 0,
      series: [],
    };
  }
  const sampled = downsample(active, 80);
  const series = sampled.map((r) => ({
    timestamp: r.timestamp,
    before: r.pre_filtration_aqi,
    after: r.post_filtration_aqi,
  }));
  const avgBefore = round(
    active.reduce((sum, r) => sum + r.pre_filtration_aqi, 0) / active.length,
    1,
  );
  const avgAfter = round(
    active.reduce((sum, r) => sum + r.post_filtration_aqi, 0) / active.length,
    1,
  );
  const peak = Math.max(
    0,
    ...active.map((r) =>
      r.pre_filtration_aqi > 0
        ? ((r.pre_filtration_aqi - r.post_filtration_aqi) / r.pre_filtration_aqi) * 100
        : 0,
    ),
  );
  return {
    avgBefore,
    avgAfter,
    improvementPct: avgBefore > 0 ? round(((avgBefore - avgAfter) / avgBefore) * 100, 1) : 0,
    peakImprovementPct: round(peak, 1),
    samples: active.length,
    series,
  };
}

export interface FilterFrequency {
  activations: number;
  completedCycles: number;
  totalRuntimeSec: number;
  avgCycleSec: number;
  automaticActivations: number;
  manualActivations: number;
  anomalyActivations: number;
}

export function getFilterFrequency(
  activations: FilterActivation[],
  readings: TelemetryReading[],
): FilterFrequency {
  const completed = activations.filter((a) => a.ended_at !== null);
  const avg = completed.length
    ? round(completed.reduce((sum, a) => sum + a.duration_sec, 0) / completed.length, 1)
    : 0;
  const runtimeFromReadings = readings.reduce((sum, r, index) => {
    if (r.filter_status !== "on") return sum;
    const next = readings[index + 1];
    const stepSeconds = next ? Math.min(300, (next.timestamp - r.timestamp) / 1000) : 0;
    return sum + stepSeconds;
  }, 0);
  return {
    activations: activations.length,
    completedCycles: completed.length,
    totalRuntimeSec: round(runtimeFromReadings, 0),
    avgCycleSec: avg,
    automaticActivations: activations.filter((a) => a.trigger === "automatic").length,
    manualActivations: activations.filter((a) => a.trigger === "manual").length,
    anomalyActivations: activations.filter((a) => a.trigger === "smoke_anomaly").length,
  };
}

export function pearsonCorrelation(x: number[], y: number[]): number | null {
  const n = Math.min(x.length, y.length);
  if (n < 4) return null;
  const meanX = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const meanY = y.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = (x[i] ?? 0) - meanX;
    const dy = (y[i] ?? 0) - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return null;
  return clamp(num / Math.sqrt(denX * denY), -1, 1);
}

export interface Correlations {
  humidityAqi: number | null;
  temperatureAqi: number | null;
  humidityTemperature: number | null;
  samples: number;
}

export function getCorrelations(readings: TelemetryReading[]): Correlations {
  const aqi = readings.map((r) => r.aqi_value);
  const humidity = readings.map((r) => r.relative_humidity_pct);
  const temperature = readings.map((r) => r.temperature_c);
  return {
    humidityAqi: pearsonCorrelation(humidity, aqi),
    temperatureAqi: pearsonCorrelation(temperature, aqi),
    humidityTemperature: pearsonCorrelation(humidity, temperature),
    samples: readings.length,
  };
}

export function summarize(readings: TelemetryReading[]): {
  avgAqi: number;
  peakAqi: number;
  minAqi: number;
  avgTemperature: number;
  avgHumidity: number;
  avgDustUgM3: number;
} {
  if (readings.length === 0) {
    return { avgAqi: 0, peakAqi: 0, minAqi: 0, avgTemperature: 0, avgHumidity: 0, avgDustUgM3: 0 };
  }
  const avg = (fn: (r: TelemetryReading) => number) =>
    round(readings.reduce((sum, r) => sum + fn(r), 0) / readings.length, 1);
  return {
    avgAqi: avg((r) => r.aqi_value),
    peakAqi: round(Math.max(...readings.map((r) => r.aqi_value)), 1),
    minAqi: round(Math.min(...readings.map((r) => r.aqi_value)), 1),
    avgTemperature: avg((r) => r.temperature_c),
    avgHumidity: avg((r) => r.relative_humidity_pct),
    avgDustUgM3: avg((r) => r.dust_estimate_ug_m3),
  };
}
