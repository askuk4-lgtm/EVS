"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, BellRing, Fan, SlidersHorizontal } from "lucide-react";
import { AqiTrendChart } from "@/components/charts/aqi-trend-chart";
import { TemperatureHumidityChart } from "@/components/charts/temperature-humidity-chart";
import { CategoryDistributionBar } from "@/components/charts/analytics-charts";
import { TelemetryHero } from "@/components/overview/telemetry-hero";
import { ActivationHistory } from "@/components/shared/activation-history";
import { EventTimeline } from "@/components/shared/event-list";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { TimeRangeControl } from "@/components/shared/time-range-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTelemetryRange } from "@/hooks/use-telemetry-queries";
import {
  getCategoryDistribution,
  getFilterFrequency,
  summarize,
  toChartData,
  type TimeRange,
} from "@/lib/analytics/derive";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { formatDuration } from "@/lib/utils";

export default function OverviewPage() {
  const [range, setRange] = React.useState<TimeRange>("24h");
  const reading = useAeronicsStore((state) => state.latest);
  const config = useAeronicsStore((state) => state.config);
  const events = useAeronicsStore((state) => state.events);
  const activations = useAeronicsStore((state) => state.activations);
  const simulationTime = useAeronicsStore((state) => state.simulation_time);
  const recoveryProgress = useAeronicsStore((state) => state.recovery_progress_pct);
  const acknowledgeEvent = useAeronicsStore((state) => state.acknowledgeEvent);
  const { data: readings } = useTelemetryRange(range);

  const chartData = React.useMemo(() => toChartData(readings), [readings]);
  const summary = React.useMemo(() => summarize(readings), [readings]);
  const distribution = React.useMemo(
    () => getCategoryDistribution(readings, config),
    [readings, config],
  );
  const frequency = React.useMemo(
    () => getFilterFrequency(activations, readings),
    [activations, readings],
  );

  if (!reading) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Overview / Environmental Intelligence"
        title="Air quality at a glance"
        description="Live simulated telemetry from the AERONICS node, with adaptive filtration response and historical context."
        badge={<Badge variant="default">DEMO SIMULATION</Badge>}
        actions={
          <>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/device-simulation">
                <SlidersHorizontal className="size-3.5" /> Control simulation
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/live-monitoring">
                <Activity className="size-3.5" /> Live telemetry
              </Link>
            </Button>
          </>
        }
      />

      <TelemetryHero reading={reading} config={config} now={simulationTime} />

      <SectionCard
        title="Air-quality trend"
        subtitle="Illustrative demo index derived from simulated dust ADC · dashed cyan shows estimated pre-filtration level"
        actions={<TimeRangeControl value={range} onChange={setRange} />}
      >
        <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-lime" /> Demo AQI at sensor
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-cyan" /> Pre-filtration estimate
          </span>
          <span className="ml-auto text-[10px] text-subtle">
            {readings.length} readings · {range}
          </span>
        </div>
        <AqiTrendChart data={chartData} config={config} />
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          title="Temperature & relative humidity"
          subtitle="Simulated T/H sensor drift across the selected window"
          className="xl:col-span-7"
        >
          <div className="mb-3 flex items-center gap-4 text-[11px] text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber" /> Temperature (°C)</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-cyan" /> Humidity (%)</span>
          </div>
          <TemperatureHumidityChart data={chartData} height={235} />
        </SectionCard>

        <SectionCard
          title="Environmental condition summary"
          subtitle={`Aggregated over the last ${range === "1h" ? "hour" : range === "6h" ? "6 hours" : range === "24h" ? "24 hours" : "7 days"}`}
          className="xl:col-span-5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Avg demo index", value: summary.avgAqi, unit: "" },
              { label: "Peak demo index", value: summary.peakAqi, unit: "" },
              { label: "Avg temperature", value: summary.avgTemperature.toFixed(1), unit: "°C" },
              { label: "Avg humidity", value: summary.avgHumidity.toFixed(1), unit: "%" },
              { label: "Avg particulates", value: summary.avgDustUgM3.toFixed(1), unit: "µg/m³" },
              { label: "Filter runtime", value: formatDuration(frequency.totalRuntimeSec), unit: "" },
            ].map((item) => (
              <div key={item.label} className="panel-inset px-3 py-2.5">
                <div className="eyebrow">{item.label}</div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="mono-value text-[18px] font-semibold text-foreground">{item.value}</span>
                  {item.unit && <span className="text-[10px] text-subtle">{item.unit}</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="eyebrow">Time in air-quality categories</span>
              <span className="text-[10px] text-subtle">{readings.length} samples</span>
            </div>
            <CategoryDistributionBar data={distribution} />
          </div>
          {reading.filter_status === "on" && recoveryProgress > 0 && (
            <div className="mt-4 rounded-md border border-lime/25 bg-lime/[0.06] px-3 py-2 text-[11px] text-muted">
              Recovery hysteresis in progress: <span className="mono-value text-lime">{recoveryProgress.toFixed(0)}%</span> of{" "}
              {config.recovery_duration_sec}s below recovery threshold {config.recovery_threshold}.
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          title="Pollution event timeline"
          subtitle="Warnings, alerts and anomalies for the selected range"
          className="xl:col-span-6"
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events">All events <ArrowUpRight className="size-3.5" /></Link>
            </Button>
          }
        >
          <EventTimeline
            events={events.filter((e) => e.timestamp >= simulationTime - (range === "7d" ? 7 * 86400000 : range === "24h" ? 86400000 : range === "6h" ? 6 * 3600000 : 3600000))}
            now={simulationTime}
            onAcknowledge={acknowledgeEvent}
            compact
          />
        </SectionCard>

        <SectionCard
          title="Filter activation history"
          subtitle="Automatic, manual and smoke-triggered filtration cycles"
          className="xl:col-span-6"
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/adaptive-filtration">Filtration centre <ArrowUpRight className="size-3.5" /></Link>
            </Button>
          }
        >
          <ActivationHistory activations={activations} max={7} />
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-[11px] text-muted">
            <span className="flex items-center gap-1.5"><Fan className="size-3.5 text-lime" /> {frequency.activations} activations</span>
            <span>Avg cycle: <span className="mono-value text-foreground">{formatDuration(frequency.avgCycleSec)}</span></span>
            <span className="flex items-center gap-1.5 ml-auto text-subtle">
              <BellRing className="size-3" /> Hysteresis: ON ≥ {config.high_pollution_threshold} · OFF &lt; {config.recovery_threshold} for {config.recovery_duration_sec}s
            </span>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
