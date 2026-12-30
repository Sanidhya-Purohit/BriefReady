"use client";

interface MiniReadinessRingProps {
  score: number | null;
  statusKey: "draft" | "waiting" | "ready" | "archived";
  size?: number;
}

export function MiniReadinessRing({
  score,
  statusKey,
  size = 38,
}: MiniReadinessRingProps) {
  const stroke = 3.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score ?? 0;
  const dash = (pct / 100) * circumference;

  const color =
    statusKey === "ready"
      ? "#067647"
      : statusKey === "waiting"
        ? pct >= 70
          ? "#B54708"
          : "#C01048"
        : "#98A2B3";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={score === null ? "Draft project" : `${score}% ready`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E6ECF2"
          strokeWidth={stroke}
        />
        {score !== null && score > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            style={{ transition: "stroke-dasharray 350ms ease" }}
          />
        )}
      </svg>
      <span className="absolute font-mono text-[9.5px] font-bold text-ink">
        {score === null ? "—" : `${score}`}
      </span>
    </div>
  );
}
