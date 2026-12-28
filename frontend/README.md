# AERONICS

**Sense. Think. Adapt. Breathe.**

AERONICS is a premium environmental intelligence dashboard for an IoT-based environmental monitoring and adaptive air-filtration system. This first release is a **fully functional demo simulation** — no ESP32 hardware, MQTT broker, backend, or trained AI service is required or falsely represented as connected.

> **Important demo notice:** All readings are generated locally by a deterministic rule-based simulation engine. Raw dust sensor ADC values are kept separate from estimated particulate concentration and an **illustrative demo index**, which is **not a certified official AQI**.

---

## Features

1. **Overview** — animated AQI demo gauge, raw dust ADC, estimated particulates (µg/m³), temperature, humidity, filter and buzzer states, device status, last updated timestamp, selectable 1h / 6h / 24h / 7d trends, temperature & humidity chart, pollution event timeline, filter activation history and condition summary.
2. **Live Monitoring** — rolling 1-hour live simulated stream, quick spike/smoke injection, and the shared Zod-validated telemetry payload viewer.
3. **Device Simulation** — interactive ESP32 node bench (controller, dust sensor, T/H sensor, OLED display, buzzer, fan/filter), pollution / temperature / humidity controls, presets, spike & smoke anomaly injection, start / pause / reset, speed control and animated airflow.
4. **Environmental Analytics** — hourly and daily patterns, temperature and humidity trends, detected pollution spikes, filter activation frequency, average pollution, time spent in each category, and before/after filtration comparisons.
5. **AI Environmental Investigator** — transparent **rule-based** anomaly detection, correlations (Pearson r), possible contributing factors and suggested next actions. Observed readings and possible explanations are explicitly separated; no trained model is claimed.
6. **Adaptive Filtration** — filter/fan state, automatic or manual override, before/after estimates, estimated improvement, total runtime, activation history, buzzer mute, hysteresis progress and an animated particle-removal chamber.
7. **Alerts & Event History** — pollution warnings, high pollution alerts, filtration activations/deactivations, sensor anomalies and experimental smoke anomalies with severity filters, search, acknowledgement and clearing of resolved events.
8. **Device Configuration** — device name/ID, warning/high/recovery thresholds, recovery hold duration, operating mode, buzzer enable/mute, simulation speed, sensor status and explicit hardware-not-connected notice.

---

## Technology stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript** (strict, `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** + **shadcn/ui** primitives on **Radix UI**
- **Motion for React** for gauge, fan, particle and airflow animations
- **Recharts** for interactive analytics
- **Zustand** for shared application & simulation state
- **Zod** for telemetry/config/command validation
- **TanStack Query** for telemetry and investigation queries (ready for API swap)
- **Lucide React** icons
- **Inter** + **Geist Mono** typography

---

## Getting started

Requirements: **Node.js 20+** (developed on Node 26) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build & checks

```bash
npm run typecheck              # strict TypeScript check
npm run build                  # production build
npm run start                  # serve production build
npm run verify:simulation      # end-to-end rule-engine verification
npm run test:e2e               # browser E2E (with server running)
```

`npm run verify:simulation` exercises seeding/validation, all simulation controls, the complete pollution-rise → warning → high alert → buzzer → filtration → hysteresis recovery sequence, manual override, spike/smoke anomalies, analytics and the rule-based investigator.

For browser E2E, install Chromium once with `npx playwright install chromium`, start the app (`npm run start` or `npm run dev`), then run `npm run test:e2e` (or set `BASE_URL` for another host/port). `tests/e2e/aeronics.e2e.mjs` verifies all 8 routes, navigation, sidebar collapse, topbar menus, every control, the full adaptive sequence including mute-without-clearing-alert and hysteresis recovery, analytics/investigator/events/configuration interactions, mobile responsiveness and absence of console errors.

---

## Testing the full adaptive sequence

1. Open **Device Simulation**.
2. Raise **Ambient pollution** to `Severe (85%)` (or click **Pollution spike** / **Smoke anomaly**).
3. Watch the demo index cross the **warning** threshold (100), then the **high pollution** threshold (150):
   - A pollution warning and high pollution alert appear in the event log and topbar notifications.
   - The simulated buzzer switches **ON** (unless muted or disabled — muting silences audio but leaves the alert active).
   - Automatic filtration switches **ON** and the airflow / particle animations start.
4. Reduce **Ambient pollution** to `Clean (20%)` or lower.
5. Once the measured demo index stays below the **recovery threshold** (60) for the configured **recovery hold duration** (8s by default), the filter switches **OFF** and alerts resolve. This hysteresis gap prevents rapid ON/OFF switching.

