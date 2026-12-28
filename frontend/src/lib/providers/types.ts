import type {
  ConnectionState,
  DeviceConfig,
  EventRecord,
  ProviderError,
  ProviderSnapshot,
  SimulationControls,
  TelemetryReading,
} from "@/lib/telemetry/schema";
import { z } from "zod";

/** Commands prepared for the future ESP32 / FastAPI / MQTT bridge. */
export const DeviceCommandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_operating_mode"), mode: z.enum(["automatic", "manual"]) }),
  z.object({ type: z.literal("set_filter"), on: z.boolean() }),
  z.object({ type: z.literal("set_buzzer_mute"), muted: z.boolean() }),
  z.object({
    type: z.literal("set_thresholds"),
    warning_threshold: z.number().int(),
    high_pollution_threshold: z.number().int(),
    recovery_threshold: z.number().int(),
    recovery_duration_sec: z.number().int(),
  }),
]);
export type DeviceCommand = z.infer<typeof DeviceCommandSchema>;

export interface TelemetryDataProvider {
  readonly kind: "simulation" | "esp32";
  readonly connection: ConnectionState;
  getSnapshot(): ProviderSnapshot;
  subscribe(listener: (snapshot: ProviderSnapshot) => void): () => void;
  connect(): Promise<void>;
  disconnect(): void;
  updateConfig(patch: Partial<DeviceConfig>): void;
  acknowledgeEvent(id: string): void;
  clearResolvedEvents(): void;
  dispose(): void;
}

/**
 * Future hardware provider contract. A FastAPI service subscribes to ESP32
 * telemetry over MQTT, validates it with TelemetryReadingSchema, and forwards
 * commands to the device command topic. This demo deliberately does not
 * implement fake connectivity.
 */
export interface Esp32DataProvider extends TelemetryDataProvider {
  readonly kind: "esp32";
  readonly transport: "mqtt";
  readonly brokerUrl: string;
  readonly telemetryTopic: string;
  readonly commandTopic: string;
  publishCommand(command: DeviceCommand): Promise<void>;
  parseTelemetry(payload: unknown): TelemetryReading;
  onError(listener: (error: ProviderError) => void): () => void;
  onEvent(listener: (event: EventRecord) => void): () => void;
}

export type SimulationControlPatch = Partial<SimulationControls>;
