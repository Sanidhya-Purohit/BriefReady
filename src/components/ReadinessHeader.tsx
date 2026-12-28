"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { AnalysisResult, ReadinessMetrics } from "@/lib/core/schema";

interface ReadinessHeaderProps {
  analysis: AnalysisResult;
  readiness: ReadinessMetrics;
  onOpenMatrix: () => void;
}

export function ReadinessHeader({
  analysis,
  readiness,
  onOpenMatrix,
}: ReadinessHeaderProps) {
  const gateStyles =
    readiness.gate === "safe_to_quote"
      ? {
          badge: "border-confirmed-border bg-confirmed-bg text-confirmed-fg",
          bar: "bg-confirmed-fg",
          icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
        }
      : readiness.gate === "almost_ready"
        ? {
            badge: "border-unclear-border bg-unclear-bg text-amber-800",
            bar: "bg-unclear-fg",
            icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
          }
        : {
            badge: "border-missing-border bg-missing-bg text-missing-fg",
            bar: "bg-missing-fg",
            icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
          };

  const { verifiedQuotes, totalQuotedItems, unverifiedQuotes, lexiconTermsCaught } =
    analysis.verificationSummary;

  return (
    <section
      className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4"
      aria-label="Scope Readiness Summary"
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink">
              {analysis.detectedDomainLabel}
            </span>

            <button
              type="button"
              onClick={onOpenMatrix}
              className="inline-flex items-center gap-1.5 rounded-md border border-cobalt/25 bg-cobalt-soft px-2 py-0.5 font-mono text-[11px] font-medium text-cobalt transition hover:bg-blue-100"
              title="Inspect active vs. pruned dimensions from the adaptive library"
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>
                {analysis.activeDimensions.length} active ·{" "}
                {analysis.prunedDimensions.length} pruned
              </span>
            </button>
          </div>
          <h1 className="truncate text-base font-semibold tracking-tight text-ink sm:text-lg">
            {analysis.projectTitle}
          </h1>
        </div>

        {/* Big Readiness Score */}
        <div className="flex items-baseline gap-1 font-mono">
          <span className="text-3xl font-bold tracking-tight text-ink">
            {readiness.score}
          </span>
          <span className="text-sm font-semibold text-ink-subtle">%</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={readiness.score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Scope Readiness Score"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${gateStyles.bar}`}
            style={{ width: `${Math.max(readiness.score, readiness.score === 0 ? 2 : 0)}%` }}
          />
        </div>

        {/* Gate Badge + Formula Explanation */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${gateStyles.badge}`}
          >
            {gateStyles.icon}
            <span>{readiness.gateLabel}</span>
          </span>
          <span className="font-mono text-[11px] text-ink-subtle">
            Formula: {readiness.confirmedCount} / {readiness.totalDimensions} verified
          </span>
        </div>
      </div>

      {/* Tri-state Counts + Verifiable Grounding Counter */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-confirmed-fg font-medium">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono font-semibold">{readiness.confirmedCount}</span>
          <span>Confirmed</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-unclear-fg font-medium">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono font-semibold">{readiness.unclearCount}</span>
          <span>Unclear</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-missing-fg font-medium">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono font-semibold">{readiness.missingCount}</span>
          <span>Missing</span>
        </span>

        <span className="hidden sm:inline text-line-strong">|</span>

        {/* Hallucination Catch / Quote Verifier Counter */}
        <span
          className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium ${
            unverifiedQuotes > 0 ? "text-amber-800" : "text-ink-muted"
          }`}
          title="Deterministic substring verifier checks every AI quote verbatim against the source text."
        >
          {unverifiedQuotes > 0 ? (
            <ShieldAlert className="h-3.5 w-3.5 text-unclear-fg" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
          )}
          <span>
            {totalQuotedItems === 0
              ? "0 quotes checked"
              : `${verifiedQuotes}/${totalQuotedItems} quotes verified verbatim`}
            {unverifiedQuotes > 0 ? ` (${unverifiedQuotes} caught)` : ""}
          </span>
        </span>

        {lexiconTermsCaught.length > 0 && (
          <span className="inline-flex items-center rounded border border-unclear-border bg-unclear-bg px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800">
            {lexiconTermsCaught.length} vague{" "}
            {lexiconTermsCaught.length === 1 ? "term" : "terms"} flagged
          </span>
        )}
      </div>
    </section>
  );
}
