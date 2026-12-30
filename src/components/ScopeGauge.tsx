"use client";

import { AnimatedNumber } from "./motion/AnimatedNumber";

interface ScopeGaugeProps {
  score: number;
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
  size?: number;
  celebrate?: boolean;
}

/**
 * Custom segmented SVG Scope Readiness Gauge with animated number ticker
 * and subtle spruce burst ring when hitting Ready to Quote (>=90%).
 */
export function ScopeGauge({
  score,
  confirmed,
  unclear,
  missing,
  total,
  size = 136,
  celebrate = false,
}: ScopeGaugeProps) {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const sweepRatio = 260 / 360;
  const trackLength = circumference * sweepRatio;
  const gap = total > 0 ? 3 : 0;

  const safeTotal = Math.max(1, total);
  const confirmedLen = Math.max(0, (confirmed / safeTotal) * trackLength - (confirmed > 0 ? gap : 0));
  const unclearLen = Math.max(0, (unclear / safeTotal) * trackLength - (unclear > 0 ? gap : 0));
  const missingLen = Math.max(0, (missing / safeTotal) * trackLength - (missing > 0 ? gap : 0));

  const confirmedOffset = 0;
  const unclearOffset = -(confirmed / safeTotal) * trackLength;
  const missingOffset = -((confirmed + unclear) / safeTotal) * trackLength;

  const center = size / 2;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Scope readiness ${score} percent: ${confirmed} confirmed, ${unclear} unclear, ${missing} missing`}
    >
      {/* Subtle Swiss-editorial completion pulse when Ready to quote */}
      {celebrate && score >= 90 && (
        <span
          aria-hidden="true"
          className="ready-burst-ring pointer-events-none absolute inset-0 rounded-full border-2 border-confirmed-fg/60"
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <g transform={`rotate(140 ${center} ${center})`}>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#E6ECF2"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${trackLength} ${circumference}`}
          />

          {missing > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#EC8BA6"
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
              strokeDasharray={`${missingLen} ${circumference}`}
              strokeDashoffset={missingOffset}
              style={{
                transition:
                  "stroke-dasharray 550ms cubic-bezier(0.22,1,0.36,1), stroke-dashoffset 550ms cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          )}

          {unclear > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#E59A1A"
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
              strokeDasharray={`${unclearLen} ${circumference}`}
              strokeDashoffset={unclearOffset}
              style={{
                transition:
                  "stroke-dasharray 550ms cubic-bezier(0.22,1,0.36,1), stroke-dashoffset 550ms cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          )}

          {confirmed > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#067647"
              strokeWidth={strokeWidth + 1.5}
              strokeLinecap="round"
              strokeDasharray={`${confirmedLen} ${circumference}`}
              strokeDashoffset={confirmedOffset}
              style={{
                transition: "stroke-dasharray 650ms cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          )}
        </g>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const angleDeg = 140 + t * 260;
          const angleRad = (angleDeg * Math.PI) / 180;
          const rOuter = radius + strokeWidth / 2 + 5;
          const rInner = radius + strokeWidth / 2 + 2;
          return (
            <line
              key={t}
              x1={center + Math.cos(angleRad) * rInner}
              y1={center + Math.sin(angleRad) * rInner}
              x2={center + Math.cos(angleRad) * rOuter}
              y2={center + Math.sin(angleRad) * rOuter}
              stroke="#CBD5E1"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Center Display Score (smoothly rolls on change) */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-1">
        <div className="flex items-baseline font-display leading-none tracking-tight text-ink">
          <AnimatedNumber value={score} className="text-[36px] font-semibold tabular-nums" />
          <span className="ml-0.5 text-sm font-medium text-ink-subtle">%</span>
        </div>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          Ready
        </span>
      </div>
    </div>
  );
}
