"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/shared/chart-tooltip";
import type {
  CategoryShare,
  DailyPattern,
  FiltrationComparison,
  HourlyPattern,
} from "@/lib/analytics/derive";
import { formatShortTime } from "@/lib/utils";

export function HourlyPatternChart({
  data,
  metric = "avgAqi",
  height = 260,
}: {
  data: HourlyPattern[];
  metric?: "avgAqi" | "avgTemperature" | "avgHumidity";
  height?: number;
}) {
  const color = metric === "avgAqi" ? "#B7F33B" : metric === "avgTemperature" ? "#F5B83D" : "#42CBE0";
  const name =
    metric === "avgAqi" ? "Avg demo AQI" : metric === "avgTemperature" ? "Avg temperature °C" : "Avg humidity %";
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="#222a25" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#647269", fontSize: 9 }} axisLine={{ stroke: "#252d28" }} tickLine={false} interval={2} />
          <YAxis tick={{ fill: "#647269", fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#ffffff06" }} />
          <Bar dataKey={metric} name={name} radius={[3, 3, 0, 0]} fill={color} fillOpacity={0.8} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyPatternChart({ data, height = 260 }: { data: DailyPattern[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="daily-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#42CBE0" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#42CBE0" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#222a25" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#647269", fontSize: 10 }} axisLine={{ stroke: "#252d28" }} tickLine={false} />
          <YAxis tick={{ fill: "#647269", fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="monotone" dataKey="avgAqi" name="Avg demo AQI" stroke="#B7F33B" strokeWidth={2} fill="none" dot={{ r: 2, fill: "#B7F33B" }} isAnimationActive={false} />
          <Area type="monotone" dataKey="peakAqi" name="Peak demo AQI" stroke="#42CBE0" strokeWidth={1.6} fill="url(#daily-fill)" dot={{ r: 2, fill: "#42CBE0" }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BeforeAfterChart({
  data,
  height = 240,
}: {
  data: FiltrationComparison["series"];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="ba-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5913E" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#F5913E" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#222a25" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="timestamp" tickFormatter={formatShortTime} tick={{ fill: "#647269", fontSize: 10 }} axisLine={{ stroke: "#252d28" }} tickLine={false} minTickGap={42} />
          <YAxis tick={{ fill: "#647269", fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="monotone" dataKey="before" name="Before filtration" stroke="#F5913E" strokeWidth={1.8} fill="url(#ba-fill)" dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="after" name="After filtration" stroke="#B7F33B" strokeWidth={2} dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDistributionBar({ data }: { data: CategoryShare[] }) {
  return (
    <div className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-3">
        {data.map((item) =>
          item.percentage > 0 ? (
            <div
              key={item.category}
              style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
              title={`${item.label}: ${item.percentage}%`}
              className="h-full transition-[width] duration-500"
            />
          ) : null,
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {data.map((item) => (
          <div key={item.category} className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-2/60 px-2.5 py-1.5">
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="size-2 rounded-sm" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
            <span className="mono-value text-[11px] font-semibold text-foreground">{item.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
