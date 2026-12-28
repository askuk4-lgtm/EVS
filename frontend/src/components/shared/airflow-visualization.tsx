"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const INLET_PARTICLES = [
  { y: 58, size: 3.2, delay: 0, duration: 2.6 },
  { y: 84, size: 2.4, delay: 0.5, duration: 2.9 },
  { y: 112, size: 4, delay: 1.1, duration: 2.4 },
  { y: 138, size: 2.8, delay: 0.3, duration: 3.1 },
  { y: 164, size: 3.4, delay: 1.6, duration: 2.7 },
  { y: 72, size: 2.2, delay: 2.1, duration: 3.0 },
  { y: 150, size: 2.6, delay: 1.9, duration: 2.5 },
  { y: 100, size: 3, delay: 2.4, duration: 2.8 },
];

const OUTLET_PARTICLES = [
  { y: 96, size: 1.8, delay: 0.4, duration: 3.2 },
  { y: 132, size: 1.5, delay: 1.9, duration: 3.6 },
];

const TRAPPED_PARTICLES = [
  { y: 68, x: 342 },
  { y: 94, x: 348 },
  { y: 120, x: 340 },
  { y: 146, x: 346 },
  { y: 168, x: 342 },
  { y: 82, x: 356 },
  { y: 134, x: 354 },
];

function FanBlades({ active, cx, cy }: { active: boolean; cx: number; cy: number }) {
  return (
    <motion.g
      animate={active ? { rotate: 360 } : { rotate: 0 }}
      transition={active ? { duration: 1.1, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
      style={{ transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box" }}
    >
      {[0, 90, 180, 270].map((angle) => (
        <path
          key={angle}
          d={`M ${cx} ${cy} Q ${cx + 16} ${cy - 12} ${cx + 30} ${cy - 4} Q ${cx + 18} ${cy + 8} ${cx} ${cy} Z`}
          fill={active ? "#B7F33B" : "#4b574e"}
          fillOpacity={active ? 0.85 : 0.55}
          transform={`rotate(${angle} ${cx} ${cy})`}
        />
      ))}
    </motion.g>
  );
}

export function AirflowVisualization({
  active,
  efficiencyPct = 84,
  aqi = 0,
  className,
}: {
  active: boolean;
  efficiencyPct?: number;
  aqi?: number;
  className?: string;
}) {
  const dirtyColor = aqi > 150 ? "#F25570" : aqi > 100 ? "#F5913E" : "#E8D44D";

  return (
    <div className={cn("panel-inset overflow-hidden", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className={cn("size-1.5 rounded-full", active ? "bg-lime animate-pulse-lime" : "bg-subtle")} />
          <span className="eyebrow">Airflow Path</span>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="text-muted">
            State: <span className={active ? "font-semibold text-lime" : "text-subtle"}>{active ? "Filtering" : "Idle"}</span>
          </span>
          <span className="text-muted">
            Est. removal: <span className="mono-value text-cyan">{active ? `${efficiencyPct}%` : "0%"}</span>
          </span>
        </div>
      </div>

      <svg viewBox="0 0 760 220" className="w-full" role="img" aria-label={active ? "Animated airflow showing polluted air entering the filter and cleaner air leaving" : "Airflow idle with filter switched off"}>
        <defs>
          <linearGradient id="duct-in" x1="0" x2="1">
            <stop offset="0%" stopColor={dirtyColor} stopOpacity="0.10" />
            <stop offset="100%" stopColor={dirtyColor} stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="duct-out" x1="0" x2="1">
            <stop offset="0%" stopColor="#42CBE0" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#B7F33B" stopOpacity="0.12" />
          </linearGradient>
          <pattern id="filter-pleats" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="#B7F33B" strokeOpacity="0.28" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Ducts */}
        <rect x="16" y="40" width="300" height="140" rx="6" fill="url(#duct-in)" stroke="#2a332d" />
        <rect x="444" y="40" width="300" height="140" rx="6" fill="url(#duct-out)" stroke="#2a332d" />
        <rect x="316" y="30" width="128" height="160" rx="8" fill="#151a17" stroke={active ? "#B7F33B" : "#333e37"} strokeOpacity={active ? 0.55 : 1} strokeWidth="1.4" />

        {/* Pleated filter media */}
        <rect x="334" y="46" width="26" height="128" rx="2" fill="url(#filter-pleats)" stroke="#3b5741" />
        {active &&
          TRAPPED_PARTICLES.slice(0, 5).map((particle, i) => (
            <motion.circle
              key={i}
              cx={particle.x - 2}
              cy={particle.y}
              r={1.8}
              fill={dirtyColor}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0.9, 0.65], scale: [0.4, 1.1, 1] }}
              transition={{ duration: 0.8, delay: i * 0.15 }}
            />
          ))}

        {/* Fan */}
        <circle cx="406" cy="110" r="34" fill="#0d100e" stroke={active ? "#B7F33B" : "#3b463e"} strokeOpacity="0.6" />
        <FanBlades active={active} cx={406} cy={110} />
        <circle cx="406" cy="110" r="5" fill={active ? "#0a0c0b" : "#2b342e"} stroke={active ? "#B7F33B" : "#4b574e"} />

        {/* Inlet particles */}
        {INLET_PARTICLES.map((particle, i) =>
          active ? (
            <motion.circle
              key={`in-${i}`}
              cx={24}
              cy={particle.y}
              r={particle.size}
              fill={dirtyColor}
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: [0, 290], opacity: [0, 0.9, 0.9, 0] }}
              transition={{ duration: particle.duration, delay: particle.delay, repeat: Infinity, ease: "linear" }}
            />
          ) : (
            <circle key={`in-${i}`} cx={40 + i * 30} cy={particle.y} r={particle.size} fill={dirtyColor} fillOpacity={0.22} />
          ),
        )}

        {/* Outlet particles */}
        {OUTLET_PARTICLES.map((particle, i) =>
          active ? (
            <motion.circle
              key={`out-${i}`}
              cx={452}
              cy={particle.y}
              r={particle.size}
              fill="#42CBE0"
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: [0, 270], opacity: [0, 0.85, 0.85, 0] }}
              transition={{ duration: particle.duration, delay: particle.delay, repeat: Infinity, ease: "linear" }}
            />
          ) : (
            <circle key={`out-${i}`} cx={480 + i * 90} cy={particle.y} r={particle.size} fill="#42CBE0" fillOpacity={0.16} />
          ),
        )}

        {/* Flow arrows */}
        {active ? (
          <>
            <motion.path
              d="M 120 110 H 295"
              stroke={dirtyColor}
              strokeOpacity="0.35"
              strokeWidth="1.2"
              strokeDasharray="5 7"
              animate={{ strokeDashoffset: [0, -24] }}
              transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
            />
            <motion.path
              d="M 462 110 H 700"
              stroke="#B7F33B"
              strokeOpacity="0.4"
              strokeWidth="1.2"
              strokeDasharray="5 7"
              animate={{ strokeDashoffset: [0, -24] }}
              transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
            />
          </>
        ) : null}

        {/* Labels */}
        <text x="28" y="27" className="fill-[#8d9a91] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.14em" }}>
          Ambient Inlet · Particulate Load
        </text>
        <text x="380" y="209" textAnchor="middle" className="fill-[#8d9a91] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.14em" }}>
          HEPA Media + Fan
        </text>
        <text x="732" y="27" textAnchor="end" className="fill-[#B7F33B] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.14em" }}>
          Cleaner Outlet
        </text>
      </svg>
    </div>
  );
}

