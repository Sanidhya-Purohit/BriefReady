"use client";

import { useEffect } from "react";
import { CheckCircle2, Layers, MinusCircle, X } from "lucide-react";
import { DOMAINS, MASTER_DIMENSIONS } from "@/lib/core/dimensionsLibrary";
import type { AnalysisResult } from "@/lib/core/schema";

interface DimensionMatrixModalProps {
  open: boolean;
  onClose: () => void;
  analysis: AnalysisResult;
}

export function DimensionMatrixModal({
  open,
  onClose,
  analysis,
}: DimensionMatrixModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeDims = MASTER_DIMENSIONS.filter(
    (d) => d.domain === analysis.detectedDomain
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matrix-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-md bg-cobalt-soft p-1.5 text-cobalt">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="matrix-title" className="text-sm font-semibold text-ink">
                Adaptive {MASTER_DIMENSIONS.length}-Dimension Library Routing
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Detected domain:{" "}
                <strong className="font-semibold text-ink">
                  {analysis.detectedDomainLabel}
                </strong>{" "}
                — {activeDims.length} dimensions activated,{" "}
                {analysis.prunedDimensions.length} irrelevant dimensions pruned.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-ink-subtle transition hover:bg-canvas hover:text-ink"
            aria-label="Close dimension routing inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Active Dimensions */}
          <section>
            <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-confirmed-fg">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Active Dimensions ({activeDims.length})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeDims.map((dim) => (
                <div
                  key={dim.id}
                  className="rounded-lg border border-confirmed-border bg-confirmed-bg/40 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {dim.label}
                    </span>
                    {dim.isBlocker && (
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-missing-fg border border-missing-border">
                        Blocker
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                    {dim.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Pruned Dimensions */}
          <section>
            <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Pruned Dimensions ({analysis.prunedDimensions.length})
            </h3>
            <div className="divide-y divide-line rounded-lg border border-line bg-canvas">
              {analysis.prunedDimensions.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-ink-muted">{p.label}</span>
                    <span className="ml-2 rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                      {DOMAINS[p.domain].shortLabel}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-subtle hidden sm:inline">
                    Not needed for {DOMAINS[analysis.detectedDomain].shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
