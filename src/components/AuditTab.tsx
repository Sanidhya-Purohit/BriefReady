"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Quote,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import type { AuditItem, AuditStatus, QuoteSpan } from "@/lib/core/schema";
import { ProvenanceBadge, ReworkRiskBadge, StatusBadge } from "./StatusBadge";

interface AuditTabProps {
  items: AuditItem[];
  onHighlightQuote: (item: AuditItem, span: QuoteSpan) => void;
  onResolveManually: (itemId: string, confirmedSummary: string) => void;
}

type FilterKey = "All" | AuditStatus;

export function AuditTab({
  items,
  onHighlightQuote,
  onResolveManually,
}: AuditTabProps) {
  const [filter, setFilter] = useState<FilterKey>("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState("");

  const counts = {
    All: items.length,
    Confirmed: items.filter((i) => i.status === "Confirmed").length,
    Unclear: items.filter((i) => i.status === "Unclear").length,
    Missing: items.filter((i) => i.status === "Missing").length,
  };

  const filtered =
    filter === "All" ? items : items.filter((i) => i.status === filter);

  const openEditor = (item: AuditItem) => {
    setEditingId(item.id);
    setDraftValue(
      item.status === "Missing" ? "" : item.summary
    );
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
      {/* Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Filter audit dimensions"
      >
        {(["All", "Confirmed", "Unclear", "Missing"] as FilterKey[]).map((key) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              <span>{key}</span>
              <span
                className={`font-mono text-[11px] ${
                  active ? "text-slate-300" : "text-ink-subtle"
                }`}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Audit Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-xs text-ink-subtle">
          No dimensions match the &ldquo;{filter}&rdquo; filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            const isNewFollowUp =
              item.provenance === "Confirmed (Follow-Up)" && item.updatedInRound;

            return (
              <article
                key={item.id}
                className={`rounded-xl border bg-surface p-4 transition ${
                  isNewFollowUp
                    ? "border-confirmed-border ring-1 ring-emerald-200/70"
                    : item.status === "Unclear"
                      ? "border-unclear-border/90"
                      : "border-line"
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-ink">
                        {item.dimension}
                      </h3>
                      {item.isBlocker && item.status !== "Confirmed" && (
                        <span className="rounded border border-missing-border bg-missing-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-missing-fg">
                          Blocker
                        </span>
                      )}
                      {isNewFollowUp && (
                        <span className="rounded bg-confirmed-fg px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
                          Resolved · Round {item.updatedInRound}
                        </span>
                      )}
                      <ReworkRiskBadge risk={item.reworkRisk} />
                    </div>
                    <ProvenanceBadge provenance={item.provenance} />
                  </div>
                  <StatusBadge status={item.status} compact />
                </div>

                {/* Summary */}
                <p
                  className={`mt-2.5 text-[13px] leading-relaxed ${
                    item.status === "Missing"
                      ? "font-mono italic text-missing-fg"
                      : "text-ink"
                  }`}
                >
                  {item.summary}
                </p>

                {/* Verbatim Quote Chip (clickable to highlight in Left Pane) */}
                {item.verbatimQuote && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!item.quoteSpan}
                      onClick={() => {
                        if (item.quoteSpan) {
                          onHighlightQuote(item, item.quoteSpan);
                        }
                      }}
                      className={`group inline-flex max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left font-mono text-[11.5px] transition ${
                        item.quoteVerified && item.quoteSpan
                          ? "border-line bg-canvas text-ink hover:border-cobalt/50 hover:bg-cobalt-soft cursor-pointer"
                          : "border-unclear-border bg-unclear-bg text-amber-900 cursor-default"
                      }`}
                      title={
                        item.quoteSpan
                          ? "Click to scroll & highlight this verbatim quote in the source pane"
                          : "Could not verify quote verbatim in source text"
                      }
                    >
                      <Quote
                        className="h-3 w-3 shrink-0 text-ink-subtle group-hover:text-cobalt"
                        aria-hidden="true"
                      />
                      <span className="truncate">&ldquo;{item.verbatimQuote}&rdquo;</span>
                      {item.quoteVerified ? (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-confirmed-bg px-1 py-0.5 text-[10px] font-semibold text-confirmed-fg border border-confirmed-border">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-white px-1 py-0.5 text-[10px] font-semibold text-amber-800 border border-unclear-border">
                          <ShieldAlert className="h-2.5 w-2.5" aria-hidden="true" />
                          Unverified
                        </span>
                      )}
                    </button>
                  </div>
                )}

                {/* Expectation Gap / Risk Callout */}
                {item.riskExplanation && item.status !== "Confirmed" && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-unclear-border/70 bg-unclear-bg/60 px-3 py-2 text-[12px] leading-snug text-amber-950">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-unclear-fg"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">Expectation Gap: </span>
                      {item.riskExplanation}
                    </div>
                  </div>
                )}

                {/* Manual Resolution Action */}
                {item.status !== "Confirmed" && !isEditing && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                    <span className="text-[11px] text-ink-subtle">
                      Already discussed on a call or verbally confirmed?
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition hover:border-cobalt hover:bg-cobalt-soft hover:text-cobalt"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Resolve Manually
                    </button>
                  </div>
                )}

                {/* Inline Manual Resolve Editor */}
                {isEditing && (
                  <div className="mt-3 space-y-2 rounded-lg border border-cobalt/30 bg-cobalt-soft/40 p-3">
                    <label
                      htmlFor={`resolve-${item.id}`}
                      className="block text-[11px] font-semibold text-ink"
                    >
                      Enter confirmed specification for {item.dimension}:
                    </label>
                    {item.suggestedOptions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.suggestedOptions.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setDraftValue(opt.replace(/^[A-D]\)\s*/i, ""))
                            }
                            className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] text-ink-muted hover:border-cobalt hover:text-cobalt"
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
                      placeholder="e.g., 5 pages confirmed on kickoff call"
                      className="w-full rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={draftValue.trim().length === 0}
                        onClick={() => submitManual(item.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-cobalt px-3 py-1 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:opacity-50"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Confirm (Manual)
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
