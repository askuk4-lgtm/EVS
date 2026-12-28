"use client";

import * as React from "react";
import { BellRing, CheckCheck, Filter, Trash2 } from "lucide-react";
import { EventTable } from "@/components/shared/event-list";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EVENT_META, type EventStatus, type EventType } from "@/lib/telemetry/schema";
import { useAeronicsStore } from "@/store/use-aeronics-store";

export default function EventsPage() {
  const events = useAeronicsStore((state) => state.events);
  const simulationTime = useAeronicsStore((state) => state.simulation_time);
  const acknowledgeEvent = useAeronicsStore((state) => state.acknowledgeEvent);
  const clearResolvedEvents = useAeronicsStore((state) => state.clearResolvedEvents);

  const [typeFilter, setTypeFilter] = React.useState<"all" | EventType>("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | EventStatus>("all");
  const [severityFilter, setSeverityFilter] = React.useState<"all" | "warning" | "critical" | "anomaly" | "info">("all");
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return events.filter((event) => {
      if (typeFilter !== "all" && event.type !== typeFilter) return false;
      if (statusFilter !== "all" && event.status !== statusFilter) return false;
      if (severityFilter !== "all" && event.severity !== severityFilter) return false;
      if (needle && !`${event.title} ${event.description}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [events, typeFilter, statusFilter, severityFilter, query]);

  const active = events.filter((e) => e.status === "active");
  const resolved = events.length - active.length;
  const critical = active.filter((e) => e.severity === "critical").length;
  const resolvedCount = events.filter((e) => e.status === "resolved").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Alerts & Event History / Event Management"
        title="Alerts & event history"
        description="Chronological record of simulated threshold crossings, filtration actions, sensor anomalies and experimental smoke events."
        badge={<Badge variant="default">DEMO SIMULATION</Badge>}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={active.every((e) => e.acknowledged)}
              onClick={() => active.forEach((e) => !e.acknowledged && acknowledgeEvent(e.id))}
            >
              <CheckCheck className="size-3.5" /> Acknowledge all
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={resolvedCount === 0}
              onClick={clearResolvedEvents}
            >
              <Trash2 className="size-3.5" /> Clear resolved
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total events", value: events.length, hint: "Current session & seeded history", accent: "text-foreground" },
          { label: "Active events", value: active.length, hint: "Unresolved conditions", accent: "text-lime" },
          { label: "Critical alerts", value: critical, hint: "High pollution threshold", accent: "text-rose" },
          { label: "Resolved events", value: resolved, hint: "Cleared automatically on recovery", accent: "text-cyan" },
        ].map((item) => (
          <div key={item.label} className="panel p-4">
            <div className="eyebrow">{item.label}</div>
            <div className={`mono-value mt-2 text-[26px] font-semibold leading-none ${item.accent}`}>{item.value}</div>
            <p className="mt-2 text-[10px] text-subtle">{item.hint}</p>
          </div>
        ))}
      </div>

      <SectionCard
        title="Event log"
        subtitle={`${filtered.length} of ${events.length} events shown`}
        actions={<BellRing className="size-4 text-subtle" />}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-subtle">
            <Filter className="size-3.5" /> Filters
          </div>
          <div className="w-[180px]">
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
              <SelectTrigger className="h-8 text-xs" aria-label="Filter by event type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All event types</SelectItem>
                {(Object.keys(EVENT_META) as EventType[]).map((type) => (
                  <SelectItem key={type} value={type}>{EVENT_META[type].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-[140px]">
            <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as typeof severityFilter)}>
              <SelectTrigger className="h-8 text-xs" aria-label="Filter by severity"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="anomaly">Anomaly</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-[130px]">
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
              <SelectTrigger className="h-8 text-xs" aria-label="Filter by status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search descriptions..."
            aria-label="Search events"
            className="h-8 min-w-[180px] flex-1 text-xs"
          />
        </div>
        <EventTable events={filtered} now={simulationTime} onAcknowledge={acknowledgeEvent} />
      </SectionCard>
    </div>
  );
}
