"use client";

import { formatDateTime } from "@/lib/utils";

export interface ChartTooltipEntry {
  name?: string | number;
  dataKey?: string | number;
  value?: string | number;
  color?: string;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: readonly ChartTooltipEntry[];
  label?: string | number;
  formatter?: (name: string, value: number, entry: ChartTooltipEntry) => string;
}

export function ChartTooltip({ active, payload, label, formatter }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const timestamp = typeof label === "number" ? label : Number(label);
  return (
    <div className="min-w-[170px] rounded-md border border-border-strong bg-[#141a16] px-3 py-2.5 shadow-xl">
      <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-subtle">
        {Number.isFinite(timestamp) && timestamp > 0 ? formatDateTime(timestamp) : String(label ?? "")}
      </div>
      <div className="flex flex-col gap-1">
        {payload.map((entry, index) => {
          const name = String(entry.name ?? entry.dataKey ?? "");
          const value = Number(entry.value ?? 0);
          return (
            <div key={`${name}-${index}`} className="flex items-center justify-between gap-4 text-[11px]">
              <span className="flex items-center gap-1.5 text-muted">
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: entry.color ?? "#b7f33b" }}
                />
                {name}
              </span>
              <span className="mono-value font-medium text-foreground">
                {formatter ? formatter(name, value, entry) : value.toFixed(1)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
