"use client";

import { ArrowRight, Check, Mail, Sparkles } from "lucide-react";
import { ScopeGauge } from "./ScopeGauge";

interface HeroPreviewGraphicProps {
  onStartDemo: () => void;
}

/**
 * Visual before/after preview desk shown on initial landing so judges
 * understand the entire workflow visually in 2 seconds without any walkthrough.
 */
export function HeroPreviewGraphic({ onStartDemo }: HeroPreviewGraphicProps) {
  return (
    <div className="space-y-4">
      {/* Main Layered Editorial Preview Board */}
      <div className="paper-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
        {/* Subtle top warm accent band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-soft opacity-80 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-confirmed-bg opacity-90 blur-2xl"
        />

        <div className="relative space-y-5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              Example Preview · Studio Website
            </span>
            <span className="font-mono text-[11px] font-medium text-confirmed-fg">
              10% → 90% in one reply
            </span>
          </div>

          {/* Visual Transformation Row */}
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            {/* Before Mini Card */}
            <div className="rounded-xl border border-line bg-surface-warm p-3.5 sm:col-span-5 space-y-2">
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
            </div>

            {/* Arrow Connector */}
            <div className="flex justify-center sm:col-span-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-brand shadow-xs">
                <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" aria-hidden="true" />
              </div>
            </div>

            {/* After Radial Gauge Card */}
            <div className="flex items-center gap-4 rounded-xl border border-confirmed-border bg-confirmed-bg/45 p-3.5 sm:col-span-6">
              <ScopeGauge
                score={90}
                confirmed={9}
                unclear={0}
                missing={1}
                total={10}
                size={98}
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
            </div>
          </div>

          {/* Ready-to-Send Client Email Peek */}
          <div className="rounded-xl border border-line bg-surface p-3.5 shadow-xs">
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium text-ink-subtle">
              <Mail className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Natural client note — sounds like you wrote it yourself</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-ink-muted">
              &ldquo;Thanks for reaching out about the studio site. Before I send over a fixed quote and timeline, could you confirm which pages you&apos;d like included, who is handling copy, and your target launch date?&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* 3 Compact Visual Value Pills (not generic white boxes) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-warm/90 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-confirmed-fg" />
            Every fact cites exact wording
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-unclear-fg" />
            Vague words flagged upfront
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-2 w-2 rounded-full bg-missing-fg" />
            Nothing invented or assumed
          </span>
        </div>

        <button
          type="button"
          onClick={onStartDemo}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Try this example
        </button>
      </div>
    </div>
  );
}
