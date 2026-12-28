"use client";

import * as React from "react";
import Link from "next/link";
import { FlaskConical, MoveUpRight } from "lucide-react";
import { MobileSidebar, Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { DataProviderRuntime } from "@/components/providers/data-provider-runtime";

function DemoNotice() {
  return (
    <div className="flex items-center gap-2 border-b border-lime/15 bg-lime/[0.045] px-4 py-2 text-[11px] text-muted lg:px-6">
      <FlaskConical className="size-3.5 shrink-0 text-lime" />
      <span className="font-semibold uppercase tracking-[0.09em] text-lime">Demo Simulation</span>
      <span className="hidden sm:inline text-border-strong">|</span>
      <span className="min-w-0 flex-1 truncate">
        Synthetic telemetry from a local rule-based engine. No ESP32 hardware, MQTT broker, or certified AQI source is connected.
      </span>
      <Link
        href="/device-simulation"
        className="hidden shrink-0 items-center gap-1 font-medium text-foreground hover:text-lime sm:inline-flex"
      >
        Open simulator <MoveUpRight className="size-3" />
      </Link>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <DataProviderRuntime>
      <div className="flex min-h-screen w-full">
        <Sidebar />
        <MobileSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <DemoNotice />
          <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 lg:px-7 lg:py-7">
            {children}
          </main>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-[10px] text-subtle lg:px-7">
            <span>AERONICS · Sense. Think. Adapt. Breathe.</span>
            <span>Demo index derived from simulated dust ADC · Not an official AQI measurement</span>
          </footer>
        </div>
      </div>
    </DataProviderRuntime>
  );
}
