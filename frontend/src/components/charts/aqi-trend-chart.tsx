"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/shared/chart-tooltip";
import type { ChartPoint } from "@/lib/analytics/derive";
import type { DeviceConfig } from "@/lib/telemetry/schema";
import { formatShortTime } from "@/lib/utils";

export function AqiTrendChart({
  data,
  config,
  showThresholds = true,
  showPreFiltration = true,
  height = 280,
}: {
  data: ChartPoint[];
  config: DeviceConfig;
  showThresholds?: boolean;
  showPreFiltration?: boolean;
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="aqi-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B7F33B" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#B7F33B" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#222a25" strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatShortTime}
            tick={{ fill: "#647269", fontSize: 10 }}
            axisLine={{ stroke: "#252d28" }}
            tickLine={false}
            minTickGap={42}
          />
          <YAxis
            domain={[0, (dataMax: number) => Math.max(180, Math.ceil(dataMax / 50) * 50)]}
            tick={{ fill: "#647269", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            content={<ChartTooltip formatter={(_, value) => `${value.toFixed(1)}`} />}
            cursor={{ stroke: "#4b574e", strokeDasharray: "3 3" }}
          />
          {showThresholds && (
            <>
              <ReferenceLine
                y={config.warning_threshold}
                stroke="#F5913E"
                strokeOpacity={0.55}
                strokeDasharray="4 4"
                label={{ value: "Warning", fill: "#F5913E", fontSize: 9, position: "insideTopRight" }}
              />
              <ReferenceLine
                y={config.high_pollution_threshold}
                stroke="#F25570"
                strokeOpacity={0.6}
                strokeDasharray="4 4"
                label={{ value: "High", fill: "#F25570", fontSize: 9, position: "insideTopRight" }}
              />
            </>
          )}
          {showPreFiltration && (
            <Area
              type="monotone"
              dataKey="pre_filtration_aqi"
              name="Pre-filtration est."
              stroke="#42CBE0"
              strokeOpacity={0.65}
              strokeWidth={1.4}
              strokeDasharray="4 3"
              fill="none"
              dot={false}
              isAnimationActive={false}
            />
          )}
          <Area
            type="monotone"
            dataKey="aqi"
            name="Demo AQI index"
            stroke="#B7F33B"
            strokeWidth={2}
            fill="url(#aqi-fill)"
            dot={false}
            activeDot={{ r: 4, fill: "#B7F33B", stroke: "#0a0c0b", strokeWidth: 2 }}
            animationDuration={450}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
