"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Activity,
  BellRing,
  ChevronLeft,
  Cpu,
  Gauge,
  LayoutDashboard,
  PanelLeftOpen,
  ScanSearch,
  Settings2,
  SlidersHorizontal,
  Wind,
  X,
} from "lucide-react";
import { NAV_GROUPS, NAV_ITEMS, type NavItem } from "@/lib/navigation";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { Badge } from "@/components/ui/badge";
import { BrandWordmark } from "@/components/layout/brand-mark";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "/": LayoutDashboard,
  "/live-monitoring": Activity,
  "/device-simulation": Cpu,
  "/analytics": Gauge,
  "/investigator": ScanSearch,
  "/adaptive-filtration": Wind,
  "/events": BellRing,
  "/configuration": Settings2,
};

function NavLinks({
  collapsed,
  onNavigate,
  activeAlerts,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  activeAlerts: number;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-5 px-2.5 py-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.key} className="flex flex-col gap-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 eyebrow">{group.label}</div>
          )}
          {NAV_ITEMS.filter((item) => item.group === group.key).map((item: NavItem) => {
            const Icon = ICONS[item.href] ?? Activity;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-lime/10 text-lime"
                    : "text-muted hover:bg-surface-2 hover:text-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-lime" />
                )}
                <Icon className={cn("size-4 shrink-0", active ? "text-lime" : "text-subtle group-hover:text-foreground")} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.href === "/events" && activeAlerts > 0 && (
                  <span className="ml-auto rounded bg-rose/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose">
                    {activeAlerts}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="mt-auto border-t border-border px-3 py-3">
      {!collapsed ? (
        <div className="rounded-lg border border-border bg-surface-2/70 p-3">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-lime animate-pulse-lime" />
            <span className="text-[11px] font-semibold tracking-wide text-foreground">DEMO SIMULATION</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-subtle">
            Synthetic telemetry engine. ESP32 hardware is not connected.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Badge variant="cyan" className="text-[9px]">FastAPI / MQTT ready</Badge>
          </div>
        </div>
      ) : (
        <div className="flex justify-center" title="Demo simulation · ESP32 not connected">
          <span className="size-2 rounded-full bg-lime animate-pulse-lime" />
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const collapsed = useAeronicsStore((state) => state.ui.sidebarCollapsed);
  const toggleSidebar = useAeronicsStore((state) => state.ui.toggleSidebar);
  const activeAlerts = useAeronicsStore((state) =>
    state.events.filter((e) => e.status === "active" && !e.acknowledged).length,
  );

  return (
    <aside
      className={cn(
        "hidden lg:flex shrink-0 flex-col border-r border-border bg-[#0e1210] transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-[252px]",
      )}
    >
      <div className={cn("flex h-[62px] items-center border-b border-border px-3.5", collapsed && "justify-center px-0")}>
        <BrandWordmark compact={collapsed} />
      </div>
      <div className="flex-1 overflow-y-auto">
        <NavLinks collapsed={collapsed} activeAlerts={activeAlerts} />
      </div>
      <SidebarFooter collapsed={collapsed} />
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="flex h-9 items-center justify-center gap-2 border-t border-border text-[11px] text-subtle transition-colors hover:bg-surface-2 hover:text-foreground cursor-pointer"
      >
        {collapsed ? <PanelLeftOpen className="size-4" /> : <><ChevronLeft className="size-4" /> Collapse</>}
      </button>
    </aside>
  );
}

export function MobileSidebar() {
  const open = useAeronicsStore((state) => state.ui.mobileNavOpen);
  const setOpen = useAeronicsStore((state) => state.ui.setMobileNavOpen);
  const activeAlerts = useAeronicsStore((state) =>
    state.events.filter((e) => e.status === "active" && !e.acknowledged).length,
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 lg:hidden" />
        <DialogPrimitive.Content
          aria-label="Navigation menu"
          className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-border-strong bg-[#0e1210] shadow-2xl focus:outline-none lg:hidden"
        >
          <div className="flex h-[62px] items-center justify-between border-b border-border px-4">
            <BrandWordmark />
            <DialogPrimitive.Close className="text-muted hover:text-foreground cursor-pointer" aria-label="Close navigation">
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto">
            <NavLinks collapsed={false} onNavigate={() => setOpen(false)} activeAlerts={activeAlerts} />
          </div>
          <div className="px-2 pb-3">
            <SidebarFooter collapsed={false} />
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function MobileNavTrigger() {
  const setOpen = useAeronicsStore((state) => state.ui.setMobileNavOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open navigation"
      className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-2 text-muted hover:text-foreground lg:hidden cursor-pointer"
    >
      <SlidersHorizontal className="size-4" />
    </button>
  );
}
