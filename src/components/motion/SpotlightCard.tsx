"use client";

import { useRef, useState } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  onClick?: () => void;
  as?: "div" | "button" | "article";
  title?: string;
}

/**
 * Tactile card with a subtle cursor-reactive warm highlight sheen.
 * Restrained editorial polish — never flashy neon.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(3, 83, 136, 0.075)",
  onClick,
  as = "div",
  title,
}: SpotlightCardProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const inner = (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
    </>
  );

  const sharedClass = `relative overflow-hidden ${className}`;

  if (as === "button") {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type="button"
        title={title}
        onClick={onClick}
        onMouseMove={handleMove}
        onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
        className={sharedClass}
      >
        {inner}
      </button>
    );
  }

  if (as === "article") {
    return (
      <article
        ref={ref as React.RefObject<HTMLElement>}
        title={title}
        onMouseMove={handleMove}
        onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
        className={sharedClass}
      >
        {inner}
      </article>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      title={title}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={sharedClass}
    >
      {inner}
    </div>
  );
}
