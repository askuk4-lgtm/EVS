"use client";

import * as React from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CloudFog,
  Fan,
  Info,
  PowerOff,
  Radio,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import type { EventRecord, EventSeverity, EventType } from "@/lib/telemetry/schema";
import { formatDateTime, formatRelativeAge } from "@/lib/utils";

const EVENT_ICONS: Record<EventType, React.ComponentType<{ className?: string }>> = {
  pollution_warning: AlertTriangle,
  high_pollution_alert: BellRing,
  filtration_activated: Fan,
  filtration_deactivated: PowerOff,
  sensor_anomaly: Radio,
  smoke_anomaly: CloudFog,
};

export const SEVERITY_BADGE: Record<EventSeverity, "cyan" | "warning" | "critical" | "anomaly"> = {
  info: "cyan",
  warning: "warning",
  critical: "critical",
  anomaly: "anomaly",
};

export function EventIcon({ type, className }: { type: EventType; className?: string }) {
  const Icon = EVENT_ICONS[type] ?? Info;
  return <Icon className={className} />;
}

export function EventTimeline({
  events,
  now,
  onAcknowledge,
  compact = false,
}: {
  events: EventRecord[];
  now: number;
  onAcknowledge?: (id: string) => void;
  compact?: boolean;
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<Info className="size-5" />}
        title="No events recorded"
        description="Raise pollution or trigger a smoke anomaly in Device Simulation to generate events."
      />
    );
  }
  return (
    <ol className="relative space-y-0">
      {events.slice(0, compact ? 6 : undefined).map((event, index) => {
        const Icon = EVENT_ICONS[event.type] ?? Info;
        const isLast = compact && index === Math.min(events.length, 6) - 1;
        return (
          <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!isLast && <span className="absolute left-[11px] top-6 bottom-0 w-px bg-border" />}
            <span
              className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border ${
                event.status === "active"
                  ? event.severity === "critical"
                    ? "border-rose/40 bg-rose/15 text-rose"
                    : event.severity === "warning"
                      ? "border-orange/40 bg-orange/15 text-orange"
                      : "border-amber/40 bg-amber/15 text-amber"
                  : "border-border bg-surface-2 text-subtle"
              }`}
            >
              <Icon className="size-3" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-medium text-foreground">{event.title}</span>
                <Badge
                  variant={
                    event.status === "active"
                      ? event.severity === "critical"
                        ? "critical"
                        : event.severity === "warning"
                          ? "warning"
                          : "anomaly"
                      : "secondary"
                  }
                  className="text-[9px]"
                >
                  {event.status}
                </Badge>
                {event.severity === "info" && (
                  <Badge variant="cyan" className="text-[9px]">info</Badge>
                )}
                {event.aqi_value !== undefined && (
                  <span className="mono-value text-[10px] text-subtle">idx {Math.round(event.aqi_value)}</span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{event.description}</p>
              <div className="mt-1 flex items-center gap-2 text-[10px] text-subtle">
                <span className="mono-value">{formatDateTime(event.timestamp)}</span>
                <span>·</span>
                <span>{formatRelativeAge(event.timestamp, now)}</span>
                {event.status === "active" && !event.acknowledged && onAcknowledge && (
                  <button
                    type="button"
                    onClick={() => onAcknowledge(event.id)}
                    className="ml-auto inline-flex items-center gap-1 font-medium text-lime hover:underline cursor-pointer"
                  >
                    <Check className="size-3" /> Acknowledge
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function EventTable({
  events,
  now,
  onAcknowledge,
}: {
  events: EventRecord[];
  now: number;
  onAcknowledge: (id: string) => void;
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<BellRing className="size-5" />}
        title="No matching events"
        description="Adjust the filters above or generate events from Device Simulation."
      />
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-wider text-subtle">
            <th className="py-2.5 pr-4 font-semibold">Timestamp</th>
            <th className="py-2.5 pr-4 font-semibold">Event</th>
            <th className="py-2.5 pr-4 font-semibold">Severity</th>
            <th className="py-2.5 pr-4 font-semibold">Description</th>
            <th className="py-2.5 pr-4 font-semibold">Status</th>
            <th className="py-2.5 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-b border-border/60 last:border-0 hover:bg-surface-2/40">
              <td className="py-3 pr-4 align-top mono-value text-[11px] text-muted whitespace-nowrap">
                {formatDateTime(event.timestamp)}
                <div className="mt-0.5 font-sans text-[10px] text-subtle">{formatRelativeAge(event.timestamp, now)}</div>
              </td>
              <td className="py-3 pr-4 align-top">
                <div className="flex items-center gap-2 text-[12px] font-medium text-foreground">
                  <EventIcon type={event.type} className="size-3.5 text-muted" />
                  {event.title}
                </div>
                {event.aqi_value !== undefined && (
                  <span className="mono-value mt-0.5 block text-[10px] text-subtle">
                    demo idx {Math.round(event.aqi_value)}
                  </span>
                )}
              </td>
              <td className="py-3 pr-4 align-top">
                <Badge variant={SEVERITY_BADGE[event.severity]}>{event.severity}</Badge>
              </td>
              <td className="py-3 pr-4 align-top max-w-md text-[11px] leading-relaxed text-muted">
                {event.description}
              </td>
              <td className="py-3 pr-4 align-top">
                <Badge
                  variant={
                    event.status === "active"
                      ? event.severity === "critical"
                        ? "critical"
                        : event.severity === "warning"
                          ? "warning"
                          : "anomaly"
                      : "secondary"
                  }
                >
                  {event.status}
                </Badge>
              </td>
              <td className="py-3 text-right align-top">
                {event.status === "active" && !event.acknowledged ? (
                  <Button variant="ghost" size="sm" onClick={() => onAcknowledge(event.id)}>
                    <Check className="size-3.5" /> Acknowledge
                  </Button>
                ) : (
                  <span className="text-[10px] text-subtle">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
