"use client";

import * as React from "react";
import { Check, Cpu, FlaskConical, RotateCcw, Save, Server, WifiOff } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { SensorStatusPill } from "@/components/shared/status-pill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_CONFIG } from "@/lib/telemetry/schema";
import { useAeronicsStore } from "@/store/use-aeronics-store";

export default function ConfigurationPage() {
  const config = useAeronicsStore((state) => state.config);
  const reading = useAeronicsStore((state) => state.latest);
  const lastError = useAeronicsStore((state) => state.last_error);
  const updateConfig = useAeronicsStore((state) => state.updateConfig);
  const reset = useAeronicsStore((state) => state.reset);

  const [deviceName, setDeviceName] = React.useState(config.device_name);
  const [deviceId, setDeviceId] = React.useState(config.device_id);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    setDeviceName(config.device_name);
    setDeviceId(config.device_id);
  }, [config.device_name, config.device_id]);

  const saveIdentity = (event: React.FormEvent) => {
    event.preventDefault();
    updateConfig({ device_name: deviceName.trim(), device_id: deviceId.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  if (!reading) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Device Configuration / Simulated Node Settings"
        title="Device configuration"
        description="Thresholds, control mode and sensor status for the AERONICS node. Changes immediately affect the simulation rule engine."
        badge={<Badge variant="warning"><WifiOff className="size-3" /> HARDWARE NOT CONNECTED</Badge>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => updateConfig(DEFAULT_CONFIG)}>
              <RotateCcw className="size-3.5" /> Restore default settings
            </Button>
            <Button variant="secondary" size="sm" onClick={reset}>
              Reset simulation
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-amber/25 bg-amber/[0.05] px-4 py-3 text-[11px] leading-relaxed text-muted">
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-amber" />
        <span>
          <strong className="text-foreground">Demo mode:</strong> No physical ESP32, MQTT broker or FastAPI backend is connected. Thresholds and commands are executed locally by <code className="text-lime">SimulationDataProvider</code>. The shared telemetry schema and <code className="text-cyan">Esp32DataProvider</code> interface are ready for future hardware integration.
        </span>
      </div>

      {lastError && (
        <div className="rounded-lg border border-rose/30 bg-rose/[0.07] px-4 py-3 text-[11px] text-rose">
          Validation error ({lastError.code}): {lastError.message}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <SectionCard title="Device identity" subtitle="Reported in every telemetry reading">
            <form onSubmit={saveIdentity} className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <div>
                <Label htmlFor="device-name">Device name</Label>
                <Input
                  id="device-name"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  className="mt-1.5"
                  maxLength={60}
                  required
                />
              </div>
              <div>
                <Label htmlFor="device-id">Device ID</Label>
                <Input
                  id="device-id"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="mt-1.5 mono-value"
                  minLength={3}
                  maxLength={40}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm">
                  {saved ? <Check className="size-3.5" /> : <Save className="size-3.5" />}
                  {saved ? "Saved" : "Save device identity"}
                </Button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Pollution thresholds"
            subtitle="Illustrative demo thresholds — not certified official AQI breakpoints"
          >
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">Warning threshold (&gt;)</Label>
                  <span className="mono-value text-xs font-semibold text-orange">{config.warning_threshold}</span>
                </div>
                <Slider
                  aria-label="Warning threshold"
                  className="mt-2.5"
                  value={[config.warning_threshold]}
                  min={40}
                  max={config.high_pollution_threshold - 10}
                  step={5}
                  onValueChange={([value]) => updateConfig({ warning_threshold: value ?? 100 })}
                />
                <p className="mt-1.5 text-[10px] text-subtle">Emits a pollution warning when the demo index crosses this level.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">High pollution / auto activation (≥)</Label>
                  <span className="mono-value text-xs font-semibold text-rose">{config.high_pollution_threshold}</span>
                </div>
                <Slider
                  aria-label="High pollution threshold"
                  className="mt-2.5"
                  value={[config.high_pollution_threshold]}
                  min={config.warning_threshold + 10}
                  max={300}
                  step={5}
                  onValueChange={([value]) => updateConfig({ high_pollution_threshold: value ?? 150 })}
                />
                <p className="mt-1.5 text-[10px] text-subtle">Activates automatic filtration and the unmuted buzzer.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">Filtration recovery threshold (&lt;)</Label>
                  <span className="mono-value text-xs font-semibold text-cyan">{config.recovery_threshold}</span>
                </div>
                <Slider
                  aria-label="Recovery threshold"
                  className="mt-2.5"
                  value={[config.recovery_threshold]}
                  min={10}
                  max={config.warning_threshold - 10}
                  step={5}
                  onValueChange={([value]) => updateConfig({ recovery_threshold: value ?? 60 })}
                />
                <p className="mt-1.5 text-[10px] text-subtle">Hysteresis gap prevents rapid ON/OFF switching near the activation point.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">Recovery hold duration</Label>
                  <span className="mono-value text-xs font-semibold text-lime">{config.recovery_duration_sec}s</span>
                </div>
                <Slider
                  aria-label="Recovery hold duration"
                  className="mt-2.5"
                  value={[config.recovery_duration_sec]}
                  min={2}
                  max={60}
                  step={1}
                  onValueChange={([value]) => updateConfig({ recovery_duration_sec: value ?? 8 })}
                />
                <p className="mt-1.5 text-[10px] text-subtle">Readings must remain below recovery threshold for this duration before the filter switches OFF.</p>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <SectionCard title="Control & simulation" subtitle="Mode, buzzer and time-compression settings">
            <div className="space-y-4">
              <div>
                <Label>Operating mode</Label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["automatic", "manual"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateConfig({ operating_mode: mode })}
                      className={`rounded-md border px-3 py-2 text-xs font-medium capitalize transition-colors cursor-pointer ${
                        config.operating_mode === mode
                          ? "border-lime/45 bg-lime/10 text-lime"
                          : "border-border bg-surface-2 text-muted hover:text-foreground"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/60 px-3 py-2.5">
                <div>
                  <Label htmlFor="config-manual-filter" className="text-xs font-medium text-foreground">Manual filter ON</Label>
                  <p className="mt-0.5 text-[10px] text-subtle">Active only when operating mode is Manual</p>
                </div>
                <Switch
                  id="config-manual-filter"
                  checked={config.manual_filter_on}
                  disabled={config.operating_mode !== "manual"}
                  onCheckedChange={(checked) => updateConfig({ manual_filter_on: checked })}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/60 px-3 py-2.5">
                <div>
                  <Label htmlFor="config-buzzer-enabled" className="text-xs font-medium text-foreground">Buzzer enabled</Label>
                  <p className="mt-0.5 text-[10px] text-subtle">Sound output on high pollution alert</p>
                </div>
                <Switch
                  id="config-buzzer-enabled"
                  checked={config.buzzer_enabled}
                  onCheckedChange={(checked) => updateConfig({ buzzer_enabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/60 px-3 py-2.5">
                <div>
                  <Label htmlFor="config-buzzer-mute" className="text-xs font-medium text-foreground">Mute buzzer</Label>
                  <p className="mt-0.5 text-[10px] text-subtle">Silences output without clearing the alert</p>
                </div>
                <Switch
                  id="config-buzzer-mute"
                  checked={config.buzzer_muted}
                  onCheckedChange={(checked) => updateConfig({ buzzer_muted: checked })}
                />
              </div>

              <div>
                <Label>Simulation speed</Label>
                <Select
                  value={String(config.simulation_speed)}
                  onValueChange={(value) => updateConfig({ simulation_speed: Number(value) })}
                >
                  <SelectTrigger className="mt-2" aria-label="Simulation speed"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.5">0.5× (slow motion)</SelectItem>
                    <SelectItem value="1">1× (real-time steps)</SelectItem>
                    <SelectItem value="2">2× (accelerated)</SelectItem>
                    <SelectItem value="4">4× (fast accelerated)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Sensor status" subtitle="Simulated peripherals reported in telemetry">
            <div className="space-y-2">
              {[
                { name: "Dust sensor (ADC)", quality: reading.sensor_quality },
                { name: "Temperature / humidity sensor", quality: "nominal" as const },
                { name: "OLED display", quality: "nominal" as const },
                { name: "Buzzer", quality: "nominal" as const },
                { name: "Air filter / fan", quality: "nominal" as const },
              ].map((sensor) => (
                <div key={sensor.name} className="flex items-center justify-between rounded-md border border-border bg-surface-2/50 px-3 py-2">
                  <span className="text-[11px] text-muted">{sensor.name}</span>
                  <SensorStatusPill quality={sensor.quality} />
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Future ESP32 integration" subtitle="Architecture prepared, hardware intentionally absent">
            <div className="space-y-2.5 text-[11px] text-muted">
              <div className="flex items-start gap-2">
                <Cpu className="mt-0.5 size-3.5 shrink-0 text-lime" />
                <span><strong className="text-foreground">Shared telemetry schema:</strong> Zod-validated <code className="text-cyan">TelemetryReading</code> keeps <code>raw</code>, estimated and demo index fields distinct.</span>
              </div>
              <div className="flex items-start gap-2">
                <Server className="mt-0.5 size-3.5 shrink-0 text-cyan" />
                <span><strong className="text-foreground">Provider abstraction:</strong> <code>SimulationDataProvider</code> and the <code>Esp32DataProvider</code> interface share one snapshot contract.</span>
              </div>
              <div className="flex items-start gap-2">
                <WifiOff className="mt-0.5 size-3.5 shrink-0 text-amber" />
                <span><strong className="text-foreground">Planned bridge:</strong> ESP32 → MQTT → FastAPI → validated telemetry stream; dashboard commands follow the reverse path.</span>
              </div>
            </div>
            <div className="mt-3 rounded-md border border-border bg-surface-2/50 px-3 py-2 mono-value text-[10px] text-subtle">
              connection: demo_simulation · esp32_transport: disconnected
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
