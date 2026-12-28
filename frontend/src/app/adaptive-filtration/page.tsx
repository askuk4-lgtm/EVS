"use client";

import * as React from "react";
import Link from "next/link";
import { BellOff, Fan, Gauge, Settings2, Timer, Wind } from "lucide-react";
import { AirflowVisualization, ParticleRemovalChamber } from "@/components/shared/airflow-visualization";
import { ActivationHistory } from "@/components/shared/activation-history";
import { EventTimeline } from "@/components/shared/event-list";
import { BuzzerStatusPill, FilterStatusPill } from "@/components/shared/status-pill";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatTile } from "@/components/shared/stat-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { formatDuration } from "@/lib/utils";

export default function AdaptiveFiltrationPage() {
  const reading = useAeronicsStore((state) => state.latest);
  const config = useAeronicsStore((state) => state.config);
  const events = useAeronicsStore((state) => state.events);
  const activations = useAeronicsStore((state) => state.activations);
  const filterRuntimeSec = useAeronicsStore((state) => state.filter_runtime_sec);
  const recoveryProgress = useAeronicsStore((state) => state.recovery_progress_pct);
  const simulationTime = useAeronicsStore((state) => state.simulation_time);
  const updateConfig = useAeronicsStore((state) => state.updateConfig);
  const acknowledgeEvent = useAeronicsStore((state) => state.acknowledgeEvent);

  if (!reading) return null;

  const filterOn = reading.filter_status === "on";
  const improvementPct =
    reading.pre_filtration_aqi > 0
      ? Math.max(
          0,
          ((reading.pre_filtration_aqi - reading.post_filtration_aqi) /
            reading.pre_filtration_aqi) *
            100,
        )
      : 0;
  const totalRuntime = activations.reduce((sum, a) => sum + a.duration_sec, 0) + filterRuntimeSec;
  const filtrationEvents = events.filter(
    (e) => e.type === "filtration_activated" || e.type === "filtration_deactivated",
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Adaptive Filtration / Control Centre"
        title="Filtration control centre"
        description="Rule-based automatic control with hysteresis, manual override and transparent before/after estimates."
        badge={reading.manual_override ? <Badge variant="warning">MANUAL OVERRIDE ACTIVE</Badge> : <Badge variant="default">DEMO SIMULATION</Badge>}
        actions={
          <Button variant="secondary" size="sm" asChild>
            <Link href="/configuration"><Settings2 className="size-3.5" /> Configure thresholds</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Filter status" value={filterOn ? "ON" : "OFF"} hint={reading.operating_mode} icon={<Fan className={filterOn ? "size-4 animate-spin-slow text-lime" : "size-4"} />} accent={filterOn ? "lime" : "default"} />
        <StatTile label="Current pollution" value={Math.round(reading.aqi_value)} hint="Demo index at sensor" icon={<Gauge className="size-4" />} accent={reading.aqi_value > config.high_pollution_threshold ? "rose" : "default"} />
        <StatTile label="Before filtration" value={Math.round(reading.pre_filtration_aqi)} hint="Estimated source level" icon={<Wind className="size-4" />} accent="amber" />
        <StatTile label="After filtration" value={Math.round(reading.post_filtration_aqi)} hint="Estimated sensor level" icon={<Wind className="size-4" />} accent="cyan" />
        <StatTile label="Total operating time" value={formatDuration(totalRuntime)} hint={`${activations.length} logged cycles`} icon={<Timer className="size-4" />} accent="lime" />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <SectionCard
            title="Particle removal visualisation"
            subtitle="Simulated particulates captured by the filter media while the fan runs"
            actions={<FilterStatusPill on={filterOn} manual={reading.manual_override} />}
          >
            <ParticleRemovalChamber active={filterOn} improvementPct={improvementPct} />
            <div className="mt-3">
              <AirflowVisualization active={filterOn} efficiencyPct={84} aqi={reading.aqi_value} />
            </div>
          </SectionCard>

          <SectionCard title="Activation history" subtitle="Automatic, manual and smoke-triggered cycles">
            <ActivationHistory activations={activations} max={10} />
          </SectionCard>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <SectionCard title="Operating mode" subtitle="Automatic adapts to thresholds; manual overrides them">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateConfig({ operating_mode: "automatic" })}
                  className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    config.operating_mode === "automatic"
                      ? "border-lime/45 bg-lime/10 text-lime"
                      : "border-border bg-surface-2 text-muted hover:text-foreground"
                  }`}
                >
                  <div className="text-[12px] font-semibold">Automatic</div>
                  <div className="mt-0.5 text-[10px] opacity-80">Hysteresis control</div>
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig({ operating_mode: "manual" })}
                  className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    config.operating_mode === "manual"
                      ? "border-amber/45 bg-amber/10 text-amber"
                      : "border-border bg-surface-2 text-muted hover:text-foreground"
                  }`}
                >
                  <div className="text-[12px] font-semibold">Manual</div>
                  <div className="mt-0.5 text-[10px] opacity-80">Direct override</div>
                </button>
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/60 px-3 py-2.5">
                <div>
                  <Label htmlFor="manual-filter" className="text-xs font-medium text-foreground">
                    Manual fan power
                  </Label>
                  <p className="mt-0.5 text-[10px] text-subtle">
                    {config.operating_mode === "automatic"
                      ? "Switch to Manual mode to take control"
                      : "Directly switches the filter ON or OFF"}
                  </p>
                </div>
                <Switch
                  id="manual-filter"
                  checked={filterOn}
                  disabled={config.operating_mode !== "manual"}
                  onCheckedChange={(checked) => updateConfig({ manual_filter_on: checked })}
                  aria-label="Manual filter power"
                />
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/60 px-3 py-2.5">
                <div>
                  <Label htmlFor="buzzer-mute" className="text-xs font-medium text-foreground">
                    Mute buzzer
                  </Label>
                  <p className="mt-0.5 text-[10px] text-subtle">
                    Silences output only — does not clear the alert
                  </p>
                </div>
                <Switch
                  id="buzzer-mute"
                  checked={config.buzzer_muted}
                  onCheckedChange={(checked) => updateConfig({ buzzer_muted: checked })}
                  aria-label="Mute buzzer"
                />
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Buzzer output</span>
                <BuzzerStatusPill
                  on={reading.buzzer_status === "on"}
                  muted={config.buzzer_muted}
                  alertActive={reading.aqi_value > config.high_pollution_threshold}
                />
              </div>
              {config.buzzer_muted && reading.aqi_value > config.high_pollution_threshold && (
                <div className="flex items-start gap-2 rounded-md border border-rose/25 bg-rose/[0.06] p-2.5 text-[10px] text-rose">
                  <BellOff className="mt-0.5 size-3.5 shrink-0" />
                  Buzzer muted while high pollution alert remains active.
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Hysteresis & thresholds" subtitle="Prevents rapid ON/OFF switching">
            <div className="space-y-2.5 text-[11px]">
              <div className="flex justify-between"><span className="text-muted">Auto activation ≥</span><span className="mono-value text-rose">{config.high_pollution_threshold}</span></div>
              <div className="flex justify-between"><span className="text-muted">Recovery threshold &lt;</span><span className="mono-value text-cyan">{config.recovery_threshold}</span></div>
              <div className="flex justify-between"><span className="text-muted">Recovery hold time</span><span className="mono-value text-foreground">{config.recovery_duration_sec}s</span></div>
              <div className="flex justify-between"><span className="text-muted">Warning threshold &gt;</span><span className="mono-value text-orange">{config.warning_threshold}</span></div>
            </div>
            <div className="mt-4 border-t border-border pt-3">
              <div className="flex items-center justify-between text-[10px] text-muted">
                <span>Recovery progress</span>
                <span className="mono-value text-lime">{recoveryProgress.toFixed(0)}%</span>
              </div>
              <Progress value={recoveryProgress} className="mt-1.5" />
              <p className="mt-2 text-[10px] leading-relaxed text-subtle">
                {filterOn
                  ? reading.aqi_value < config.recovery_threshold
                    ? `Below recovery threshold — holding for ${config.recovery_duration_sec}s before switching OFF.`
                    : "Above recovery threshold — filter remains ON."
                  : "Filter idle. Automatic mode activates at the high pollution threshold."}
              </p>
            </div>
          </SectionCard>

          <SectionCard title="Filtration events" subtitle="Activations and deactivations">
            <EventTimeline events={filtrationEvents.slice(0, 5)} now={simulationTime} compact />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
