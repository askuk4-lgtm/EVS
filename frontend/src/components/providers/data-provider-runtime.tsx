"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getSimulationProvider, useAeronicsStore } from "@/store/use-aeronics-store";

/**
 * Connects the active TelemetryDataProvider to the Zustand store and keeps
 * TanStack Query ready for the future FastAPI/MQTT backend integration.
 */
export function DataProviderRuntime({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: false,
            staleTime: 0,
            gcTime: 10_000,
          },
        },
      }),
  );

  React.useEffect(() => {
    const provider = getSimulationProvider();
    const unsubscribe = provider.subscribe((snapshot) => {
      useAeronicsStore.getState().sync(snapshot);
    });
    provider.rebaseToNow();
    if (provider.getSnapshot().controls.running) {
      provider.start();
    }
    return () => {
      unsubscribe();
      provider.stopTimer();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={250}>{children}</TooltipProvider>
    </QueryClientProvider>
  );
}
