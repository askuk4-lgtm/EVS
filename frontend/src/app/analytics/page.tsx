"use client";

import * as React from "react";
import {
  Activity,
  Clock3,
  Droplets,
  Fan,
  Gauge,
  Thermometer,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  BeforeAfterChart,
  CategoryDistributionBar,
  DailyPatternChart,
  HourlyPatternChart,
} from "@/components/charts/analytics-charts";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatTile } from "@/components/shared/stat-tile";
import { TimeRangeControl } from "@/components/shared/time-range-control";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTelemetryRange } from "@/hooks/use-telemetry-queries";
import {
  filterByRange,
  getBeforeAfterFiltration,
  getCategoryDistribution,
  getDailyPatterns,
  getFilterFrequency,
  getHourlyPatterns,
  getPollutionSpikes,
  summarize,
  type TimeRange,
} from "@/lib/analytics/derive";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { formatDateTime, formatDuration } from "@/lib/utils";

export default function AnalyticsPage() {
  const [range, setRange] = React.useState<TimeRange>("7d");
  const [hourlyMetric, setHourlyMetric] = React.useState<"avgAqi" | "avgTemperature" | "avgHumidity">("avgAqi");
  const config = useAeronicsStore((state) => state.config);
  const activations = useAeronicsStore((state) => state.activations);
  const { data: readings } = useTelemetryRange(range);

  const summary = React.useMemo(() => summarize(readings), [readings]);
  const distribution = React.useMemo(
    () => getCategoryDistribution(readings, config),
    [readings, config],
  );
  const hourly = React.useMemo(() => getHourlyPatterns(readings), [readings]);
  const daily = React.useMemo(() => getDailyPatterns(readings), [readings]);
  const spikes = React.useMemo(() => getPollutionSpikes(readings), [readings]);
  const beforeAfter = React.useMemo(() => getBeforeAfterFiltration(readings), [readings]);
  const frequency = React.useMemo(
    () => getFilterFrequency(activations, readings),
    [activations, readings],
  );
  const rangeActivations = React.useMemo(() => {
    const first = readings[0]?.timestamp ?? 0;
    return activations.filter((a) => a.started_at >= first).slice(0, 40);
  }, [activations, readings]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Environmental Analytics / Historical Patterns"
        title="Environmental analytics"
        description="Trends, category exposure, spikes and filtration effectiveness computed from the shared simulated history."
        badge={<Badge variant="default">DEMO SIMULATION</Badge>}
        actions={<TimeRangeControl value={range} onChange={setRange} />}
      />

      {readings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-subtle">
          <span>Window:</span>
          <span className="mono-value text-muted">{formatDateTime(readings[0]?.timestamp ?? 0)}</span>
          <span>→</span>
          <span className="mono-value text-muted">{formatDateTime(readings[readings.length - 1]?.timestamp ?? 0)}</span>
          <span className="ml-auto">{readings.length} simulated readings</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Average pollution" value={summary.avgAqi} hint="Illustrative demo index" icon={<Gauge className="size-4" />} accent="lime" />
        <StatTile label="Peak pollution" value={summary.peakAqi} hint="Highest index in window" icon={<TrendingUp className="size-4" />} accent="rose" />
        <StatTile label="Avg temperature" value={summary.avgTemperature.toFixed(1)} unit="°C" icon={<Thermometer className="size-4" />} accent="amber" />
        <StatTile label="Avg humidity" value={summary.avgHumidity.toFixed(1)} unit="%" icon={<Droplets className="size-4" />} accent="cyan" />
        <StatTile
          label="Filter activations"
          value={frequency.activations}
          hint={`Total runtime ${formatDuration(frequency.totalRuntimeSec)}`}
          icon={<Fan className="size-4" />}
          accent="lime"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          title="Hourly pollution & condition patterns"
          subtitle="Average by hour of day · switch metric to compare temperature and humidity cycles"
          className="xl:col-span-7"
          actions={
            <Tabs value={hourlyMetric} onValueChange={(v) => setHourlyMetric(v as typeof hourlyMetric)}>
              <TabsList>
                <TabsTrigger value="avgAqi">Pollution</TabsTrigger>
                <TabsTrigger value="avgTemperature">Temp</TabsTrigger>
                <TabsTrigger value="avgHumidity">Humidity</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          <HourlyPatternChart data={hourly} metric={hourlyMetric} />
        </SectionCard>

        <SectionCard
          title="Time in air-quality categories"
          subtitle="Share of readings across the illustrative demo thresholds"
          className="xl:col-span-5"
        >
          <CategoryDistributionBar data={distribution} />
          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-4 text-[11px]">
            <div className="panel-inset px-3 py-2">
              <span className="text-subtle">Average AQI</span>
              <div className="mono-value mt-1 text-lg font-semibold text-lime">{summary.avgAqi}</div>
            </div>
            <div className="panel-inset px-3 py-2">
              <span className="text-subtle">Min AQI</span>
              <div className="mono-value mt-1 text-lg font-semibold text-foreground">{summary.minAqi}</div>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Daily pollution patterns"
        subtitle="Average and peak demo index per day, with simulated diurnal cycles"
      >
        <DailyPatternChart data={daily} />
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          title="Before / after filtration"
          subtitle="Estimated pre-filtration index versus measured post-filtration index while the fan runs"
          className="xl:col-span-7"
        >
          <div className="mb-3 flex flex-wrap gap-4 text-[11px] text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-orange" /> Before filtration ({beforeAfter.avgBefore} avg)</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-lime" /> After filtration ({beforeAfter.avgAfter} avg)</span>
            <span className="ml-auto mono-value text-lime">{beforeAfter.improvementPct}% estimated improvement</span>
          </div>
          {beforeAfter.samples > 0 ? (
            <BeforeAfterChart data={beforeAfter.series} />
          ) : (
            <div className="py-12 text-center text-xs text-subtle">
              No filtration cycles in this window. Raise pollution above {config.high_pollution_threshold} to see a before/after comparison.
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Filter activation frequency"
          subtitle="Cycle breakdown and runtime for the selected window"
          className="xl:col-span-5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Activations", value: frequency.activations },
              { label: "Completed cycles", value: frequency.completedCycles },
              { label: "Auto triggers", value: frequency.automaticActivations },
              { label: "Manual / anomaly", value: frequency.manualActivations + frequency.anomalyActivations },
            ].map((item) => (
              <div key={item.label} className="panel-inset px-3 py-2.5">
                <div className="eyebrow">{item.label}</div>
                <div className="mono-value mt-1.5 text-[20px] font-semibold text-foreground">{item.value}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border pt-3 text-[11px]">
            <div className="flex justify-between"><span className="text-muted">Total runtime</span><span className="mono-value text-lime">{formatDuration(frequency.totalRuntimeSec)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Average cycle duration</span><span className="mono-value text-foreground">{formatDuration(frequency.avgCycleSec)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Peak improvement</span><span className="mono-value text-cyan">{beforeAfter.peakImprovementPct}%</span></div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          title="Pollution spikes"
          subtitle="Detected abrupt rises of ≥ 38 demo index points within 15 minutes"
          className="xl:col-span-6"
        >
          {spikes.length === 0 ? (
            <div className="py-8 text-center text-xs text-subtle">No sharp pollution spikes in the selected range.</div>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {spikes.slice(-12).reverse().map((spike, index) => (
                <div key={`${spike.timestamp}-${index}`} className="flex items-center gap-3 rounded-md border border-border bg-surface-2/50 px-3 py-2 text-[11px]">
                  <Zap className="size-3.5 shrink-0 text-orange" />
                  <span className="mono-value text-muted">{formatDateTime(spike.timestamp)}</span>
                  <span className="ml-auto mono-value font-semibold text-orange">+{spike.delta}</span>
                  <span className="mono-value text-foreground">→ {spike.aqi}</span>
                  {spike.smoke && <Badge variant="anomaly" className="text-[9px]">smoke</Badge>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Activation log"
          subtitle="Recent filter cycles within the selected window"
          className="xl:col-span-6"
        >
          {rangeActivations.length === 0 ? (
            <div className="py-8 text-center text-xs text-subtle">No filter activations in this window.</div>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {rangeActivations.map((activation) => (
                <div key={activation.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-2/50 px-3 py-2 text-[11px]">
                  <Clock3 className="size-3.5 text-lime" />
                  <span className="mono-value text-muted">{formatDateTime(activation.started_at)}</span>
                  <Badge variant={activation.trigger === "smoke_anomaly" ? "anomaly" : activation.trigger === "manual" ? "warning" : "default"} className="text-[9px]">
                    {activation.trigger}
                  </Badge>
                  <span className="ml-auto mono-value text-lime">{formatDuration(activation.duration_sec)}</span>
                  <span className="mono-value text-subtle">peak {Math.round(activation.peak_aqi)}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-2/40 px-4 py-3 text-[11px] text-subtle">
        <Activity className="mt-0.5 size-3.5 shrink-0 text-cyan" />
        <span>
          All analytics are derived from the same Zod-validated telemetry history used by the dashboard. Values represent simulated demo estimates from dust ADC readings, not certified air-quality measurements.
        </span>
      </div>
    </div>
  );
}
