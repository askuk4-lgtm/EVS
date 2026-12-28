"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Bell, Cpu, Droplets, Fan, Monitor, Radio, Thermometer, Waves } from "lucide-react";
import { BuzzerStatusPill, FilterStatusPill, SensorStatusPill } from "@/components/shared/status-pill";
import { Badge } from "@/components/ui/badge";
import type { DeviceConfig, TelemetryReading } from "@/lib/telemetry/schema";
import { cn } from "@/lib/utils";

function ModuleCard({
  label,
  icon,
  children,
  active = false,
  className,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "panel-inset flex flex-col justify-between p-3.5 transition-colors",
        active && "border-lime/35",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{label}</span>
        <span className={active ? "text-lime" : "text-subtle"}>{icon}</span>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function DeviceBench({
  reading,
  config,
  running,
}: {
  reading: TelemetryReading;
  config: DeviceConfig;
  running: boolean;
}) {
  const filterOn = reading.filter_status === "on";
  const buzzerOn = reading.buzzer_status === "on";
  const smoke = reading.smoke_anomaly_active;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">Simulated Hardware Bench · ESP32 Node</span>
        <Badge variant="secondary" className="text-[9px]">No physical device attached</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <ModuleCard label="Dust Sensor" icon={<Radio className="size-4" />} active={smoke}>
          <div className="flex items-baseline gap-1.5">
            <span className="mono-value text-[22px] font-semibold text-foreground">
              {reading.dust_adc_raw}
            </span>
            <span className="text-[10px] text-subtle">ADC</span>
          </div>
          <p className="mono-value mt-1 text-[11px] text-cyan">
            ≈ {reading.dust_estimate_ug_m3.toFixed(1)} µg/m³
          </p>
          <div className="mt-2"><SensorStatusPill quality={reading.sensor_quality} /></div>
        </ModuleCard>

        <ModuleCard label="Temp / Humidity" icon={<Thermometer className="size-4" />}>
          <div className="flex items-baseline gap-2">
            <span className="mono-value text-[20px] font-semibold text-amber">
              {reading.temperature_c.toFixed(1)}°
            </span>
            <span className="text-border-strong">/</span>
            <span className="mono-value text-[20px] font-semibold text-cyan">
              {reading.relative_humidity_pct.toFixed(0)}%
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[10px] text-subtle">
            <Droplets className="size-3" /> Simulated I²C environmental sensor
          </p>
        </ModuleCard>

        <ModuleCard label="OLED Display" icon={<Monitor className="size-4" />} active>
          <div className="rounded border border-[#2e3a32] bg-[#060908] p-2 font-mono text-[10px] leading-relaxed text-lime">
            <div className="flex justify-between">
              <span>AQI*</span>
              <span className="font-semibold">{Math.round(reading.aqi_value)}</span>
            </div>
            <div className="flex justify-between text-cyan">
              <span>FAN</span>
              <span>{filterOn ? "RUN" : "IDLE"}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>MODE</span>
              <span>{config.operating_mode === "manual" ? "MAN" : "AUTO"}</span>
            </div>
          </div>
          <p className="mt-1.5 text-[9px] text-subtle">*Illustrative demo index</p>
        </ModuleCard>
      </div>

      {/* Bus + ESP32 core */}
      <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-border bg-[#0d110f] px-4 py-4">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-lime/35 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-around">
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              className="size-1 rounded-full bg-lime"
              animate={running ? { opacity: [0.2, 1, 0.2], scale: [0.8, 1.3, 0.8] } : { opacity: 0.25 }}
              transition={{ duration: 1.6, delay: i * 0.28, repeat: running ? Infinity : 0 }}
            />
          ))}
        </div>
        <div className="relative z-10 flex items-center gap-3 rounded-lg border border-lime/40 bg-[#141a16] px-4 py-2.5 shadow-[0_0_24px_rgba(183,243,59,0.06)]">
          <div className="flex size-9 items-center justify-center rounded-md border border-lime/40 bg-lime/10 text-lime">
            <Cpu className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-wide text-foreground">ESP32 CONTROLLER</span>
              <span className={cn("size-1.5 rounded-full", running ? "bg-lime animate-pulse-lime" : "bg-subtle")} />
            </div>
            <p className="mono-value text-[10px] text-subtle">
              {config.device_id} · {running ? "rule engine active" : "paused"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ModuleCard label="Buzzer" icon={<Bell className="size-4" />} active={buzzerOn}>
          <div className="flex items-center justify-between gap-2">
            <BuzzerStatusPill on={buzzerOn} muted={config.buzzer_muted} alertActive={reading.aqi_value > config.high_pollution_threshold} />
            {buzzerOn && (
              <span className="flex items-center gap-1 text-lime">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="size-1 rounded-full bg-rose"
                    animate={{ scale: [0.6, 1.6, 0.6], opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 0.7, delay: i * 0.15, repeat: Infinity }}
                  />
                ))}
              </span>
            )}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[10px] text-subtle">
            <Waves className="size-3" /> {config.buzzer_muted ? "Muted — alert remains active" : "Follows high pollution alert"}
          </p>
        </ModuleCard>

        <ModuleCard label="Air Filter / Fan" icon={<Fan className="size-4" />} active={filterOn}>
          <div className="flex items-center justify-between gap-2">
            <FilterStatusPill on={filterOn} manual={reading.manual_override} />
            <motion.div
              animate={filterOn ? { rotate: 360 } : { rotate: 0 }}
              transition={filterOn ? { duration: 1.4, repeat: Infinity, ease: "linear" } : { duration: 0.2 }}
              className={filterOn ? "text-lime" : "text-subtle"}
            >
              <Fan className="size-5" />
            </motion.div>
          </div>
          <p className="mt-2 text-[10px] text-subtle">
            {filterOn ? "Removing simulated particulates" : `Auto start ≥ ${config.high_pollution_threshold} demo idx`}
          </p>
        </ModuleCard>
      </div>
    </div>
  );
}
