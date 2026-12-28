"use client";

import * as React from "react";
import {
  CloudFog,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Zap,
} from "lucide-react";
import { AirflowVisualization } from "@/components/shared/airflow-visualization";
import { EventTimeline } from "@/components/shared/event-list";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { DeviceBench } from "@/components/simulation/device-bench";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { pollutionLevelToAmbient } from "@/lib/simulation/engine";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { clamp, formatClock } from "@/lib/utils";

export default function DeviceSimulationPage() {
  const reading = useAeronicsStore((state) => state.latest);
  const config = useAeronicsStore((state) => state.config);
  const controls = useAeronicsStore((state) => state.controls);
  const events = useAeronicsStore((state) => state.events);
  const recoveryProgress = useAeronicsStore((state) => state.recovery_progress_pct);
  const simulationTime = useAeronicsStore((state) => state.simulation_time);
  const setControls = useAeronicsStore((state) => state.setControls);
  const updateConfig = useAeronicsStore((state) => state.updateConfig);
  const start = useAeronicsStore((state) => state.start);
  const pause = useAeronicsStore((state) => state.pause);
  const reset = useAeronicsStore((state) => state.reset);
  const triggerSpike = useAeronicsStore((state) => state.triggerSpike);
  const triggerSmokeAnomaly = useAeronicsStore((state) => state.triggerSmokeAnomaly);
  const acknowledgeEvent = useAeronicsStore((state) => state.acknowledgeEvent);

  if (!reading) return null;

  const aqiPct = clamp((reading.aqi_value / 220) * 100, 0, 100);
  const warningPct = clamp((config.warning_threshold / 220) * 100, 0, 100);
  const highPct = clamp((config.high_pollution_threshold / 220) * 100, 0, 100);
  const recoveryPct = clamp((config.recovery_threshold / 220) * 100, 0, 100);
  const improvementPct =
    reading.pre_filtration_aqi > 0
      ? clamp(
          ((reading.pre_filtration_aqi - reading.post_filtration_aqi) /
            reading.pre_filtration_aqi) *
            100,
          0,
          100,
        )
      : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Device Simulation / Interactive Test Bench"
        title="Simulate the AERONICS node"
        description="Change environmental inputs and watch the ESP32 rule engine, alerts, buzzer and filtration respond in real time. Every control feeds the shared telemetry state."
        badge={<Badge variant="default">DEMO SIMULATION</Badge>}
        actions={
          <>
            <Button size="sm" onClick={controls.running ? pause : start}>
              {controls.running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              {controls.running ? "Pause simulation" : "Start simulation"}
            </Button>
            <Button variant="outline" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" /> Reset simulation
            </Button>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <SectionCard
            title="ESP32 device bench"
            subtitle="Visual representation of the simulated controller and peripheral modules"
            actions={
              <Badge variant={controls.running ? "default" : "secondary"}>
                {controls.running ? "Running" : "Paused"}
              </Badge>
            }
          >
            <DeviceBench reading={reading} config={config} running={controls.running} />
          </SectionCard>

          <SectionCard
            title="Animated airflow"
            subtitle="Polluted air entering the filter and cleaner air leaving the outlet"
          >
            <AirflowVisualization
              active={reading.filter_status === "on"}
              efficiencyPct={84}
              aqi={reading.aqi_value}
            />
          </SectionCard>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <SectionCard
            title="Environmental controls"
            subtitle="Changes are applied immediately to the shared simulation state"
            actions={
              <div className="w-[110px]">
                <Select
                  value={String(config.simulation_speed)}
                  onValueChange={(value) => updateConfig({ simulation_speed: Number(value) })}
                >
                  <SelectTrigger className="h-7 text-[11px]" aria-label="Simulation speed">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.5">0.5× speed</SelectItem>
                    <SelectItem value="1">1× speed</SelectItem>
                    <SelectItem value="2">2× speed</SelectItem>
                    <SelectItem value="4">4× speed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            }
          >
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="pollution-slider" className="text-xs font-medium text-foreground">
                    Ambient pollution
                  </Label>
                  <span className="mono-value text-xs font-semibold text-lime">
                    {controls.pollution_level.toFixed(0)}%
                    <span className="ml-1.5 text-[10px] font-normal text-subtle">
                      ≈ {pollutionLevelToAmbient(controls.pollution_level).toFixed(0)} µg/m³ source
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    aria-label="Decrease pollution"
                    onClick={() =>
                      setControls({ pollution_level: clamp(controls.pollution_level - 5, 0, 100) })
                    }
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <Slider
                    id="pollution-slider"
                    aria-label="Ambient pollution level"
                    value={[controls.pollution_level]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={([value]) => setControls({ pollution_level: value ?? 0 })}
                  />
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    aria-label="Increase pollution"
                    onClick={() =>
                      setControls({ pollution_level: clamp(controls.pollution_level + 5, 0, 100) })
                    }
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: "Clean", value: 20 },
                    { label: "Moderate", value: 48 },
                    { label: "Warning", value: 65 },
                    { label: "Severe", value: 85 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setControls({ pollution_level: preset.value })}
                      className="rounded border border-border bg-surface-2 px-2 py-0.5 text-[10px] text-muted transition-colors hover:border-lime/40 hover:text-lime cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="temp-slider" className="text-xs font-medium text-foreground">
                    Temperature target
                  </Label>
                  <span className="mono-value text-xs font-semibold text-amber">
                    {controls.temperature_target.toFixed(1)} °C
                  </span>
                </div>
                <Slider
                  id="temp-slider"
                  aria-label="Temperature target"
                  className="mt-2.5"
                  value={[controls.temperature_target]}
                  min={5}
                  max={45}
                  step={0.5}
                  onValueChange={([value]) => setControls({ temperature_target: value ?? 23.5 })}
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="humidity-slider" className="text-xs font-medium text-foreground">
                    Relative humidity target
                  </Label>
                  <span className="mono-value text-xs font-semibold text-cyan">
                    {controls.humidity_target.toFixed(0)} %
                  </span>
                </div>
                <Slider
                  id="humidity-slider"
                  aria-label="Relative humidity target"
                  className="mt-2.5"
                  value={[controls.humidity_target]}
                  min={10}
                  max={95}
                  step={1}
                  onValueChange={([value]) => setControls({ humidity_target: value ?? 46 })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-border pt-4">
                <Button variant="secondary" size="sm" onClick={triggerSpike}>
                  <Zap className="size-3.5" /> Pollution spike
                </Button>
                <Button variant="destructive" size="sm" onClick={triggerSmokeAnomaly}>
                  <CloudFog className="size-3.5" /> Smoke anomaly
                </Button>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Immediate device response"
            subtitle="Threshold crossing, buzzer and hysteresis state"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Current demo index</span>
                <span className="mono-value font-semibold text-foreground">
                  {Math.round(reading.aqi_value)} <span className="text-subtle">/ {config.high_pollution_threshold} activation</span>
                </span>
              </div>
              <div className="relative h-2 w-full rounded-full bg-surface-3">
                <div
                  className="h-full rounded-full bg-lime transition-[width] duration-300"
                  style={{ width: `${aqiPct}%` }}
                />
                <span
                  className="absolute top-[-3px] h-3.5 w-px bg-cyan"
                  style={{ left: `${recoveryPct}%` }}
                  title={`Recovery ${config.recovery_threshold}`}
                />
                <span
                  className="absolute top-[-3px] h-3.5 w-px bg-orange"
                  style={{ left: `${warningPct}%` }}
                  title={`Warning ${config.warning_threshold}`}
                />
                <span
                  className="absolute top-[-3px] h-3.5 w-px bg-rose"
                  style={{ left: `${highPct}%` }}
                  title={`High ${config.high_pollution_threshold}`}
                />
              </div>
              <div className="flex justify-between text-[9px] uppercase tracking-wider text-subtle">
                <span>0</span>
                <span className="text-cyan">Recovery {config.recovery_threshold}</span>
                <span className="text-orange">Warning {config.warning_threshold}</span>
                <span className="text-rose">High {config.high_pollution_threshold}</span>
              </div>

              {reading.filter_status === "on" && (
                <div className="rounded-md border border-lime/25 bg-lime/[0.05] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-lime">Filtration active · est. {improvementPct.toFixed(0)}% reduction</span>
                    <span className="mono-value text-muted">{formatClock(reading.timestamp)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                    <span>Recovery hysteresis</span>
                    <span className="mono-value">
                      {recoveryProgress.toFixed(0)}% of {config.recovery_duration_sec}s below {config.recovery_threshold}
                    </span>
                  </div>
                  <Progress value={recoveryProgress} className="mt-1.5" />
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Recent simulated events" subtitle="Latest rule-engine decisions">
            <EventTimeline events={events.slice(0, 4)} now={simulationTime} onAcknowledge={acknowledgeEvent} compact />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
