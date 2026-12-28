"use client";

import { Bell, BellOff, Fan, Power, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function FilterStatusPill({ on, manual }: { on: boolean; manual?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-1 text-[11px] font-semibold",
        on
          ? "border-lime/35 bg-lime/10 text-lime"
          : "border-border bg-surface-2 text-muted",
      )}
    >
      <Fan className={cn("size-3.5", on && "animate-spin-slow")} />
      {on ? "ON" : "OFF"}
      {manual && <span className="ml-0.5 rounded bg-amber/15 px-1 text-[9px] text-amber">MANUAL</span>}
    </span>
  );
}

export function BuzzerStatusPill({ on, muted, alertActive }: { on: boolean; muted: boolean; alertActive: boolean }) {
  const Icon = on ? Bell : muted ? BellOff : alertActive ? Bell : Power;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-1 text-[11px] font-semibold",
        on
          ? "border-rose/35 bg-rose/10 text-rose"
          : muted
            ? "border-border bg-surface-2 text-subtle"
            : "border-border bg-surface-2 text-muted",
      )}
    >
      <Icon className={cn("size-3.5", on && "animate-pulse")} />
      {on ? "ACTIVE" : muted ? "MUTED" : "SILENT"}
    </span>
  );
}

export function SensorStatusPill({ quality }: { quality: "nominal" | "degraded" | "fault" }) {
  const nominal = quality === "nominal";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-1 text-[11px] font-semibold",
        nominal
          ? "border-cyan/30 bg-cyan/10 text-cyan"
          : "border-amber/35 bg-amber/10 text-amber",
      )}
    >
      {nominal ? <ShieldCheck className="size-3.5" /> : <ShieldAlert className="size-3.5" />}
      {quality.toUpperCase()}
    </span>
  );
}
