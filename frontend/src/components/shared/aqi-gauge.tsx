"use client";

import * as React from "react";
import { motion } from "motion/react";
import { AQI_CATEGORY_META, type AqiCategory, type DeviceConfig } from "@/lib/telemetry/schema";
import { clamp } from "@/lib/utils";

const CX = 130;
const CY = 124;
const R = 88;
const START_DEG = 135;
const SWEEP_DEG = 270;
const MAX_SCALE = 300;

function polar(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) };
}

function arcPath(startDeg: number, endDeg: number, radius: number): string {
  const start = polar(startDeg, radius);
  const end = polar(endDeg, radius);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const TRACK_PATH = arcPath(START_DEG, START_DEG + SWEEP_DEG, R);
const TICKS = [0, 50, 100, 150, 200, 250, 300];

export function AqiGauge({
  aqi,
  category,
  config,
  compact = false,
}: {
  aqi: number;
  category: AqiCategory;
  config: DeviceConfig;
  compact?: boolean;
}) {
  const meta = AQI_CATEGORY_META[category];
  const fraction = clamp(aqi / MAX_SCALE, 0, 1);
  const tip = polar(START_DEG + fraction * SWEEP_DEG, R);

  const zones = [
    { from: 0, to: 50, color: "#B7F33B" },
    { from: 50, to: config.warning_threshold, color: "#E8D44D" },
    { from: config.warning_threshold, to: config.high_pollution_threshold, color: "#F5913E" },
    { from: config.high_pollution_threshold, to: MAX_SCALE, color: "#F25570" },
  ];

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 260 210"
        className={compact ? "w-[220px] max-w-full" : "w-[270px] max-w-full"}
        role="img"
        aria-label={`Illustrative demo air quality index ${Math.round(aqi)}, ${meta.label}`}
      >
        {/* Subtle threshold zone ring */}
        {zones.map((zone, index) => {
          if (zone.to <= zone.from) return null;
          const fromDeg = START_DEG + (zone.from / MAX_SCALE) * SWEEP_DEG;
          const toDeg = START_DEG + (zone.to / MAX_SCALE) * SWEEP_DEG;
          return (
            <path
              key={index}
              d={arcPath(fromDeg, toDeg, R + 15)}
              fill="none"
              stroke={zone.color}
              strokeOpacity={0.38}
              strokeWidth={3}
              strokeLinecap="butt"
            />
          );
        })}

        {/* Tick marks */}
        {TICKS.map((tick) => {
          const angle = START_DEG + (tick / MAX_SCALE) * SWEEP_DEG;
          const inner = polar(angle, R - 9);
          const outer = polar(angle, R - 4);
          const labelPos = polar(angle, R + 27);
          return (
            <g key={tick}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="#3b463e"
                strokeWidth={1.2}
              />
              <text
                x={labelPos.x}
                y={labelPos.y + 3}
                textAnchor="middle"
                className="fill-[#647269] text-[8px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Track */}
        <path d={TRACK_PATH} fill="none" stroke="#1d2420" strokeWidth={11} strokeLinecap="round" />

        {/* Animated value arc */}
        <motion.path
          d={TRACK_PATH}
          fill="none"
          stroke={meta.color}
          strokeWidth={11}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: fraction }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 8px ${meta.color}44)` }}
        />

        {/* Animated end marker */}
        <motion.circle
          r={4.5}
          fill={meta.color}
          stroke="#0a0c0b"
          strokeWidth={2}
          initial={{ cx: polar(START_DEG, R).x, cy: polar(START_DEG, R).y }}
          animate={{ cx: tip.x, cy: tip.y }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Center readout */}
        <text
          x={CX}
          y={CY + 8}
          textAnchor="middle"
          className="fill-foreground font-mono font-semibold tabular-nums"
          style={{ fontSize: compact ? "42px" : "48px", letterSpacing: "-0.04em" }}
        >
          {Math.round(aqi)}
        </text>
        <text
          x={CX}
          y={CY + 27}
          textAnchor="middle"
          className="fill-[#8d9a91] text-[8.5px] font-semibold uppercase"
          style={{ letterSpacing: "0.18em" }}
        >
          Demo Index
        </text>
      </svg>

      <div
        className={`-mt-2 inline-flex items-center gap-2 rounded-md border px-3 py-1.5 ${meta.bgClass} ${meta.borderClass}`}
      >
        <span className="size-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
        <span className={`text-xs font-semibold tracking-wide ${meta.textClass}`}>{meta.label}</span>
      </div>
      {!compact && (
        <p className="mt-2.5 max-w-[260px] text-center text-[10px] leading-relaxed text-subtle">
          Illustrative index computed from simulated dust concentration. Not a certified official AQI.
        </p>
      )}
    </div>
  );
}
