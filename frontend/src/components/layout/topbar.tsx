"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CircleAlert,
  Pause,
  Play,
  Radio,
  UserRound,
  WifiOff,
} from "lucide-react";
import { BrandWordmark } from "@/components/layout/brand-mark";
import { MobileNavTrigger } from "@/components/layout/sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAeronicsStore } from "@/store/use-aeronics-store";
import { formatClock, formatDate, formatRelativeAge } from "@/lib/utils";

function LiveClock() {
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="hidden xl:flex flex-col items-end leading-tight tabular-nums" suppressHydrationWarning>
      <span className="text-[12px] font-medium text-foreground">{now ? formatClock(now) : "--:--:--"}</span>
      <span className="text-[10px] text-subtle">{now ? formatDate(now) : "—"}</span>
    </div>
  );
}

export function Topbar() {
  const router = useRouter();
  const config = useAeronicsStore((state) => state.config);
  const controls = useAeronicsStore((state) => state.controls);
  const events = useAeronicsStore((state) => state.events);
  const connection = useAeronicsStore((state) => state.connection);
  const lastUpdated = useAeronicsStore((state) => state.latest?.timestamp ?? 0);
  const start = useAeronicsStore((state) => state.start);
  const pause = useAeronicsStore((state) => state.pause);
  const acknowledgeEvent = useAeronicsStore((state) => state.acknowledgeEvent);

  const activeEvents = events.filter((e) => e.status === "active");
  const unacknowledged = activeEvents.filter((e) => !e.acknowledged).length;

  return (
    <header className="sticky top-0 z-40 flex h-[62px] shrink-0 items-center justify-between gap-3 border-b border-border bg-[#0c100e]/95 px-4 backdrop-blur-sm lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <MobileNavTrigger />
        <div className="lg:hidden">
          <BrandWordmark compact />
        </div>
        <div className="hidden items-center gap-2.5 lg:flex">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 rounded-[5px] border border-amber/30 bg-amber/10 px-2 py-1">
                <WifiOff className="size-3 text-amber" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-amber">
                  ESP32 Not Connected
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              No hardware or FastAPI/MQTT bridge is connected. All readings are produced locally by the simulation provider ({connection}).
            </TooltipContent>
          </Tooltip>
          <Badge variant="default" className="gap-1.5">
            <span className={controls.running ? "size-1.5 rounded-full bg-lime animate-pulse-lime" : "size-1.5 rounded-full bg-muted"} />
            {controls.running ? "Simulated Stream" : "Simulation Paused"}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              onClick={controls.running ? pause : start}
              aria-label={controls.running ? "Pause simulation" : "Start simulation"}
              className="hidden sm:inline-flex"
            >
              {controls.running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{controls.running ? "Pause" : "Resume"}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle the local simulated telemetry stream.</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Bell className="size-4" />
              {unacknowledged > 0 && (
                <span className="absolute right-1 top-1 flex size-3.5 items-center justify-center rounded-full bg-rose text-[9px] font-bold text-white">
                  {Math.min(9, unacknowledged)}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[320px]">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Active alerts</span>
              <span className="text-lime">{activeEvents.length} active</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {activeEvents.length === 0 ? (
              <div className="px-3 py-5 text-center text-xs text-subtle">
                No active alerts. Conditions are within configured thresholds.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto py-1">
                {activeEvents.slice(0, 6).map((event) => (
                  <div key={event.id} className="flex items-start gap-2.5 px-3 py-2 hover:bg-surface-2">
                    <CircleAlert
                      className={
                        event.severity === "critical"
                          ? "mt-0.5 size-3.5 shrink-0 text-rose"
                          : event.severity === "warning"
                            ? "mt-0.5 size-3.5 shrink-0 text-orange"
                            : "mt-0.5 size-3.5 shrink-0 text-amber"
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-foreground">{event.title}</span>
                        <span className="shrink-0 text-[10px] text-subtle">
                          {formatRelativeAge(event.timestamp, lastUpdated || Date.now())}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{event.description}</p>
                      {!event.acknowledged && (
                        <button
                          type="button"
                          onClick={() => acknowledgeEvent(event.id)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-lime hover:underline cursor-pointer"
                        >
                          <CheckCheck className="size-3" /> Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/events")}>
              <Bell className="size-3.5 text-muted" /> View all events
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="User profile">
              <span className="flex size-7 items-center justify-center rounded-full border border-lime/30 bg-lime/10 text-lime">
                <UserRound className="size-3.5" />
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col gap-0.5 normal-case">
                <span className="text-xs font-semibold text-foreground">Demo Operator</span>
                <span className="text-[10px] font-normal text-subtle">Local simulation workspace</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/configuration")}>
              <Radio className="size-3.5 text-muted" /> Device configuration
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/events")}>
              <CircleAlert className="size-3.5 text-muted" /> Event history
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="px-2.5 py-1.5 text-[10px] leading-relaxed text-subtle">
              Node: {config.device_name} · {config.device_id}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="hidden h-7 w-px bg-border xl:block" />
        <LiveClock />
      </div>
    </header>
  );
}
