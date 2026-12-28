"use client";

import { useQuery } from "@tanstack/react-query";
import { filterByRange, type TimeRange } from "@/lib/analytics/derive";
import { analyzeEnvironment, type InvestigationReport } from "@/lib/investigator/analyze";
import { getSimulationProvider } from "@/store/use-aeronics-store";
import { useAeronicsStore } from "@/store/use-aeronics-store";

/**
 * Telemetry queries read through the provider abstraction. Once the FastAPI
 * provider replaces the simulation provider, only queryFn changes — pages keep
 * the same data shape and instant initialData behaviour.
 */
export function useTelemetryRange(range: TimeRange) {
  const tick = Math.floor(useAeronicsStore((state) => state.simulation_time) / 1000);
  return useQuery({
    queryKey: ["aeronics", "telemetry", "range", range, tick],
    queryFn: () => {
      const snapshot = getSimulationProvider().getSnapshot();
      return filterByRange(snapshot.history, range, snapshot.simulation_time);
    },
    initialData: () => {
      const snapshot = getSimulationProvider().getSnapshot();
      return filterByRange(snapshot.history, range, snapshot.simulation_time);
    },
    placeholderData: (previous) => previous,
  });
}

export function useInvestigationReport(range: TimeRange) {
  const tick = Math.floor(useAeronicsStore((state) => state.simulation_time) / 1000);
  return useQuery<InvestigationReport>({
    queryKey: ["aeronics", "investigator", range, tick],
    queryFn: () => {
      const snapshot = getSimulationProvider().getSnapshot();
      return analyzeEnvironment({
        history: snapshot.history,
        events: snapshot.events,
        activations: snapshot.activations,
        config: snapshot.config,
        range,
      });
    },
    initialData: () => {
      const snapshot = getSimulationProvider().getSnapshot();
      return analyzeEnvironment({
        history: snapshot.history,
        events: snapshot.events,
        activations: snapshot.activations,
        config: snapshot.config,
        range,
      });
    },
    placeholderData: (previous) => previous,
  });
}
