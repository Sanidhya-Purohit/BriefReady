"use client";

import { motion } from "framer-motion";
import { STUDIO_EASE } from "./motion/presets";

interface CoverageBarProps {
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
}

/**
 * Animated proportional coverage bar giving instant visual scan of scope health.
 */
export function CoverageBar({ confirmed, unclear, missing, total }: CoverageBarProps) {
  const safe = Math.max(1, total);
  const cPct = (confirmed / safe) * 100;
  const uPct = (unclear / safe) * 100;
  const mPct = (missing / safe) * 100;

  return (
    <div className="space-y-1.5" aria-label="Scope coverage breakdown">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#edf1f7] p-[2px] gap-[2px]">
        {confirmed > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${cPct}%` }}
            transition={{ duration: 0.55, ease: STUDIO_EASE }}
            className="h-full rounded-full bg-confirmed-fg"
            title={`${confirmed} confirmed`}
          />
        )}
        {unclear > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${uPct}%` }}
            transition={{ duration: 0.55, delay: 0.08, ease: STUDIO_EASE }}
            className="h-full rounded-full bg-[#e59a1a]"
            title={`${unclear} unclear`}
          />
        )}
        {missing > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${mPct}%` }}
            transition={{ duration: 0.55, delay: 0.14, ease: STUDIO_EASE }}
            className="h-full rounded-full bg-[#e0527c]"
            title={`${missing} missing`}
          />
        )}
      </div>
    </div>
  );
}
