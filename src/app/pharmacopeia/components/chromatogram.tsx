"use client";

import { useMemo } from "react";

export interface ChromPeak {
  name: string;
  retentionTime: number;
  capacityFactor: number;
  peakWidth: number;
}

/** A small, readable colour palette cycled per peak. */
const PALETTE = [
  "#7c3aed", // violet
  "#14b8a6", // teal
  "#2563eb", // blue
  "#db2777", // pink
  "#ea580c", // orange
  "#65a30d", // lime
];

const FWHM_TO_SIGMA = 1 / 2.3548;

/**
 * A simulated HPLC chromatogram drawn as area-normalised Gaussian peaks on a
 * shared time axis. Narrower peaks render taller (constant area), mirroring how
 * a real detector trace behaves.
 */
export default function Chromatogram({
  peaks,
  t0,
  runTime,
}: {
  peaks: ChromPeak[];
  t0: number;
  runTime: number;
}) {
  const W = 1000;
  const H = 300;
  const padL = 24;
  const padR = 24;
  const padT = 64;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baselineY = H - padB;

  const sorted = useMemo(
    () => [...peaks].sort((a, b) => a.retentionTime - b.retentionTime),
    [peaks],
  );

  const maxTime = useMemo(() => {
    const lastEdge = sorted.reduce(
      (m, p) => Math.max(m, p.retentionTime + 4 * (p.peakWidth || 0.2)),
      0,
    );
    return Math.max(runTime || 0, lastEdge, 1);
  }, [sorted, runTime]);

  const xToPx = (t: number) => padL + (t / maxTime) * plotW;

  const minWidth = useMemo(
    () => Math.min(...sorted.map((p) => p.peakWidth || 0.2)),
    [sorted],
  );

  const apexFor = (p: ChromPeak) => {
    const rel = minWidth / (p.peakWidth || minWidth);
    return Math.max(0.3, Math.min(1, rel)) * plotH;
  };

  const areaPath = (p: ChromPeak) => {
    const sigma = (p.peakWidth || 0.2) * FWHM_TO_SIGMA;
    const apex = apexFor(p);
    const span = 4 * sigma;
    const samples = 48;
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = p.retentionTime - span + (2 * span * i) / samples;
      const y = apex * Math.exp(-0.5 * Math.pow((t - p.retentionTime) / sigma, 2));
      pts.push(`${xToPx(t).toFixed(1)},${(baselineY - y).toFixed(1)}`);
    }
    const start = xToPx(p.retentionTime - span).toFixed(1);
    const end = xToPx(p.retentionTime + span).toFixed(1);
    return `M ${start},${baselineY} L ${pts.join(" L ")} L ${end},${baselineY} Z`;
  };

  // Stagger labels across two rows so adjacent peaks don't overlap.
  const labelRow = (i: number) => (i % 2 === 0 ? padT - 50 : padT - 24);

  return (
    <div className="w-full overflow-hidden rounded-lg border bg-card">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* baseline */}
        <line
          x1={padL}
          y1={baselineY}
          x2={W - padR}
          y2={baselineY}
          className="stroke-border"
          strokeWidth={1}
        />
        {/* dead-time marker */}
        {t0 > 0 && (
          <line
            x1={xToPx(t0)}
            y1={padT - 8}
            x2={xToPx(t0)}
            y2={baselineY}
            className="stroke-muted-foreground/40"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {sorted.map((p, i) => {
          const color = PALETTE[i % PALETTE.length];
          const apexX = xToPx(p.retentionTime);
          const apexY = baselineY - apexFor(p);
          const ly = labelRow(i);
          const label = `${p.name}`;
          const sub = `${p.retentionTime.toFixed(2)} min`;
          const boxW = Math.max(label.length, sub.length) * 6.2 + 16;
          const boxX = Math.min(
            Math.max(apexX - boxW / 2, padL),
            W - padR - boxW,
          );
          return (
            <g key={`${p.name}-${i}`}>
              <path d={areaPath(p)} fill={color} fillOpacity={0.32} />
              <path
                d={areaPath(p)}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeOpacity={0.9}
              />
              {/* apex drop line */}
              <line
                x1={apexX}
                y1={apexY}
                x2={apexX}
                y2={baselineY}
                stroke={color}
                strokeOpacity={0.4}
                strokeWidth={1}
                strokeDasharray="2 3"
              />
              {/* label chip */}
              <g>
                <rect
                  x={boxX}
                  y={ly - 14}
                  width={boxW}
                  height={30}
                  rx={6}
                  className="fill-card stroke-border"
                  strokeWidth={1}
                />
                <text
                  x={boxX + boxW / 2}
                  y={ly - 1}
                  textAnchor="middle"
                  className="fill-foreground"
                  style={{ fontSize: 11, fontWeight: 600 }}
                >
                  {label.length > 26 ? `${label.slice(0, 25)}…` : label}
                </text>
                <text
                  x={boxX + boxW / 2}
                  y={ly + 12}
                  textAnchor="middle"
                  className="fill-muted-foreground"
                  style={{ fontSize: 10 }}
                >
                  {sub}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      <div className="text-muted-foreground flex items-center justify-between border-t px-4 py-2 font-mono text-xs">
        <span>0.0 min (Inject)</span>
        <span>Max Scale: {maxTime.toFixed(1)} min</span>
      </div>
    </div>
  );
}
