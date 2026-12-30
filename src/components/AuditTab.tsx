"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  PencilLine,
  Quote,
  X,
} from "lucide-react";
import type { AuditItem, AuditStatus, QuoteSpan } from "@/lib/core/schema";
import { getEffectiveStatus, isKeyItemOpen } from "@/lib/core/readiness";
import { ProvenanceBadge, ReworkRiskBadge, StatusBadge } from "./StatusBadge";
import { SlidingPillGroup } from "./motion/SlidingPillGroup";
import { STUDIO_EASE } from "./motion/presets";

interface AuditTabProps {
  items: AuditItem[];
  focusedItemId: string | null;
  onHighlightQuote: (item: AuditItem, span: QuoteSpan) => void;
  onResolveManually: (itemId: string, confirmedSummary: string) => void;
}

type FilterKey = "All" | AuditStatus;

export function AuditTab({
  items,
  focusedItemId,
  onHighlightQuote,
  onResolveManually,
}: AuditTabProps) {
  const [filter, setFilter] = useState<FilterKey>("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState("");

  useEffect(() => {
    if (!focusedItemId) return;
    const el = document.getElementById(`card-${focusedItemId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusedItemId]);

  const counts = {
    All: items.length,
    Confirmed: items.filter((i) => getEffectiveStatus(i) === "Confirmed").length,
    Unclear: items.filter((i) => getEffectiveStatus(i) === "Unclear").length,
    Missing: items.filter((i) => getEffectiveStatus(i) === "Missing").length,
  };

  const filtered =
    filter === "All"
      ? items
      : items.filter((i) => getEffectiveStatus(i) === filter);

  const openEditor = (item: AuditItem) => {
    setEditingId(item.id);
    setDraftValue(getEffectiveStatus(item) === "Missing" ? "" : item.summary);
  };

  const submitManual = (itemId: string) => {
    const trimmed = draftValue.trim();
    if (!trimmed) return;
    onResolveManually(itemId, trimmed);
    setEditingId(null);
    setDraftValue("");
  };

  return (
    <div className="space-y-4">
      {/* Animated Shared-Element Filter Pills */}
      <SlidingPillGroup<FilterKey>
        layoutId="audit-filter-pill"
        ariaLabel="Filter scope items"
        value={filter}
        onChange={setFilter}
        options={[
          { key: "All", label: "All", badge: counts.All },
          { key: "Confirmed", label: "Confirmed", badge: counts.Confirmed },
          { key: "Unclear", label: "Unclear", badge: counts.Unclear },
          { key: "Missing", label: "Missing", badge: counts.Missing },
        ]}
      />

      {/* Checklist Cards */}
      {filtered.length === 0 ? (
        <div className="paper-card rounded-2xl border-dashed p-10 text-center text-xs text-ink-subtle">
          No items in &ldquo;{filter}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item, idx) => {
            const effectiveStatus = getEffectiveStatus(item);
            const openKeyItem = isKeyItemOpen(item);
            const isEditing = editingId === item.id;
            const isFocused = focusedItemId === item.id;
            const isNewFollowUp =
              item.provenance === "Confirmed (Follow-Up)" && item.updatedInRound;

            const leftStripe =
              effectiveStatus === "Confirmed"
                ? "before:bg-confirmed-fg"
                : effectiveStatus === "Unclear"
                  ? "before:bg-unclear-fg"
                  : "before:bg-missing-fg";

            return (
              <motion.article
                id={`card-${item.id}`}
                key={item.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.03, 0.21),
                  ease: STUDIO_EASE,
                }}
                className={`paper-card relative overflow-hidden rounded-2xl p-4 pl-5 transition before:absolute before:bottom-3 before:left-0 before:top-3 before:w-1 before:rounded-r-full ${leftStripe} ${
                  isFocused
                    ? "ring-2 ring-brand border-brand"
                    : isNewFollowUp
                      ? "border-confirmed-border"
                      : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[14.5px] font-bold tracking-tight text-ink">
                        {item.dimension}
                      </h3>
                      {openKeyItem && (
                        <span className="rounded-full bg-missing-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-missing-fg border border-missing-border">
                          Key item
                        </span>
                      )}
                      {isNewFollowUp && effectiveStatus === "Confirmed" && (
                        <span className="rounded-full bg-confirmed-fg px-2 py-0.5 text-[10px] font-semibold text-white">
                          Just confirmed
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProvenanceBadge provenance={item.provenance} />
                      <ReworkRiskBadge risk={item.reworkRisk} />
                    </div>
                  </div>
                  <StatusBadge status={effectiveStatus} compact />
                </div>

                {/* Summary */}
                <p
                  className={`mt-3 text-[13.5px] leading-relaxed ${
                    effectiveStatus === "Missing"
                      ? "italic text-missing-fg/90 font-medium"
                      : "text-ink"
                  }`}
                >
                  {item.summary}
                </p>

                {/* Clickable Verbatim Quote Chip */}
                {item.verbatimQuote && (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      disabled={!item.quoteSpan}
                      onClick={() => {
                        if (item.quoteSpan) onHighlightQuote(item, item.quoteSpan);
                      }}
                      className={`inline-flex max-w-full items-center gap-2 rounded-xl border px-3 py-1.5 text-left font-mono text-[11.5px] transition ${
                        item.quoteVerified && item.quoteSpan
                          ? "border-line bg-surface-warm text-ink hover:border-brand hover:bg-brand-soft cursor-pointer"
                          : "border-unclear-border bg-unclear-bg text-unclear-fg cursor-default"
                      }`}
                      title={
                        item.quoteSpan
                          ? "Highlight this exact quote on the left"
                          : "Quote could not be matched word-for-word"
                      }
                    >
                      <Quote className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
                      <span className="truncate">&ldquo;{item.verbatimQuote}&rdquo;</span>
                      {item.quoteVerified ? (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-confirmed-bg px-1.5 py-0.5 font-sans text-[10px] font-semibold text-confirmed-fg border border-confirmed-border">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          Exact match
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-unclear-fg border border-unclear-border">
                          Check
                        </span>
                      )}
                    </button>
                  </div>
                )}

                {/* Why It Matters */}
                {item.riskExplanation && effectiveStatus !== "Confirmed" && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-unclear-border/70 bg-unclear-bg/55 px-3.5 py-2.5 text-[12px] leading-snug text-[#6b3d00]">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-unclear-fg" aria-hidden="true" />
                    <span>{item.riskExplanation}</span>
                  </div>
                )}

                {/* Confirm Manually Button */}
                {effectiveStatus !== "Confirmed" && !isEditing && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                    <span className="text-[11.5px] text-ink-subtle">
                      Already agreed on a call?
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1 text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-surface"
                    >
                      <PencilLine className="h-3 w-3" aria-hidden="true" />
                      Add answer manually
                    </button>
                  </div>
                )}

                {/* Inline Manual Editor with smooth expand */}
                <AnimatePresence initial={false}>
                  {isEditing && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: STUDIO_EASE }}
                      className="mt-3 space-y-2.5 rounded-xl border border-brand-border bg-brand-soft/60 p-3.5"
                    >
                      <label
                        htmlFor={`resolve-${item.id}`}
                        className="block text-xs font-semibold text-ink"
                      >
                        Record confirmed detail for {item.dimension}
                      </label>
                      {item.suggestedOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.suggestedOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDraftValue(opt.replace(/^[A-D]\)\s*/i, ""))}
                              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:border-brand hover:text-brand active:scale-[0.97]"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                      <input
                        id={`resolve-${item.id}`}
                        type="text"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitManual(item.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        placeholder="Type the agreed answer..."
                        className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={draftValue.trim().length === 0}
                          onClick={() => submitManual(item.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-confirmed-fg px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#09553f] disabled:opacity-45 active:scale-[0.97]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Save answer
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