/** Detailed particle-removal chamber used in the Adaptive Filtration centre. */
export function ParticleRemovalChamber({
  active,
  improvementPct,
}: {
  active: boolean;
  improvementPct: number;
}) {
  return (
    <div className="panel-inset overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="eyebrow">Particle Removal Visualisation</span>
        <span className="mono-value text-[11px] text-lime">
          {active ? `${improvementPct.toFixed(0)}% estimated reduction` : "Bypass Mode"}
        </span>
      </div>
      <svg viewBox="0 0 720 250" className="w-full" role="img" aria-label="Particles being captured by filter media">
        <rect x="18" y="28" width="230" height="190" rx="6" fill="#F25570" fillOpacity="0.05" stroke="#2a332d" />
        <rect x="260" y="18" width="120" height="210" rx="6" fill="#151a17" stroke={active ? "#B7F33B" : "#333e37"} strokeOpacity={active ? 0.55 : 1} />
        <rect x="280" y="32" width="30" height="182" rx="2" fill="url(#filter-pleats)" stroke="#3b5741" />
        <rect x="392" y="28" width="310" height="190" rx="6" fill="#42CBE0" fillOpacity="0.04" stroke="#2a332d" />

        <FanBlades active={active} cx={352} cy={123} />

        {Array.from({ length: 14 }, (_, i) => {
          const y = 44 + ((i * 37) % 158);
          const size = 2.1 + (i % 3) * 0.8;
          const delay = (i % 7) * 0.32;
          const duration = 2.1 + (i % 4) * 0.35;
          return active ? (
            <motion.circle
              key={`p-${i}`}
              cx={24}
              cy={y}
              r={size}
              fill="#F5913E"
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: [0, 250], opacity: [0, 0.9, 0.9, 0] }}
              transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
            />
          ) : (
            <circle key={`p-${i}`} cx={32 + i * 14} cy={y} r={size} fill="#F5913E" fillOpacity={0.22} />
          );
        })}

        {active &&
          TRAPPED_PARTICLES.map((particle, i) => (
            <motion.circle
              key={`trap-${i}`}
              cx={294 + (i % 2) * 8}
              cy={particle.y + 16}
              r={2.2}
              fill="#F5913E"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 2.4, delay: i * 0.2, repeat: Infinity }}
            />
          ))}

        {active &&
          [0, 1, 2].map((i) => (
            <motion.circle
              key={`clean-${i}`}
              cx={410}
              cy={84 + i * 45}
              r={1.7}
              fill="#42CBE0"
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: [0, 270], opacity: [0, 0.85, 0.85, 0] }}
              transition={{ duration: 3.1 + i * 0.4, delay: i * 0.9, repeat: Infinity, ease: "linear" }}
            />
          ))}

        <text x="28" y="20" className="fill-[#F5913E] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.14em" }}>
          Unfiltered Air · Higher Particulate Load
        </text>
        <text x="320" y="241" textAnchor="middle" className="fill-[#8d9a91] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.12em" }}>
          Filter Media
        </text>
        <text x="692" y="20" textAnchor="end" className="fill-[#42CBE0] text-[9px] font-semibold uppercase" style={{ letterSpacing: "0.14em" }}>
          Post-Filtration Air
        </text>
      </svg>
    </div>
  );
}
