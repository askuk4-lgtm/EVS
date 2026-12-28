"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, CloudFog, Cpu, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { AqiTrendChart } from "@/components/charts/aqi-trend-chart";
import { TemperatureHumidityChart } from "@/components/charts/temperature-humidity-chart";
import { SensorStatusPill, BuzzerStatusPill, FilterStatusPill } from "@/components/shared/status-pill";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTelemetryRange } from "@/hooks/use-telemetry-queries";
import { toChartData } from "@/lib/analytics/derive";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { formatClock } from "@/lib/utils";

export default function LiveMonitoringPage() {
  const reading = useAeronicsStore((state) => state.latest);
  const config = useAeronicsStore((state) => state.config);
  const controls = useAeronicsStore((state) => state.controls);
  const start = useAeronicsStore((state) => state.start);
  const pause = useAeronicsStore((state) => state.pause);
  const reset = useAeronicsStore((state) => state.reset);
  const triggerSpike = useAeronicsStore((state) => state.triggerSpike);
  const triggerSmokeAnomaly = useAeronicsStore((state) => state.triggerSmokeAnomaly);
  const { data: readings } = useTelemetryRange("1h");
  const chartData = React.useMemo(() => toChartData(readings, 80), [readings]);

  if (!reading) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Live Monitoring / Simulated Stream"
        title="Real-time sensor telemetry"
        description="Every field updates from the shared simulation engine. Raw ADC, calibrated estimate and the illustrative demo index are kept strictly separate."
        badge={<Badge variant="default">DEMO SIMULATION · NOT ESP32</Badge>}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={controls.running ? pause : start}>
              {controls.running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              {controls.running ? "Pause stream" : "Resume stream"}
            </Button>
            <Button variant="outline" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" /> Reset
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/device-simulation">Open simulator</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: "Demo AQI index", value: Math.round(reading.aqi_value), unit: "derived", accent: "text-lime" },
          { label: "Raw dust ADC", value: reading.dust_adc_raw, unit: "/ 4095", accent: "text-foreground" },
          { label: "Estimated dust", value: reading.dust_estimate_ug_m3.toFixed(1), unit: "µg/m³", accent: "text-cyan" },
          { label: "Temperature", value: reading.temperature_c.toFixed(1), unit: "°C", accent: "text-amber" },
          { label: "Humidity", value: reading.relative_humidity_pct.toFixed(1), unit: "%", accent: "text-cyan" },
          {
            label: "Pre-filtration est.",
            value: Math.round(reading.pre_filtration_aqi),
            unit: "demo idx",
            accent: "text-foreground",
          },
        ].map((item) => (
          <div key={item.label} className="panel p-3.5">
            <div className="eyebrow">{item.label}</div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className={`mono-value text-[24px] font-semibold leading-none ${item.accent}`}>
                {item.value}
              </span>
              <span className="text-[10px] text-subtle">{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
        <span className="eyebrow">Quick Inject</span>
        <Button variant="outline" size="sm" onClick={triggerSpike}>
          <Zap className="size-3.5" /> Pollution spike
        </Button>
        <Button variant="destructive" size="sm" onClick={triggerSmokeAnomaly}>
          <CloudFog className="size-3.5" /> Smoke anomaly
        </Button>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <FilterStatusPill on={reading.filter_status === "on"} manual={reading.manual_override} />
          <BuzzerStatusPill
            on={reading.buzzer_status === "on"}
            muted={config.buzzer_muted}
            alertActive={reading.aqi_value > config.high_pollution_threshold}
          />
          <SensorStatusPill quality={reading.sensor_quality} />
        </div>
      </div>

      <SectionCard
        title="Live air-quality stream"
        subtitle="Rolling 1-hour window · simulated readings appended every second"
        actions={
          <Badge variant={controls.running ? "default" : "secondary"}>
            {controls.running ? "Streaming" : "Paused"}
          </Badge>
        }
      >
        <AqiTrendChart data={chartData} config={config} height={260} />
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard title="Temperature & humidity stream" className="xl:col-span-7">
          <TemperatureHumidityChart data={chartData} height={220} />
        </SectionCard>

        <SectionCard title="Shared telemetry payload" subtitle="Zod-validated contract used by both simulation and future ESP32 provider" className="xl:col-span-5">
          <div className="panel-inset max-h-[260px] overflow-auto p-3">
            <pre className="mono-value text-[10.5px] leading-relaxed text-muted">
              {JSON.stringify(reading, null, 2)}
            </pre>
          </div>
          <p className="mt-2.5 text-[10px] leading-relaxed text-subtle">
            <code className="text-cyan">dust_adc_raw</code> is the raw analog sample;{" "}
            <code className="text-cyan">dust_estimate_ug_m3</code> is a calibrated demo estimate;{" "}
            <code className="text-cyan">aqi_value</code> is labelled{" "}
            <code className="text-lime">{reading.aqi_source}</code>.
          </p>
        </SectionCard>
      </div>

      <SectionCard title="Device & transport status" subtitle="Prepared for FastAPI + MQTT ESP32 integration without faking connectivity">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="panel-inset p-3.5">
            <div className="flex items-center gap-2"><Cpu className="size-4 text-lime" /><span className="text-xs font-semibold">Active provider</span></div>
            <p className="mono-value mt-2 text-[12px] text-foreground">SimulationDataProvider</p>
            <p className="mt-1 text-[11px] text-subtle">connection: demo_simulation</p>
          </div>
          <div className="panel-inset p-3.5">
            <div className="flex items-center gap-2"><Activity className="size-4 text-amber" /><span className="text-xs font-semibold">Hardware link</span></div>
            <p className="mono-value mt-2 text-[12px] text-amber">disconnected</p>
            <p className="mt-1 text-[11px] text-subtle">No ESP32, MQTT broker or FastAPI backend</p>
          </div>
          <div className="panel-inset p-3.5">
            <div className="flex items-center gap-2"><Activity className="size-4 text-cyan" /><span className="text-xs font-semibold">Last reading</span></div>
            <p className="mono-value mt-2 text-[12px] text-foreground">{formatClock(reading.timestamp)}</p>
            <p className="mt-1 text-[11px] text-subtle">Device ID: {reading.device_id}</p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
