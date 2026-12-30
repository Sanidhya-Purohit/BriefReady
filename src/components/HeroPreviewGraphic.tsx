"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, Mail, Sparkles } from "lucide-react";
import { ScopeGauge } from "./ScopeGauge";
import { STUDIO_EASE } from "./motion/presets";
import { SpotlightCard } from "./motion/SpotlightCard";

interface HeroPreviewGraphicProps {
  onStartDemo: () => void;
}

/**
 * Animated editorial preview desk shown before analysis so first-time visitors
 * grasp the entire BriefReady workflow visually in 2 seconds.
 */
export function HeroPreviewGraphic({ onStartDemo }: HeroPreviewGraphicProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: STUDIO_EASE }}
      className="space-y-4"
    >
      <SpotlightCard
        spotlightColor="rgba(13, 110, 82, 0.06)"
        className="paper-card rounded-2xl p-5 sm:p-6"
      >
        <div className="relative space-y-5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              Example · Studio website
            </span>
            <span className="font-mono text-[11px] font-semibold text-confirmed-fg">
              10% → 90% in one reply
            </span>
          </div>

          {/* Visual Transformation Row */}
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: STUDIO_EASE }}
              className="rounded-xl border border-line bg-surface-warm p-3.5 sm:col-span-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Client message
                </span>
                <span className="rounded-full bg-missing-bg px-2 py-0.5 text-[10px] font-semibold text-missing-fg">
                  Hold quote
                </span>
              </div>
              <p className="font-mono text-[12px] leading-relaxed text-ink">
                &ldquo;Hey, can you build a{" "}
                <span className="marker-unclear font-semibold">modern</span>{" "}
                website{" "}
                <span className="marker-unclear font-semibold">quickly</span>{" "}
                for our studio?&rdquo;
              </p>
              <div className="flex flex-wrap gap-1 pt-0.5">
                <span className="rounded border border-missing-border bg-white px-1.5 py-0.5 text-[10px] font-medium text-missing-fg">
                  No pages listed
                </span>
                <span className="rounded border border-missing-border bg-white px-1.5 py-0.5 text-[10px] font-medium text-missing-fg">
                  No budget
                </span>
                <span className="rounded border border-missing-border bg-white px-1.5 py-0.5 text-[10px] font-medium text-missing-fg">
                  No date
                </span>
              </div>
            </motion.div>

            <div className="flex justify-center sm:col-span-1">
              <motion.div
                animate={{ x: [0, 3, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-brand shadow-xs"
              >
                <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" aria-hidden="true" />
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.14, ease: STUDIO_EASE }}
              className="flex items-center gap-4 rounded-xl border border-confirmed-border bg-confirmed-bg/45 p-3.5 sm:col-span-6"
            >
              <ScopeGauge
                score={90}
                confirmed={9}
                unclear={0}
                missing={1}
                total={10}
                size={98}
                celebrate
              />
              <div className="min-w-0 space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-confirmed-fg px-2 py-0.5 text-[10px] font-semibold text-white">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  Ready to quote
                </span>
                <p className="text-xs font-semibold leading-snug text-ink">
                  5 pages, Vercel hosting, Mar 20 launch, $4.5–5.5k
                </p>
                <p className="text-[11px] text-ink-muted">
                  CMS stays open until confirmed.
                </p>
              </div>
            </motion.div>
          </div>

          {/* Natural Email Peek */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.22, ease: STUDIO_EASE }}
            className="rounded-xl border border-line bg-surface p-3.5 shadow-xs"
          >
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium text-ink-subtle">
              <Mail className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Ready-to-send client note — zero placeholders</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-ink-muted">
              &ldquo;Thanks for reaching out about the studio website. Before I send over a firm quote, which pages do you want included in the first version, and are you aiming for a particular launch date?&rdquo;
            </p>
          </motion.div>
        </div>
      </SpotlightCard>

      {/* Compact Value Strip + Primary Demo CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-warm/90 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-confirmed-fg" />
            Exact wording cited
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-unclear-fg" />
            Vague terms flagged
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-missing-fg" />
            Nothing assumed
          </span>
        </div>

        <button
          type="button"
          onClick={onStartDemo}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover hover:-translate-y-0.5 active:scale-[0.97]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Try this example
        </button>
      </div>
    </motion.div>
  );
}
