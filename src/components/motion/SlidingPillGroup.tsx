"use client";

import { motion } from "framer-motion";
import { SPRING_SNAPPY } from "./presets";

export interface PillOption<T extends string> {
  key: T;
  label: string;
  badge?: string | number;
  icon?: React.ComponentType<{ className?: string }>;
}

interface SlidingPillGroupProps<T extends string> {
  options: readonly PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  variant?: "dark" | "light";
  fullWidth?: boolean;
  size?: "sm" | "md";
  ariaLabel?: string;
}

/**
 * Shared-element sliding pill switcher powered by Framer Motion `layoutId`.
 */
export function SlidingPillGroup<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  variant = "dark",
  fullWidth = false,
  size = "md",
  ariaLabel,
}: SlidingPillGroupProps<T>) {
  const pad = size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs";
  const pillColor =
    variant === "dark"
      ? "bg-ink shadow-[0_2px_8px_-2px_rgba(23,22,20,0.35)]"
      : "bg-surface border border-line shadow-[0_1px_4px_rgba(23,22,20,0.08)]";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-warm p-1 ${
        fullWidth ? "w-full" : ""
      }`}
    >
      {options.map((opt) => {
        const active = opt.key === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.key)}
            className={`relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors active:scale-[0.98] ${pad} ${
              fullWidth ? "flex-1" : ""
            } ${
              active
                ? variant === "dark"
                  ? "text-surface"
                  : "text-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className={`absolute inset-0 rounded-full ${pillColor}`}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span className="truncate">{opt.label}</span>
              {opt.badge !== undefined && (
                <span
                  className={`hidden sm:inline rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? variant === "dark"
                        ? "bg-white/15 text-white"
                        : "bg-surface-warm text-ink-muted"
                      : "bg-surface/80 text-ink-subtle"
                  }`}
                >
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
