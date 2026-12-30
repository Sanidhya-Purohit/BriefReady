"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  ShieldCheck,
  ShieldAlert,
  MinusCircle,
} from "lucide-react";
import type {
  AnalysisResult,
  AuditItem,
  ReadinessMetrics,
  SessionSnapshot,
} from "@/lib/core/schema";
import { ScopeGauge } from "./ScopeGauge";
import { CoverageBar } from "./CoverageBar";
import { DimensionMosaic } from "./DimensionMosaic";
import { ProgressChart } from "./ProgressChart";
import { STUDIO_EASE } from "./motion/presets";

interface ReadinessHeaderProps {
  analysis: AnalysisResult;
  readiness: ReadinessMetrics;
  history: SessionSnapshot[];
  onOpenMatrix: () => void;
  onJumpToItem: (item: AuditItem) => void;
}

export function ReadinessHeader({
  analysis,
  readiness,
  history,
  onOpenMatrix,
  onJumpToItem,
}: ReadinessHeaderProps) {
  const gateStyles =
    readiness.gate === "safe_to_quote"
      ? {
          badge: "border-confirmed-border bg-confirmed-bg text-confirmed-fg",
          icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
        }
      : readiness.gate === "almost_ready"
        ? {
            badge: "border-unclear-border bg-unclear-bg text-unclear-fg",
            icon: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
          }
        : {
            badge: "border-missing-border bg-missing-bg text-missing-fg",
            icon: <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
          };

  const { verifiedQuotes, totalQuotedItems, unverifiedQuotes, lexiconTermsCaught } =
    analysis.verificationSummary;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: STUDIO_EASE }}
      className="paper-card rounded-2xl p-5 sm:p-6 space-y-5"
      aria-label="Scope Readiness Overview"
    >
      {/* Top Hero Row: Radial Gauge + Title & Gate */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex justify-center sm:justify-start">
          <ScopeGauge
            score={readiness.score}
            confirmed={readiness.confirmedCount}
            unclear={readiness.unclearCount}
            missing={readiness.missingCount}
            total={readiness.totalDimensions}
            size={132}
            celebrate={readiness.gate === "safe_to_quote"}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-line bg-surface-warm px-2.5 py-0.5 text-[11px] font-semibold text-ink">
              {analysis.detectedDomainLabel}
            </span>
            <button
              type="button"
              onClick={onOpenMatrix}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand transition hover:bg-[#fae2db]"
              title="See which checklist areas apply to this project"
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>
                {analysis.activeDimensions.length} checks active ·{" "}
                {analysis.prunedDimensions.length} skipped
              </span>
            </button>
          </div>

          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[26px] leading-tight">
            {analysis.projectTitle}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${gateStyles.badge}`}
            >
              {gateStyles.icon}
              <span>{readiness.gateLabel}</span>
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            {readiness.gateDetail}
          </p>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-confirmed-fg">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono">{readiness.confirmedCount}</span>
          <span>Confirmed</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-unclear-fg">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono">{readiness.unclearCount}</span>
          <span>Unclear</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-missing-fg">
          <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono">{readiness.missingCount}</span>
          <span>Missing</span>
        </span>

        <span className="hidden h-3.5 w-px bg-line-strong sm:inline-block" aria-hidden="true" />

        <span
          className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium ${
            unverifiedQuotes > 0 ? "text-unclear-fg" : "text-ink-muted"
          }`}
          title="Every quote is checked word-for-word against the client message"
        >
          {unverifiedQuotes > 0 ? (
            <ShieldAlert className="h-3.5 w-3.5 text-unclear-fg" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
          )}
          <span>
            {totalQuotedItems === 0
              ? "No quotes cited yet"
              : `${verifiedQuotes} of ${totalQuotedItems} quotes verified verbatim`}
            {unverifiedQuotes > 0 ? ` (${unverifiedQuotes} flagged)` : ""}
          </span>
        </span>

        {lexiconTermsCaught.length > 0 && (
          <span className="inline-flex items-center rounded-full border border-unclear-border bg-unclear-bg px-2 py-0.5 text-[11px] font-semibold text-unclear-fg">
            {lexiconTermsCaught.length} vague{" "}
            {lexiconTermsCaught.length === 1 ? "word" : "words"} flagged
          </span>
        )}
      </div>

      {/* Animated Stacked Proportion Bar */}
      <CoverageBar
        confirmed={readiness.confirmedCount}
        unclear={readiness.unclearCount}
        missing={readiness.missingCount}
        total={readiness.totalDimensions}
      />

      {/* Interactive Scope Mosaic Grid */}
      <DimensionMosaic items={analysis.auditItems} onSelectItem={onJumpToItem} />

      {/* Round-Trip Progress Chart (renders automatically once >= 2 snapshots exist) */}
      <ProgressChart history={history} />
    </motion.section>
  );
}
