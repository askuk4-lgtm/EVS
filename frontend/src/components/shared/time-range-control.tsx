"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TIME_RANGES, type TimeRange } from "@/lib/analytics/derive";

export function TimeRangeControl({
  value,
  onChange,
  className,
}: {
  value: TimeRange;
  onChange: (range: TimeRange) => void;
  className?: string;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as TimeRange)} className={className}>
      <TabsList aria-label="Select time range">
        {TIME_RANGES.map((range) => (
          <TabsTrigger key={range.value} value={range.value}>
            {range.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
