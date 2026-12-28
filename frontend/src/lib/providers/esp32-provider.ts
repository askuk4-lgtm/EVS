import {
  DeviceConfigSchema,
  ProviderSnapshotSchema,
  TelemetryReadingSchema,
  type DeviceConfig,
  type EventRecord,
  type ProviderError,
  type ProviderSnapshot,
  type TelemetryReading,
} from "@/lib/telemetry/schema";
import type { DeviceCommand, Esp32DataProvider } from "@/lib/providers/types";

/**
 * Integration scaffold for the future FastAPI + MQTT bridge.
 *
 * Expected deployment:
 *   ESP32 --MQTT--> FastAPI subscriber --> TelemetryReadingSchema --> ProviderSnapshot
 *   Dashboard --HTTP/MQTT command--> FastAPI --> ESP32 command topic
 *
 * This class intentionally remains disconnected. It never fabricates live
 * hardware readings or a connected state.
 */
export class UnconfiguredEsp32Provider implements Esp32DataProvider {
  readonly kind = "esp32" as const;
  readonly transport = "mqtt" as const;
  readonly brokerUrl: string;
  readonly telemetryTopic: string;
  readonly commandTopic: string;
  readonly connection = "disconnected" as const;

  private errorListeners = new Set<(error: ProviderError) => void>();
  private eventListeners = new Set<(event: EventRecord) => void>();
  private config: DeviceConfig;

  constructor(options: {
    brokerUrl?: string;
    telemetryTopic?: string;
    commandTopic?: string;
    config?: DeviceConfig;
  } = {}) {
    this.brokerUrl = options.brokerUrl ?? "mqtt://fastapi-bridge.local:1883";
    this.telemetryTopic = options.telemetryTopic ?? "aeronics/esp32/telemetry";
    this.commandTopic = options.commandTopic ?? "aeronics/esp32/commands";
    this.config = DeviceConfigSchema.parse(options.config);
  }

  private unavailable(): ProviderError {
    return {
      code: "HARDWARE_UNAVAILABLE",
      message:
        "No ESP32 hardware or FastAPI/MQTT bridge is configured. Use DEMO SIMULATION mode.",
      timestamp: Date.now(),
    };
  }

  private notifyError(): void {
    const error = this.unavailable();
    for (const listener of this.errorListeners) listener(error);
  }

  getSnapshot(): ProviderSnapshot {
    return ProviderSnapshotSchema.parse({
      connection: "disconnected",
      last_error: this.unavailable(),
      latest: null,
      history: [],
      events: [],
      config: this.config,
      controls: {
        pollution_level: 0,
        temperature_target: 22,
        humidity_target: 45,
        running: false,
        smoke_anomaly_ticks: 0,
      },
      activations: [],
      filter_runtime_sec: 0,
      recovery_progress_pct: 0,
      simulation_time: Date.now(),
    });
  }

  subscribe(listener: (snapshot: ProviderSnapshot) => void): () => void {
    listener(this.getSnapshot());
    return () => undefined;
  }

  async connect(): Promise<void> {
    this.notifyError();
    throw new Error(this.unavailable().message);
  }

  disconnect(): void {
    // No transport is active.
  }

  updateConfig(patch: Partial<DeviceConfig>): void {
    this.config = DeviceConfigSchema.parse({ ...this.config, ...patch });
  }

  acknowledgeEvent(): void {
    this.notifyError();
  }

  clearResolvedEvents(): void {
    this.notifyError();
  }

  async publishCommand(_command: DeviceCommand): Promise<void> {
    this.notifyError();
    throw new Error(this.unavailable().message);
  }

  parseTelemetry(payload: unknown): TelemetryReading {
    return TelemetryReadingSchema.parse(payload);
  }

  onError(listener: (error: ProviderError) => void): () => void {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  }

  onEvent(listener: (event: EventRecord) => void): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  dispose(): void {
    this.errorListeners.clear();
    this.eventListeners.clear();
  }
}
