import {
  applyPollutionSpike,
  applySmokeAnomaly,
  createEngineState,
  generateSeedHistory,
  getRecoveryProgressPct,
  stepEngine,
  type EngineState,
} from "@/lib/simulation/engine";
import {
  DEFAULT_CONFIG,
  DEFAULT_CONTROLS,
  DeviceConfigSchema,
  SimulationControlsSchema,
  TelemetryReadingSchema,
  type DeviceConfig,
  type ProviderError,
  type ProviderSnapshot,
  type SimulationControls,
  type TelemetryReading,
} from "@/lib/telemetry/schema";
import type { SimulationControlPatch, TelemetryDataProvider } from "@/lib/providers/types";
import { clamp } from "@/lib/utils";

/** Fixed deterministic anchor so server and client render identical seeded data. */
export const SEED_ANCHOR = Date.UTC(2026, 11, 28, 12, 0, 0);

export class SimulationDataProvider implements TelemetryDataProvider {
  readonly kind = "simulation" as const;
  private engine: EngineState;
  private config: DeviceConfig;
  private controls: SimulationControls;
  private simulationTime: number;
  private listeners = new Set<(snapshot: ProviderSnapshot) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastError: ProviderError | null = null;
  private rebased = false;

  constructor(options?: {
    config?: DeviceConfig;
    controls?: SimulationControls;
    anchor?: number;
  }) {
    this.config = DeviceConfigSchema.parse(options?.config ?? DEFAULT_CONFIG);
    this.controls = SimulationControlsSchema.parse(options?.controls ?? DEFAULT_CONTROLS);
    this.simulationTime = options?.anchor ?? SEED_ANCHOR;
    this.engine = generateSeedHistory(this.config, this.controls, this.simulationTime);
    // Validate the boundary once during seeding; live readings are validated per tick.
    this.engine.history = this.engine.history.map((reading) =>
      TelemetryReadingSchema.parse(reading),
    );
  }

  get connection(): ProviderSnapshot["connection"] {
    return "demo_simulation";
  }

  /** Shifts deterministic seeded timestamps onto the real wall clock after hydration. */
  rebaseToNow(now = Date.now()): void {
    if (this.rebased) return;
    const delta = now - this.simulationTime;
    this.simulationTime = now;
    this.engine = {
      ...this.engine,
      history: this.engine.history.map((reading) => ({
        ...reading,
        timestamp: reading.timestamp + delta,
      })),
      events: this.engine.events.map((event) => ({
        ...event,
        timestamp: event.timestamp + delta,
      })),
      activations: this.engine.activations.map((activation) => ({
        ...activation,
        started_at: activation.started_at + delta,
        ended_at: activation.ended_at === null ? null : activation.ended_at + delta,
      })),
    };
    this.rebased = true;
    this.emit();
  }

  start(): void {
    this.controls = { ...this.controls, running: true };
    if (this.timer === null && typeof setInterval !== "undefined") {
      this.timer = setInterval(() => {
        this.tick();
      }, 1000);
    }
    this.emit();
  }

  pause(): void {
    this.controls = { ...this.controls, running: false };
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.emit();
  }

  reset(): void {
    this.config = DeviceConfigSchema.parse(this.config);
    this.controls = SimulationControlsSchema.parse({
      ...DEFAULT_CONTROLS,
      running: this.controls.running,
    });
    this.simulationTime = Date.now();
    this.engine = generateSeedHistory(this.config, this.controls, this.simulationTime);
    this.lastError = null;
    if (this.controls.running) this.start();
    this.emit();
  }

  /** Advances the simulation by one configured step. */
  tick(): TelemetryReading {
    const dt = this.config.simulation_speed;
    this.simulationTime += dt * 1000;
    const result = stepEngine(
      this.engine,
      this.config,
      this.controls,
      dt,
      this.simulationTime,
    );
    this.engine = result.state;
    this.validateLatestReading();
    this.emit();
    return this.engine.history[this.engine.history.length - 1]!;
  }

  private evaluateImmediate(): void {
    this.simulationTime += 250;
    const result = stepEngine(
      this.engine,
      this.config,
      this.controls,
      0.25,
      this.simulationTime,
    );
    this.engine = result.state;
    this.validateLatestReading();
    this.emit();
  }

  private validateLatestReading(): void {
    const index = this.engine.history.length - 1;
    const latest = this.engine.history[index];
    if (latest) {
      this.engine.history[index] = TelemetryReadingSchema.parse(latest);
    }
  }

  updateConfig(patch: Partial<DeviceConfig>): void {
    const previousSpeed = this.config.simulation_speed;
    const candidate = { ...this.config, ...patch };
    const parsed = DeviceConfigSchema.safeParse(candidate);
    if (!parsed.success) {
      this.lastError = {
        code: "VALIDATION_FAILED",
        message: parsed.error.issues[0]?.message ?? "Invalid device configuration.",
        timestamp: Date.now(),
      };
      this.emit();
      return;
    }
    this.config = parsed.data;
    this.lastError = null;
    if (this.config.simulation_speed !== previousSpeed && this.controls.running) {
      this.pause();
      this.start();
    }
    this.evaluateImmediate();
  }

  setControls(patch: SimulationControlPatch): void {
    const candidate = { ...this.controls, ...patch };
    const parsed = SimulationControlsSchema.safeParse(candidate);
    if (!parsed.success) {
      this.lastError = {
        code: "VALIDATION_FAILED",
        message: parsed.error.issues[0]?.message ?? "Invalid simulation control value.",
        timestamp: Date.now(),
      };
      this.emit();
      return;
    }
    this.controls = parsed.data;
    this.lastError = null;
    this.evaluateImmediate();
  }

  triggerSpike(): void {
    this.engine = applyPollutionSpike(this.engine, 130);
    this.evaluateImmediate();
  }

  triggerSmokeAnomaly(): void {
    this.engine = applySmokeAnomaly(this.engine, 20);
    this.evaluateImmediate();
  }

  acknowledgeEvent(id: string): void {
    this.engine = {
      ...this.engine,
      events: this.engine.events.map((event) =>
        event.id === id ? { ...event, acknowledged: true } : event,
      ),
    };
    this.emit();
  }

  clearResolvedEvents(): void {
    this.engine = {
      ...this.engine,
      events: this.engine.events.filter((event) => event.status !== "resolved"),
    };
    this.emit();
  }

  getSnapshot(): ProviderSnapshot {
    const latest = this.engine.history[this.engine.history.length - 1] ?? null;
    return {
      connection: this.connection,
      last_error: this.lastError,
      latest,
      history: this.engine.history,
      events: this.engine.events,
      config: this.config,
      controls: this.controls,
      activations: this.engine.activations,
      filter_runtime_sec: this.engine.filter_runtime_sec,
      recovery_progress_pct: latest
        ? getRecoveryProgressPct(this.engine, this.config, latest.aqi_value)
        : 0,
      simulation_time: this.simulationTime,
    };
  }

  subscribe(listener: (snapshot: ProviderSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  async connect(): Promise<void> {
    // Demo provider is always in simulated mode; no hardware handshake.
    this.emit();
  }

  /** Clears the runtime interval without altering the user's running control state. */
  stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  disconnect(): void {
    this.pause();
  }

  dispose(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.listeners.clear();
  }

  /** Utility for clamping threshold inputs in UI controls. */
  static clampThreshold(value: number, min: number, max: number): number {
    return Math.round(clamp(value, min, max));
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) listener(snapshot);
  }
}
