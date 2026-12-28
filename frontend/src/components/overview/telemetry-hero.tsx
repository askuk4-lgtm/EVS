"use client";

import { Bell, Cpu, Droplets, Gauge, Thermometer, Wind } from "lucide-react";
import { AqiGauge } from "@/components/shared/aqi-gauge";
import { BuzzerStatusPill, FilterStatusPill, SensorStatusPill } from "@/components/shared/status-pill";
import { Badge } from "@/components/ui/badge";
import type { TelemetryReading, DeviceConfig } from "@/lib/telemetry/schema";
import { ADC_BASELINE, ADC_UG_M3_PER_COUNT } from "@/lib/simulation/engine";
import { formatClock, formatRelativeAge } from "@/lib/utils";

export function TelemetryHero({
  reading,
  config,
  now,
}: {
  reading: TelemetryReading;
  config: DeviceConfig;
  now: number;
}) {
  const alertActive = reading.aqi_value > config.high_pollution_threshold;
  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <div className="panel flex flex-col items-center justify-center px-5 py-5">
        <div className="flex w-full items-center justify-between">
          <span className="eyebrow">Air Quality Index</span>
          <Badge variant="secondary" className="text-[9px]">Demo estimate</Badge>
        </div>
        <AqiGauge
          aqi={reading.aqi_value}
          category={reading.aqi_category}
          config={config}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Dust Sensor · Raw ADC</span>
            <Cpu className="size-4 text-subtle" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="mono-value text-[28px] font-semibold leading-none text-foreground">
              {reading.dust_adc_raw}
            </span>
            <span className="text-[11px] text-subtle">/ 4095</span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-subtle">
            12-bit analog sample. Raw ADC is not an official AQI or µg/m³ value.
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Estimated Particulates</span>
            <Gauge className="size-4 text-subtle" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="mono-value text-[28px] font-semibold leading-none text-cyan">
              {reading.dust_estimate_ug_m3.toFixed(1)}
            </span>
            <span className="text-xs text-subtle">µg/m³</span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-subtle">
            Demo calibration from ADC baseline {ADC_BASELINE} · {ADC_UG_M3_PER_COUNT} µg/m³ per count.
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Temperature</span>
            <Thermometer className="size-4 text-amber" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="mono-value text-[28px] font-semibold leading-none text-foreground">
              {reading.temperature_c.toFixed(1)}
            </span>
            <span className="text-xs text-subtle">°C</span>
          </div>
          <p className="mt-2 text-[10px] text-subtle">Simulated T/H sensor · target {config.device_name}</p>
        </div>

        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Relative Humidity</span>
            <Droplets className="size-4 text-cyan" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="mono-value text-[28px] font-semibold leading-none text-foreground">
              {reading.relative_humidity_pct.toFixed(1)}
            </span>
            <span className="text-xs text-subtle">%</span>
          </div>
          <p className="mt-2 text-[10px] text-subtle">Ambient moisture estimate</p>
        </div>

        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Air Filter</span>
            <Wind className="size-4 text-lime" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <FilterStatusPill on={reading.filter_status === "on"} manual={reading.manual_override} />
          </div>
          <p className="mt-2 text-[10px] text-subtle">
            {reading.manual_override ? "Manual override active" : `Auto · activates ≥ ${config.high_pollution_threshold}`}
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Buzzer</span>
            <Bell className="size-4 text-rose" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <BuzzerStatusPill
              on={reading.buzzer_status === "on"}
              muted={config.buzzer_muted}
              alertActive={alertActive}
            />
          </div>
          <p className="mt-2 text-[10px] text-subtle">
            {config.buzzer_muted
              ? "Muted — alert is still active"
              : config.buzzer_enabled
                ? `Sounds above ${config.high_pollution_threshold}`
                : "Disabled in configuration"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-border bg-surface-2/40 px-4 py-2.5 xl:col-span-2">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Device Status</span>
          <Badge variant="default" className="gap-1.5">
            <span className="size-1.5 rounded-full bg-lime animate-pulse-lime" />
            Demo simulation active
          </Badge>
          <span className="text-[11px] text-subtle">ESP32 hardware not connected</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Sensor</span>
          <SensorStatusPill quality={reading.sensor_quality} />
        </div>
        <div className="flex items-center gap-2">
          <span className="eyebrow">AQ Source</span>
          <span className="mono-value text-[11px] text-muted">{reading.aqi_source}</span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-[11px] text-muted">
          <span className="eyebrow">Last updated</span>
          <span className="mono-value text-foreground">{formatClock(reading.timestamp)}</span>
          <span className="text-subtle">({formatRelativeAge(reading.timestamp, now)})</span>
        </div>
      </div>
    </div>
  );
}
