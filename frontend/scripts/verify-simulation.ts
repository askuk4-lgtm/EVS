import { SimulationDataProvider } from "../src/lib/providers/simulation-provider";
import { analyzeEnvironment } from "../src/lib/investigator/analyze";
import { TelemetryReadingSchema } from "../src/lib/telemetry/schema";
import { getBeforeAfterFiltration, getCategoryDistribution, getCorrelations } from "../src/lib/analytics/derive";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
}

function run() {
  const provider = new SimulationDataProvider({ anchor: Date.now() });
  let snapshot = provider.getSnapshot();

  // 1. Seeded history and validation
  assert(snapshot.connection === "demo_simulation", "connection must be demo_simulation");
  assert(snapshot.history.length > 1500, `seeded history should be rich, got ${snapshot.history.length}`);
  for (const reading of snapshot.history) {
    TelemetryReadingSchema.parse(reading);
  }
  assert(snapshot.latest?.aqi_source === "simulated_estimate", "AQ source must be simulated_estimate");
  console.log(`✓ Seeded ${snapshot.history.length} validated readings across 7 days`);

  // 2. Basic controls
  const initial = provider.getSnapshot().latest!;
  provider.setControls({ temperature_target: 38, humidity_target: 78 });
  provider.start();
  provider.stopTimer();
  for (let i = 0; i < 25; i += 1) provider.tick();
  snapshot = provider.getSnapshot();
  assert(snapshot.latest!.temperature_c > initial.temperature_c + 5, "temperature control must raise reading");
  assert(snapshot.latest!.relative_humidity_pct > initial.relative_humidity_pct + 10, "humidity control must raise reading");
  console.log(`✓ Temperature & humidity controls respond (${snapshot.latest!.temperature_c}°C, ${snapshot.latest!.relative_humidity_pct}%)`);

  // 3. Pause / resume / reset
  provider.pause();
  assert(provider.getSnapshot().controls.running === false, "pause must set running=false");
  provider.start();
  provider.stopTimer();
  assert(provider.getSnapshot().controls.running === true, "start must set running=true");
  const resetTime = Date.now();
  provider.reset();
  assert(
    provider.getSnapshot().events.every((e) => e.timestamp <= resetTime + 1000),
    "reset must clear live events (seeded historical events remain)",
  );
  assert(provider.getSnapshot().controls.pollution_level === 24, "reset must restore default pollution");
  console.log("✓ Start / pause / reset controls work");

  // 4. Full pollution-rise -> warning -> high -> buzzer -> filter -> recovery sequence
  provider.setControls({ pollution_level: 95, temperature_target: 23.5, humidity_target: 46 });
  let sawWarning = false;
  let sawBuzzer = false;
  let sawFilter = false;
  let sawHighAlert = false;
  let ticks = 0;
  for (; ticks < 40; ticks += 1) {
    provider.tick();
    const s = provider.getSnapshot();
    if (s.events.some((e) => e.type === "pollution_warning")) sawWarning = true;
    if (s.events.some((e) => e.type === "high_pollution_alert")) sawHighAlert = true;
    if (s.latest?.buzzer_status === "on") sawBuzzer = true;
    if (s.latest?.filter_status === "on") sawFilter = true;
    if (sawWarning && sawHighAlert && sawBuzzer && sawFilter) break;
  }
  assert(sawWarning, "warning event must be emitted");
  assert(sawHighAlert, "high pollution alert must be emitted");
  assert(sawBuzzer, "buzzer must activate on high pollution");
  assert(sawFilter, "automatic filtration must switch ON");
  console.log(`✓ Pollution rise sequence complete in ${ticks + 1} ticks (warning → high → buzzer → filter ON)`);

  // Mute must not clear alert
  provider.updateConfig({ buzzer_muted: true });
  snapshot = provider.getSnapshot();
  assert(snapshot.latest!.buzzer_status === "off", "muting must silence buzzer");
  assert(
    snapshot.events.some((e) => e.type === "high_pollution_alert" && e.status === "active"),
    "muting must NOT clear the high pollution alert",
  );
  console.log("✓ Buzzer mute silences output without clearing the alert");
  provider.updateConfig({ buzzer_muted: false });

  // Recovery with hysteresis
  provider.setControls({ pollution_level: 2 });
  let offTicks = 0;
  for (; offTicks < 60; offTicks += 1) {
    provider.tick();
    const s = provider.getSnapshot();
    if (s.latest?.filter_status === "off") break;
  }
  snapshot = provider.getSnapshot();
  assert(snapshot.latest?.filter_status === "off", "filter must switch OFF after recovery");
  assert(
    snapshot.events.some((e) => e.type === "filtration_deactivated"),
    "filtration deactivated event must exist",
  );
  assert(
    snapshot.events.some((e) => e.type === "high_pollution_alert" && e.status === "resolved"),
    "high pollution alert must resolve on recovery",
  );
  console.log(`✓ Hysteresis recovery complete in ${offTicks + 1} ticks (filter OFF, alerts resolved)`);

  // 5. Spike and smoke anomaly
  const preSpike = provider.getSnapshot().latest!.aqi_value;
  provider.triggerSpike();
  assert(provider.getSnapshot().latest!.aqi_value > preSpike + 5, "spike must immediately raise AQI");
  provider.setControls({ pollution_level: 5 });
  for (let i = 0; i < 30; i += 1) provider.tick();
  provider.triggerSmokeAnomaly();
  snapshot = provider.getSnapshot();
  assert(snapshot.latest!.smoke_anomaly_active === true, "smoke anomaly flag must be active");
  assert(snapshot.latest!.sensor_quality === "degraded", "smoke must degrade sensor quality");
  assert(snapshot.events.some((e) => e.type === "smoke_anomaly"), "smoke anomaly event must be logged");
  assert(snapshot.events.some((e) => e.type === "sensor_anomaly"), "sensor anomaly event must be logged");
  console.log("✓ Pollution spike and experimental smoke anomaly update readings & events");

  // 6. Manual override
  provider.updateConfig({ operating_mode: "manual", manual_filter_on: true });
  provider.tick();
  const manualSnapshot = provider.getSnapshot();
  assert(
    manualSnapshot.latest!.filter_status === "on" && manualSnapshot.latest!.manual_override,
    "manual ON must engage filter with override flag",
  );
  provider.updateConfig({ manual_filter_on: false });
  provider.tick();
  assert(provider.getSnapshot().latest!.filter_status === "off", "manual OFF must stop filter");
  console.log("✓ Manual override ON/OFF works");

  // 7. Analytics & investigator
  const final = provider.getSnapshot();
  const report = analyzeEnvironment({
    history: final.history,
    events: final.events,
    activations: final.activations,
    config: final.config,
    range: "7d",
  });
  assert(report.findings.length > 0, "investigator must produce findings");
  assert(getCorrelations(final.history).samples > 0, "correlations require samples");
  assert(getBeforeAfterFiltration(final.history).samples > 0, "before/after requires active filtration samples");
  assert(getCategoryDistribution(final.history, final.config).length === 4, "category distribution must have 4 categories");
  console.log(`✓ Analytics & rule-based investigator produced ${report.findings.length} findings`);

  provider.dispose();
  console.log("\nALL SIMULATION VERIFICATIONS PASSED");
}

run();
