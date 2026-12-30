"use client";

import { motion } from "framer-motion";
import { Check, HelpCircle, Minus } from "lucide-react";
import { getEffectiveStatus } from "@/lib/core/readiness";
import type { AuditItem } from "@/lib/core/schema";

interface DimensionMosaicProps {
  items: AuditItem[];
  onSelectItem: (item: AuditItem) => void;
}

/**
 * Tactile visual coverage map of every active scope item.
 * Lets freelancers spot open blockers at a glance and click straight to them.
 */
export function DimensionMosaic({ items, onSelectItem }: DimensionMosaicProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-medium text-ink-subtle">
        <span>Scope Checklist Map</span>
        <span>Click any tile to jump</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {items.map((item) => {
          const effectiveStatus = getEffectiveStatus(item);

          const classes =
            effectiveStatus === "Confirmed"
              ? "border-confirmed-border bg-confirmed-bg text-confirmed-fg hover:bg-[#d8efe5]"
              : effectiveStatus === "Unclear"
                ? "border-unclear-border bg-unclear-bg text-unclear-fg hover:bg-[#fcecc7]"
                : "border-missing-border bg-missing-bg/70 text-missing-fg hover:bg-[#f9dce4]";

          const shortLabel = item.dimension
            .replace("Project ", "")
            .replace(" / Reference", "")
            .replace(" & Integrations", "")
            .replace(" & Brand Assets Owner", "")
            .replace(" & Revisions", "")
            .replace(" / Admin Editing", "")
            .replace(" / Audience", "")
            .replace(" & Domain", "");

          return (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ y: -2, scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectItem(item)}
              className={`group flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${classes}`}
              title={`${item.dimension}: ${effectiveStatus} — ${item.summary}`}
            >
              <span className="shrink-0">
                {effectiveStatus === "Confirmed" ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                ) : effectiveStatus === "Unclear" ? (
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Minus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                )}
              </span>
              <span className="truncate text-[11px] font-semibold leading-tight text-ink">
                {shortLabel}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
