"use client";

import { Fan, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import type { FilterActivation } from "@/lib/telemetry/schema";
import { formatDuration, formatShortTime } from "@/lib/utils";

export function ActivationHistory({
  activations,
  max = 8,
}: {
  activations: FilterActivation[];
  max?: number;
}) {
  if (activations.length === 0) {
    return (
      <EmptyState
        icon={<Fan className="size-5" />}
        title="No filter activations yet"
        description="When adaptive control switches the filter ON, each cycle is logged here."
      />
    );
  }
  return (
    <div className="space-y-1.5">
      {activations.slice(0, max).map((activation) => (
        <div
          key={activation.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border bg-surface-2/50 px-3 py-2"
        >
          <span className="flex size-6 items-center justify-center rounded border border-lime/25 bg-lime/10 text-lime">
            {activation.trigger === "smoke_anomaly" ? <Zap className="size-3.5" /> : <Fan className="size-3.5" />}
          </span>
          <span className="mono-value text-[11px] font-medium text-foreground">
            {formatShortTime(activation.started_at)}
            {activation.ended_at ? ` → ${formatShortTime(activation.ended_at)}` : " → running"}
          </span>
          <Badge
            variant={
              activation.trigger === "smoke_anomaly"
                ? "anomaly"
                : activation.trigger === "manual"
                  ? "warning"
                  : "default"
            }
            className="text-[9px]"
          >
            {activation.trigger}
          </Badge>
          <span className="ml-auto flex items-center gap-3 text-[11px] text-muted">
            <span>Peak idx <span className="mono-value text-foreground">{Math.round(activation.peak_aqi)}</span></span>
            <span className="mono-value text-lime">{formatDuration(activation.duration_sec)}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