---

## Architecture

```text
src/
├── app/                          # App Router pages (8 routes) + layout & global styling
├── components/
│   ├── ui/                       # shadcn/ui + Radix primitives
│   ├── layout/                   # AppShell, collapsible sidebar, topbar, demo notice
│   ├── providers/                # DataProviderRuntime (provider ↔ Zustand ↔ Query)
│   ├── charts/                   # Recharts visualisations
│   ├── shared/                   # Gauge, airflow, status pills, event/activation lists
│   └── overview/, simulation/    # Feature-specific composite components
├── hooks/                        # TanStack Query telemetry & investigator hooks
├── lib/
│   ├── telemetry/schema.ts       # Zod schemas & shared telemetry types
│   ├── providers/
│   │   ├── types.ts              # TelemetryDataProvider, Esp32DataProvider, DeviceCommand
│   │   ├── simulation-provider.ts# SimulationDataProvider (active demo provider)
│   │   ├── esp32-provider.ts     # UnconfiguredEsp32Provider (explicitly disconnected)
│   │   └── index.ts              # Provider factory
│   ├── simulation/engine.ts      # Pure rule engine, calibration & seeded history
│   ├── analytics/derive.ts       # Patterns, spikes, correlations, before/after
│   ├── investigator/analyze.ts   # Transparent rule-based findings
│   └── navigation.ts, utils.ts
├── store/use-aeronics-store.ts   # Zustand store synced from the active provider
└── ...
scripts/verify-simulation.ts      # Automated rule-engine verification
tests/e2e/aeronics.e2e.mjs        # Playwright browser E2E suite
```

### Shared telemetry model

`TelemetryReading` (Zod-validated) includes:

`device_id`, `timestamp`, `dust_adc_raw`, `dust_estimate_ug_m3`, `temperature_c`, `relative_humidity_pct`, `aqi_value`, `aqi_source`, `filter_status`, `buzzer_status`, `operating_mode`, `sensor_quality`, plus derived `aqi_category`, `ambient_estimate_ug_m3`, `pre_filtration_aqi`, `post_filtration_aqi`, `manual_override` and `smoke_anomaly_active`.

- `dust_adc_raw` — 0–4095 12-bit analog sample.
- `dust_estimate_ug_m3` — illustrative calibration from the raw ADC (`baseline 120`, `0.145 µg/m³` per count).
- `aqi_value` — illustrative piecewise demo index with `aqi_source: "simulated_estimate"`, **not** an official AQI.
- Initial demo thresholds: Good ≤ 50, Moderate ≤ 100, Warning ≤ 150, High pollution > 150 (all configurable, with hysteresis recovery below 60).

### Provider abstraction

Components never import dummy data directly. They read from the Zustand store, which `DataProviderRuntime` synchronizes with the active `TelemetryDataProvider`. TanStack Query wraps range/investigator derivations so the `queryFn` can later call a FastAPI endpoint without changing page components.

- `SimulationDataProvider` — active provider; `connection: "demo_simulation"`, seeded 7-day history, live tick engine, validation at ingestion boundary, error state for invalid config.
- `Esp32DataProvider` — interface for future hardware (`transport: "mqtt"`, `telemetryTopic`, `commandTopic`, `publishCommand`, `parseTelemetry`, `onError`, `onEvent`).
- `UnconfiguredEsp32Provider` — scaffold returning `connection: "disconnected"` and `HARDWARE_UNAVAILABLE` errors; it never fabricates connectivity.

### Future ESP32 / FastAPI / MQTT integration

Planned path:

```text
ESP32 sensors ──MQTT──> FastAPI subscriber ──Zod/TelemetryReadingSchema──> ProviderSnapshot ──> Dashboard
Dashboard command ──HTTP/MQTT──> FastAPI ──MQTT command topic──> ESP32 actuator (filter / buzzer)
```

`DeviceCommandSchema` already defines `set_operating_mode`, `set_filter`, `set_buzzer_mute` and `set_thresholds`. Replace the active provider with an `Esp32DataProvider` implementation and swap the TanStack Query `queryFn`s to fetch from FastAPI; shared types, validation, UI and state remain unchanged.

---

## Design identity

Dark charcoal canvas (`#0A0C0B`), graphite surfaces (`#111513`), subtle borders (`#252D28`), electric lime primary accent (`#B7F33B`) and restrained cyan secondary data (`#42CBE0`). Industrial typography, tabular numerals, crisp 1px borders, minimal micro-interactions and a persistent **DEMO SIMULATION** indicator across every view.
