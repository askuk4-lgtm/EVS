"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  BrainCircuit,
  CloudFog,
  Info,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { TimeRangeControl } from "@/components/shared/time-range-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useInvestigationReport } from "@/hooks/use-telemetry-queries";
import type { InvestigationFinding } from "@/lib/investigator/analyze";
import type { TimeRange } from "@/lib/analytics/derive";
import { cn, formatDateTime } from "@/lib/utils";

const CONFIDENCE_VARIANT = {
  high: "default",
  medium: "cyan",
  low: "secondary",
} as const;

const KIND_LABEL = {
  anomaly: "Detected anomaly",
  correlation: "Correlation",
  pattern: "Unusual pattern",
  normal: "Baseline",
} as const;

function FindingCard({ finding }: { finding: InvestigationFinding }) {
  const [open, setOpen] = React.useState(finding.kind === "anomaly");
  return (
    <div className={cn(
      "rounded-lg border bg-surface-2/40 transition-colors",
      finding.kind === "anomaly" ? "border-orange/25" : "border-border",
    )}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-2.5 px-4 py-3 text-left cursor-pointer"
      >
        <span className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md border",
          finding.kind === "anomaly"
            ? "border-orange/35 bg-orange/10 text-orange"
            : finding.kind === "correlation"
              ? "border-cyan/35 bg-cyan/10 text-cyan"
              : "border-lime/30 bg-lime/10 text-lime",
        )}>
          {finding.kind === "anomaly" ? <ShieldAlert className="size-4" /> : <ScanSearch className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-foreground">{finding.title}</span>
            <Badge variant={CONFIDENCE_VARIANT[finding.confidence]} className="text-[9px]">
              {finding.confidence} confidence
            </Badge>
          </div>
          <div className="mt-0.5 text-[10px] uppercase tracking-wider text-subtle">{KIND_LABEL[finding.kind]}</div>
        </div>
        <span className="text-[11px] text-muted">{open ? "Hide" : "Details"}</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-border px-4 py-3.5">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-lime/20 bg-lime/[0.04] p-3">
              <div className="eyebrow mb-1.5 text-lime">Observed readings</div>
              <p className="text-[12px] leading-relaxed text-foreground">{finding.observed}</p>
            </div>
            <div className="rounded-md border border-cyan/20 bg-cyan/[0.04] p-3">
              <div className="eyebrow mb-1.5 text-cyan">Possible explanation · rule-based</div>
              <p className="text-[12px] leading-relaxed text-muted">{finding.possibleExplanation}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {finding.evidence.map((item) => (
              <div key={item.label} className="rounded border border-border bg-surface-3/70 px-2.5 py-1.5 text-[10px]">
                <span className="text-subtle">{item.label}: </span>
                <span className="mono-value font-semibold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
          <div className="rounded-md border border-border bg-surface px-3 py-2.5 text-[11px]">
            <span className="font-semibold text-lime">Suggested next action: </span>
            <span className="text-muted">{finding.suggestedAction}</span>
          </div>
          {finding.timestamp && (
            <div className="text-[10px] text-subtle">First observed: {formatDateTime(finding.timestamp)}</div>
          )}
        </div>
      )}
    </div>
  );
}

