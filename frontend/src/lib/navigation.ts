export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  group: "monitor" | "intelligence" | "system";
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Overview",
    shortLabel: "Overview",
    description: "Live environmental summary",
    group: "monitor",
  },
  {
    href: "/live-monitoring",
    label: "Live Monitoring",
    shortLabel: "Live",
    description: "Real-time sensor telemetry",
    group: "monitor",
  },
  {
    href: "/device-simulation",
    label: "Device Simulation",
    shortLabel: "Simulation",
    description: "Interactive ESP32 test bench",
    group: "monitor",
  },
  {
    href: "/analytics",
    label: "Environmental Analytics",
    shortLabel: "Analytics",
    description: "Patterns, trends and comparisons",
    group: "intelligence",
  },
  {
    href: "/investigator",
    label: "AI Environmental Investigator",
    shortLabel: "Investigator",
    description: "Rule-based anomaly analysis",
    group: "intelligence",
  },
  {
    href: "/adaptive-filtration",
    label: "Adaptive Filtration",
    shortLabel: "Filtration",
    description: "Filtration control centre",
    group: "intelligence",
  },
  {
    href: "/events",
    label: "Alerts & Event History",
    shortLabel: "Events",
    description: "Warnings, alerts and logs",
    group: "system",
  },
  {
    href: "/configuration",
    label: "Device Configuration",
    shortLabel: "Config",
    description: "Thresholds and device settings",
    group: "system",
  },
];

export const NAV_GROUPS: { key: NavItem["group"]; label: string }[] = [
  { key: "monitor", label: "Monitor" },
  { key: "intelligence", label: "Intelligence & Control" },
  { key: "system", label: "System" },
];
