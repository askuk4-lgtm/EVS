import { SimulationDataProvider } from "@/lib/providers/simulation-provider";
import { UnconfiguredEsp32Provider } from "@/lib/providers/esp32-provider";
import type { Esp32DataProvider, TelemetryDataProvider } from "@/lib/providers/types";

/** The active provider in this first release is always the simulation provider. */
export function createActiveProvider(): SimulationDataProvider {
  return new SimulationDataProvider();
}

export function createFutureEsp32Provider(): Esp32DataProvider {
  return new UnconfiguredEsp32Provider();
}

export { SimulationDataProvider } from "@/lib/providers/simulation-provider";
export { UnconfiguredEsp32Provider } from "@/lib/providers/esp32-provider";
export type { Esp32DataProvider, TelemetryDataProvider };
