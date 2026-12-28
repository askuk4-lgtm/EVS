"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/shared/chart-tooltip";
import type { ChartPoint } from "@/lib/analytics/derive";
import { formatShortTime } from "@/lib/utils";

export function TemperatureHumidityChart({
  data,
  height = 240,
}: {
  data: ChartPoint[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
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
            yAxisId="temp"
            domain={["dataMin - 2", "dataMax + 2"]}
            tick={{ fill: "#647269", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(value: number) => `${value.toFixed(0)}°`}
          />
          <YAxis
            yAxisId="humidity"
            orientation="right"
            domain={[0, 100]}
            tick={{ fill: "#647269", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={38}
            tickFormatter={(value: number) => `${value.toFixed(0)}%`}
          />
          <Tooltip
            content={
              <ChartTooltip
                formatter={(name, value) =>
                  name.toLowerCase().includes("temp") ? `${value.toFixed(1)} °C` : `${value.toFixed(1)} %`
                }
              />
            }
            cursor={{ stroke: "#4b574e", strokeDasharray: "3 3" }}
          />
          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="temperature_c"
            name="Temperature"
            stroke="#F5B83D"
            strokeWidth={1.8}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="humidity"
            type="monotone"
            dataKey="relative_humidity_pct"
            name="Relative humidity"
            stroke="#42CBE0"
            strokeWidth={1.8}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