export default function InvestigatorPage() {
  const [range, setRange] = React.useState<TimeRange>("24h");
  const [kindFilter, setKindFilter] = React.useState<"all" | "anomaly" | "correlation" | "pattern">("all");
  const { data: report, refetch, isFetching } = useInvestigationReport(range);

  const findings = report.findings.filter((f) => kindFilter === "all" || f.kind === kindFilter);
  const observed = report.observed;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI Environmental Investigator / Transparent Rule Engine"
        title="Environmental investigator"
        description="Rule-based analysis of simulated environmental telemetry. Observed readings are always separated from possible explanations."
        badge={<Badge variant="cyan">RULE-BASED DEMO · NO AI MODEL</Badge>}
        actions={
          <>
            <TimeRangeControl value={range} onChange={setRange} />
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} /> Re-run analysis
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-cyan/25 bg-cyan/[0.05] px-4 py-3 text-[11px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-cyan" />
        <span>
          <strong className="text-foreground">Transparency notice:</strong> {report.disclaimer}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Samples analysed", value: observed.samples, hint: report.windowLabel },
          { label: "Average demo index", value: observed.avgAqi, hint: "Observed" },
          { label: "Peak demo index", value: observed.peakAqi, hint: "Observed" },
          { label: "Spikes / high alerts", value: `${observed.spikes} / ${observed.highEvents}`, hint: "Detected events" },
          { label: "Smoke / sensor events", value: `${observed.smokeEvents} / ${observed.sensorAnomalies}`, hint: "Anomaly logs" },
        ].map((item) => (
          <div key={item.label} className="panel p-3.5">
            <div className="eyebrow">{item.label}</div>
            <div className="mono-value mt-2 text-[22px] font-semibold text-foreground">{item.value}</div>
            <p className="mt-1 text-[10px] text-subtle">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-foreground">
              Findings <span className="ml-1 text-[11px] font-normal text-subtle">({findings.length})</span>
            </h2>
            <div className="flex gap-1">
              {(["all", "anomaly", "correlation", "pattern"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setKindFilter(kind)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-[10px] font-medium capitalize transition-colors cursor-pointer",
                    kindFilter === kind
                      ? "border-lime/40 bg-lime/10 text-lime"
                      : "border-border bg-surface-2 text-muted hover:text-foreground",
                  )}
                >
                  {kind}
                </button>
              ))}
            </div>
          </div>
          {findings.length === 0 ? (
            <SectionCard title="No findings for this filter">
              <p className="text-xs text-subtle">Try another filter or generate a pollution spike in Device Simulation.</p>
            </SectionCard>
          ) : (
            findings.map((finding) => <FindingCard key={finding.id} finding={finding} />)
          )}
        </div>

        <div className="space-y-5 xl:col-span-4">
          <SectionCard
            title="Correlation matrix"
            subtitle="Pearson r over the selected telemetry window"
          >
            <div className="space-y-2.5">
              {[
                { label: "Humidity ↔ Demo index", value: report.correlations.humidityAqi },
                { label: "Temperature ↔ Demo index", value: report.correlations.temperatureAqi },
                { label: "Humidity ↔ Temperature", value: report.correlations.humidityTemperature },
              ].map((item) => (
                <div key={item.label} className="rounded-md border border-border bg-surface-2/50 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted">{item.label}</span>
                    <span className="mono-value font-semibold text-cyan">
                      {item.value === null ? "n/a" : item.value.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-surface-3">
                    <div
                      className="h-full rounded-full bg-cyan/70 transition-[width] duration-500"
                      style={{ width: `${item.value === null ? 0 : Math.abs(item.value) * 100}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[9px] text-subtle">
                    {item.value === null
                      ? "Insufficient samples"
                      : item.value >= 0
                        ? "Positive association"
                        : "Negative association"}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-subtle">
              <Activity className="mt-0.5 size-3.5 shrink-0" /> Correlations describe co-movement only and do not establish causation.
            </p>
          </SectionCard>

          <SectionCard title="Investigation inputs" subtitle="Readings that fed the current analysis">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                { label: "Avg temperature", value: `${observed.avgTemperature.toFixed(1)} °C` },
                { label: "Avg humidity", value: `${observed.avgHumidity.toFixed(1)} %` },
                { label: "Filter activations", value: String(observed.filterActivations) },
                { label: "Generated at", value: formatDateTime(report.generatedAt) },
              ].map((item) => (
                <div key={item.label} className="panel-inset px-2.5 py-2">
                  <div className="eyebrow">{item.label}</div>
                  <div className="mono-value mt-1 text-[12px] text-foreground">{item.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="secondary" size="sm" asChild>
                <Link href="/device-simulation">
                  <CloudFog className="size-3.5" /> Trigger smoke anomaly
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/analytics">
                  <BrainCircuit className="size-3.5" /> Open environmental analytics
                </Link>
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
