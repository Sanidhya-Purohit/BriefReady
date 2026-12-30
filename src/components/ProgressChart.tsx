"use client";

import type { SessionSnapshot } from "@/lib/core/schema";

interface ProgressChartProps {
  history: SessionSnapshot[];
}

/**
 * Clean inline SVG progression chart showing scope readiness climbing
 * across revisions (e.g., v1 10% -> v2 90%).
 */
export function ProgressChart({ history }: ProgressChartProps) {
  if (history.length < 2) return null;

  const width = 460;
  const height = 88;
  const padX = 28;
  const padTop = 18;
  const padBottom = 22;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const points = history.map((snap, idx) => {
    const x =
      history.length === 1
        ? width / 2
        : padX + (idx / (history.length - 1)) * chartW;
    const y = padTop + (1 - snap.score / 100) * chartH;
    return { x, y, snap };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const first = points[0];
  const last = points[points.length - 1];
  const areaPath =
    first && last
      ? `${linePath} L ${last.x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : "";

  const delta = last && first ? last.snap.score - first.snap.score : 0;

  return (
    <div className="rounded-xl border border-line bg-surface-warm px-3.5 py-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-ink">Progress across replies</span>
        <span className="font-mono font-semibold text-confirmed-fg">
          {delta >= 0 ? `+${delta}%` : `${delta}%`} clarity
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[74px] w-full overflow-visible"
        role="img"
        aria-label={`Readiness progressed from ${first?.snap.score ?? 0}% to ${last?.snap.score ?? 0}% across ${history.length} versions`}
      >
        <defs>
          <linearGradient id="briefreadyArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#067647" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#067647" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Reference dashed lines */}
        {[0, 50, 100].map((pct) => {
          const y = padTop + (1 - pct / 100) * chartH;
          return (
            <line
              key={pct}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 4"
              strokeWidth={1}
            />
          );
        })}

        {/* Area */}
        {areaPath && <path d={areaPath} fill="url(#briefreadyArea)" />}

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke="#067647"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-dash-draw"
        />

        {/* Nodes + labels */}
        {points.map((p, idx) => (
          <g key={p.snap.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r={idx === points.length - 1 ? 5 : 4}
              fill={idx === points.length - 1 ? "#067647" : "#FFFFFF"}
              stroke="#067647"
              strokeWidth={2.2}
            />
            <text
              x={p.x}
              y={p.y - 9}
              textAnchor="middle"
              className="fill-ink font-mono text-[10px] font-semibold"
            >
              {p.snap.score}%
            </text>
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-ink-subtle font-mono text-[9.5px]"
            >
              {p.snap.versionLabel}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
