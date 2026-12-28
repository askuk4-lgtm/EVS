"use client";

import { create } from "zustand";
import { createActiveProvider, type SimulationDataProvider } from "@/lib/providers";
import type { SimulationControlPatch } from "@/lib/providers/types";
import type { DeviceConfig, ProviderSnapshot } from "@/lib/telemetry/schema";

let providerInstance: SimulationDataProvider | null = null;

export function getSimulationProvider(): SimulationDataProvider {
  if (providerInstance === null) {
    providerInstance = createActiveProvider();
  }
  return providerInstance;
}

interface AeronicsStore extends ProviderSnapshot {
  ui: {
    sidebarCollapsed: boolean;
    mobileNavOpen: boolean;
    notificationsOpen: boolean;
    toggleSidebar: () => void;
    setMobileNavOpen: (open: boolean) => void;
    setNotificationsOpen: (open: boolean) => void;
  };
  sync: (snapshot: ProviderSnapshot) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setControls: (patch: SimulationControlPatch) => void;
  updateConfig: (patch: Partial<DeviceConfig>) => void;
  triggerSpike: () => void;
  triggerSmokeAnomaly: () => void;
  acknowledgeEvent: (id: string) => void;
  clearResolvedEvents: () => void;
  rebaseToNow: () => void;
}

const initialSnapshot = getSimulationProvider().getSnapshot();

export const useAeronicsStore = create<AeronicsStore>((set) => ({
  ...initialSnapshot,
  ui: {
    sidebarCollapsed: false,
    mobileNavOpen: false,
    notificationsOpen: false,
    toggleSidebar: () =>
      set((state) => ({
        ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed },
      })),
    setMobileNavOpen: (open) =>
      set((state) => ({ ui: { ...state.ui, mobileNavOpen: open } })),
    setNotificationsOpen: (open) =>
      set((state) => ({ ui: { ...state.ui, notificationsOpen: open } })),
  },
  sync: (snapshot) => set(snapshot),
  start: () => getSimulationProvider().start(),
  pause: () => getSimulationProvider().pause(),
  reset: () => getSimulationProvider().reset(),
  setControls: (patch) => getSimulationProvider().setControls(patch),
  updateConfig: (patch) => getSimulationProvider().updateConfig(patch),
  triggerSpike: () => getSimulationProvider().triggerSpike(),
  triggerSmokeAnomaly: () => getSimulationProvider().triggerSmokeAnomaly(),
  acknowledgeEvent: (id) => getSimulationProvider().acknowledgeEvent(id),
  clearResolvedEvents: () => getSimulationProvider().clearResolvedEvents(),
  rebaseToNow: () => getSimulationProvider().rebaseToNow(),
}));
