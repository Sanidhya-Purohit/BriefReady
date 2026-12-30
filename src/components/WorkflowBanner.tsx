"use client";

import { motion } from "framer-motion";
import { FileCheck2, FileSearch, Inbox, Send } from "lucide-react";
import { STUDIO_EASE } from "./motion/presets";

const STAGES = [
  { icon: Inbox, label: "Paste", desc: "Email, chat, or PDF", color: "text-brand bg-brand-soft border-brand-border" },
  { icon: FileSearch, label: "Review", desc: "Spot gaps & vague words", color: "text-unclear-fg bg-unclear-bg border-unclear-border" },
  { icon: Send, label: "Reply", desc: "Send follow-up note", color: "text-missing-fg bg-missing-bg border-missing-border" },
  { icon: FileCheck2, label: "Quote PDF", desc: "Export signed brief", color: "text-confirmed-fg bg-confirmed-bg border-confirmed-border" },
] as const;

/**
 * Animated workflow journey strip with a traveling cerulean pulse dot.
 */
export function WorkflowBanner() {
  return (
    <div className="paper-card relative overflow-hidden rounded-2xl px-4 py-4 sm:px-5">
      <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Horizontal connector track behind icons on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[19px] hidden h-[2px] rounded-full bg-line sm:block overflow-hidden"
        >
          <span className="signal-dot absolute -top-[2px] h-[6px] w-6 rounded-full bg-gradient-to-r from-transparent via-brand to-transparent" />
        </div>

        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <motion.div
              key={stage.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.06, ease: STUDIO_EASE }}
              whileHover={{ y: -2 }}
              className="relative z-10 flex flex-col items-center text-center gap-1.5"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs ${stage.color}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold text-ink">{stage.label}</span>
              <span className="text-[11px] leading-tight text-ink-subtle">
                {stage.desc}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
