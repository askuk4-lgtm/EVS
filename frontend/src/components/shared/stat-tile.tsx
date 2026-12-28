import * as React from "react";
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  unit,
  hint,
  icon,
  accent = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: string;
  icon?: React.ReactNode;
  accent?: "default" | "lime" | "cyan" | "amber" | "rose";
  className?: string;
}) {
  const accentText = {
    default: "text-foreground",
    lime: "text-lime",
    cyan: "text-cyan",
    amber: "text-amber",
    rose: "text-rose",
  }[accent];

  return (
    <div className={cn("panel flex flex-col justify-between p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{label}</span>
        {icon && <span className="text-subtle">{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className={cn("mono-value text-[26px] font-semibold leading-none", accentText)}>
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-subtle">{unit}</span>}
      </div>
      {hint && <p className="mt-2 text-[11px] leading-snug text-subtle">{hint}</p>}
    </div>
  );
}
