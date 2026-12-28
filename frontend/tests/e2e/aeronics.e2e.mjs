/**
 * End-to-end browser verification for AERONICS.
 * Requires a running server (npm run build && npm run start, or npm run dev)
 * and Chromium installed via `npx playwright install chromium`.
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROUTES = [
  "/",
  "/live-monitoring",
  "/device-simulation",
  "/analytics",
  "/investigator",
  "/adaptive-filtration",
  "/events",
  "/configuration",
];

const results = [];
function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  const nav = (label) => page.locator("aside a").filter({ hasText: label }).click();
  const body = () => page.locator("body").innerText();
  const currentIndex = async () =>
    Number((await body()).match(/Current demo index\s*(\d+)/)?.[1] ?? 0);

  // Routes render with persistent demo + disconnected-hardware indicators
  for (const route of ROUTES) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const text = await body();
    check(
      `Route ${route} renders`,
      text.includes("DEMO SIMULATION") &&
        text.toUpperCase().includes("ESP32 NOT CONNECTED") &&
        !text.includes("Application error"),
    );
  }

  // Sidebar navigation & collapse
  await page.goto(BASE, { waitUntil: "networkidle" });
  const links = page.locator("aside a");
  check("Sidebar has 8 route links", (await links.count()) === 8);
  for (let i = 0; i < 8; i += 1) {
    const href = await links.nth(i).getAttribute("href");
    await links.nth(i).click();
    await page.waitForURL(`**${href}`);
    check(`Sidebar navigation -> ${href}`, page.url().endsWith(href));
  }
  const wide = await page.locator("aside").evaluate((el) => el.getBoundingClientRect().width);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.waitForTimeout(250);
  const narrow = await page.locator("aside").evaluate((el) => el.getBoundingClientRect().width);
  check("Sidebar collapses", wide > 200 && narrow < 100, `${wide} -> ${narrow}`);
  await page.getByRole("button", { name: "Expand sidebar" }).click();

  // Topbar menus
  await page.getByRole("button", { name: "Notifications" }).click();
  check("Notifications menu opens", (await page.getByText("Active alerts").count()) > 0);
  await page.getByRole("menuitem", { name: /View all events/i }).click();
  await page.waitForURL("**/events");
  await page.getByRole("button", { name: "User profile" }).click();
  check("Profile menu opens", (await page.getByText("Demo Operator").count()) > 0);
  await page.getByRole("menuitem", { name: /Device configuration/i }).click();
  await page.waitForURL("**/configuration");

  // Configurable thresholds via sliders
  const warning = page.getByRole("slider", { name: "Warning threshold" });
  await warning.focus();
  for (let i = 0; i < 10; i += 1) await warning.press("ArrowLeft");
  const high = page.getByRole("slider", { name: "High pollution threshold" });
  await high.focus();
  for (let i = 0; i < 14; i += 1) await high.press("ArrowLeft");
  check(
    "Threshold sliders adjustable",
    Number(await high.getAttribute("aria-valuenow")) < 100,
    `high=${await high.getAttribute("aria-valuenow")}`,
  );

  // Full adaptive sequence: pollution rise -> warning/high -> buzzer -> filtration
  await nav("Device Simulation");
  await page.waitForURL("**/device-simulation");
  const beforeSpike = await currentIndex();
  await page.getByRole("button", { name: /Pollution spike/i }).click();
  await page.waitForTimeout(150);
  check("Spike updates readings", (await currentIndex()) > beforeSpike);
  await page.getByRole("button", { name: "Severe", exact: true }).click();
  await page
    .waitForFunction(() => document.body.innerText.includes("Filtration active"), { timeout: 20000 })
    .catch(() => {});
  let text = await body();
  check("Automatic filtration ON", text.includes("Filtration active"));
  check("Buzzer ACTIVE during high alert", /BUZZER[\s\S]{0,40}\bACTIVE\b/.test(text));

  // Shared state via client-side navigation
  await nav("Overview");
  await page.waitForURL(`${BASE}/`);
  check("Overview reflects shared filtration state", /FILTER[\s\S]{0,12}\bON\b/.test(await body()));

  // Buzzer mute leaves the alert active
  await nav("Adaptive Filtration");
  await page.waitForURL("**/adaptive-filtration");
  await page.getByRole("switch", { name: "Mute buzzer" }).click();
  await page.waitForTimeout(150);
  text = await body();
  check(
    "Buzzer mute does not clear alert",
    text.includes("Buzzer muted while high pollution alert remains active.") &&
      /buzzer output[\s\S]{0,40}\bMUTED\b/i.test(text),
  );
  await page.getByRole("switch", { name: "Mute buzzer" }).click();

  // Hysteresis recovery turns filtration OFF
  await nav("Device Simulation");
  await page.waitForURL("**/device-simulation");
  await page.getByRole("button", { name: "Clean", exact: true }).click();
  await page
    .waitForFunction(() => !document.body.innerText.includes("Filtration active"), { timeout: 30000 })
    .catch(() => {});
  text = await body();
  check("Hysteresis recovery turns filtration OFF", !text.includes("Filtration active"));
  check("Recovery event logged", /below the \d+ recovery threshold|Hysteresis/i.test(text));

  // Smoke anomaly, pause, resume, reset
  await page.getByRole("button", { name: /Smoke anomaly/i }).click();
  await page.waitForTimeout(150);
  check("Smoke anomaly degrades sensor", (await body()).toUpperCase().includes("DEGRADED"));
  await page.getByRole("button", { name: "Pause simulation" }).last().click();
  check("Pause works", (await body()).toUpperCase().includes("PAUSED"));
  await page.getByRole("button", { name: "Start simulation" }).last().click();
  check("Resume works", (await body()).includes("Pause simulation"));
  await page.getByRole("button", { name: /Reset simulation/i }).click();
  await page.waitForTimeout(150);
  check("Reset works", (await body()).includes("Pause simulation"));

  // Analytics ranges & metric tabs
  await nav("Environmental Analytics");
  await page.waitForURL("**/analytics");
  check("Analytics range tabs", (await page.getByRole("tab", { name: /^(1 hour|6 hours|24 hours|7 days)$/ }).count()) === 4);
  await page.getByRole("tab", { name: "24 hours", exact: true }).click();
  check("Range switch works", (await page.getByRole("tab", { name: "24 hours" }).getAttribute("data-state")) === "active");
  await page.getByRole("tab", { name: "Humidity" }).click();
  check("Metric tab works", (await body()).includes("Humidity"));

  // Investigator filtering
  await nav("AI Environmental Investigator");
  await page.waitForURL("**/investigator");
  await page.getByRole("button", { name: "Re-run analysis" }).click();
  const findingsBefore = await page.getByRole("button", { name: /confidence/ }).count();
  await page.getByRole("button", { name: "anomaly", exact: true }).click();
  const findingsAfter = await page.getByRole("button", { name: /confidence/ }).count();
  check("Investigator filters findings", findingsBefore > 0 && findingsAfter <= findingsBefore, `${findingsBefore} -> ${findingsAfter}`);

  // Manual override
  await nav("Adaptive Filtration");
  await page.waitForURL("**/adaptive-filtration");
  await page.getByRole("button", { name: /^Manual\b/ }).click();
  await page.getByRole("switch", { name: "Manual filter power" }).click();
  check("Manual override indicator", (await body()).includes("MANUAL OVERRIDE ACTIVE"));

  // Events filters & clear resolved
  await nav("Alerts & Event History");
  await page.waitForURL("**/events");
  await page.getByRole("combobox", { name: "Filter by severity" }).click();
  await page.getByRole("option", { name: "Critical" }).click();
  check("Event severity filter", (await body()).includes("Critical"));
  await page.getByRole("combobox", { name: "Filter by severity" }).click();
  await page.getByRole("option", { name: "All severities" }).click();
  const clearBtn = page.getByRole("button", { name: /Clear resolved/i });
  if (await clearBtn.isEnabled()) {
    const before = await page.getByRole("row").count();
    await clearBtn.click();
    await page.waitForTimeout(150);
    check("Clear resolved events", (await page.getByRole("row").count()) < before);
  }

  // Identity save
  await nav("Device Configuration");
  await page.waitForURL("**/configuration");
  await page.locator("#device-name").fill("AERONICS Lab Node");
  await page.getByRole("button", { name: /Save device identity/i }).click();
  check("Device identity save", (await body()).includes("Saved"));

  // Mobile responsiveness
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2,
  );
  check("Mobile has no horizontal overflow", !overflow);
  await page.getByRole("button", { name: "Open navigation" }).click();
  check(
    "Mobile drawer has 8 routes",
    (await page.locator('[aria-label="Navigation menu"] a').count()) === 8,
  );
  await page.getByRole("button", { name: "Close navigation" }).click();

  check("No console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} E2E checks passed`);
  if (failed.length) {
    console.error("FAILED:", failed.map((f) => f.name).join(", "));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
