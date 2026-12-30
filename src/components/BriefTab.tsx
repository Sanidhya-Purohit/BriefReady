"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Plus,
  Printer,
  Shield,
  Trash2,
} from "lucide-react";
import {
  buildChangeOrderClause,
  exportBriefMarkdown,
  exportBriefPlainText,
} from "@/lib/core/exportUtils";
import type {
  AnalysisResult,
  BriefField,
  DeliverableItem,
  OutOfScopeItem,
} from "@/lib/core/schema";
import { ProvenanceBadge } from "./StatusBadge";

interface BriefTabProps {
  analysis: AnalysisResult;
  onUpdateBriefField: (fieldId: string, newValue: string) => void;
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
  onUpdateDeliverable: (id: string, text: string) => void;
  onDeleteDeliverable: (id: string) => void;
  onToggleOutOfScope: (id: string) => void;
  onAddOutOfScope: (text: string) => void;
  onUpdateOutOfScope: (id: string, text: string) => void;
}

export function BriefTab({
  analysis,
  onUpdateBriefField,
  onToggleDeliverable,
  onAddDeliverable,
  onUpdateDeliverable,
  onDeleteDeliverable,
  onToggleOutOfScope,
  onAddOutOfScope,
  onUpdateOutOfScope,
}: BriefTabProps) {
  const [newDeliverable, setNewDeliverable] = useState("");
  const [newExclusion, setNewExclusion] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard blocked in some headless contexts
    }
  };

  const changeOrderClause = buildChangeOrderClause(analysis);

  return (
    <div className="space-y-5">
      {/* Export Bar with mini sheet preview graphic */}
      <div className="no-print paper-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Miniature document preview icon */}
          <div
            aria-hidden="true"
            className="hidden sm:flex h-10 w-8 shrink-0 flex-col justify-between rounded-md border border-line bg-surface-warm p-1 shadow-xs"
          >
            <div className="space-y-1">
              <div className="h-1 w-4 rounded-full bg-brand/80" />
              <div className="h-0.5 w-full rounded-full bg-line-strong" />
              <div className="h-0.5 w-5 rounded-full bg-line-strong" />
            </div>
            <div className="flex justify-between gap-0.5">
              <div className="h-0.5 w-2.5 rounded-full bg-ink/40" />
              <div className="h-0.5 w-2.5 rounded-full bg-ink/40" />
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink">Export brief</p>
            <p className="text-[11px] text-ink-subtle">
              Download as PDF or copy formatted text
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => copyText("md", exportBriefMarkdown(analysis))}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong hover:bg-surface"
          >
            {copiedKey === "md" ? (
              <Check className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedKey === "md" ? "Copied" : "Markdown"}</span>
          </button>

          <button
            type="button"
            onClick={() => copyText("txt", exportBriefPlainText(analysis))}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong hover:bg-surface"
          >
            {copiedKey === "txt" ? (
              <Check className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedKey === "txt" ? "Copied" : "Plain text"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-surface transition hover:bg-[#2d2b27]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Studio Document Sheet: Editable Scope */}
      <section className="print-card paper-card overflow-hidden rounded-2xl">
        <div className="border-b border-line bg-surface-warm px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold text-ink">
            Project Scope
          </h2>
          <p className="text-xs text-ink-subtle">
            Click any value below to edit inline before sending to your client.
          </p>
        </div>

        <div className="divide-y divide-line">
          {analysis.briefFields.map((field: BriefField) => {
            const isTbc = field.value.trim().toLowerCase() === "to be confirmed";
            return (
              <div
                key={field.id}
                className="grid grid-cols-1 gap-2 px-5 py-3 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-4 space-y-1">
                  <label
                    htmlFor={`field-${field.id}`}
                    className="block text-xs font-bold text-ink"
                  >
                    {field.label}
                  </label>
                  <ProvenanceBadge provenance={field.provenance} />
                </div>
                <div className="sm:col-span-8">
                  <input
                    id={`field-${field.id}`}
                    type="text"
                    value={field.value}
                    onChange={(e) => onUpdateBriefField(field.id, e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-[13px] transition focus:border-brand focus:bg-surface focus:outline-none ${
                      isTbc
                        ? "border-missing-border bg-missing-bg/50 italic font-medium text-missing-fg"
                        : "border-transparent bg-surface-warm/70 text-ink hover:border-line"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Deliverables Checklist */}
      <section className="print-card paper-card rounded-2xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Deliverables
            </h2>
            <p className="text-xs text-ink-subtle">
              Only confirmed items appear here. Add or adjust deliverables as needed.
            </p>
          </div>
          <span className="rounded-full border border-line bg-surface-warm px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink-muted">
            {analysis.deliverablesChecklist.filter((d) => d.checked).length}/
            {analysis.deliverablesChecklist.length}
          </span>
        </div>

        {analysis.deliverablesChecklist.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface-warm px-4 py-5 text-center text-xs text-ink-subtle">
            Nothing confirmed yet. Answer open items in Review or add one below.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line overflow-hidden">
            {analysis.deliverablesChecklist.map((item: DeliverableItem) => (
              <li
                key={item.id}
                className="flex items-center gap-3 bg-surface px-3.5 py-2.5 text-xs"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggleDeliverable(item.id)}
                  className="h-4 w-4 shrink-0 rounded accent-[#067647]"
                  aria-label={`Mark "${item.text}" done`}
                />
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateDeliverable(item.id, e.target.value)}
                  className={`min-w-0 flex-1 rounded bg-transparent px-1.5 py-0.5 text-[13px] focus:bg-surface-warm focus:outline-none ${
                    item.checked ? "text-ink-subtle line-through" : "text-ink"
                  }`}
                />
                <span className="hidden sm:inline-flex shrink-0">
                  <ProvenanceBadge provenance={item.provenance} />
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteDeliverable(item.id)}
                  className="no-print shrink-0 rounded-full p-1 text-ink-subtle transition hover:bg-missing-bg hover:text-missing-fg"
                  aria-label="Delete deliverable"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="no-print flex items-center gap-2">
          <input
            type="text"
            value={newDeliverable}
            onChange={(e) => setNewDeliverable(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newDeliverable.trim()) {
                onAddDeliverable(newDeliverable.trim());
                setNewDeliverable("");
              }
            }}
            placeholder="Add a deliverable..."
            className="flex-1 rounded-full border border-line bg-surface-warm px-4 py-2 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            disabled={!newDeliverable.trim()}
            onClick={() => {
              onAddDeliverable(newDeliverable.trim());
              setNewDeliverable("");
            }}
            className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-surface disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </section>

      {/* Out-of-Scope Shield + Scope Note */}
      <section className="print-card paper-card rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-surface">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Not Included
            </h2>
            <p className="text-xs text-ink-subtle">
              Unconfirmed extras excluded from the base quote so scope stays clear.
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {analysis.outOfScopeShield.map((item: OutOfScopeItem) => (
            <li
              key={item.id}
              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition ${
                item.enabled
                  ? "border-line bg-surface-warm"
                  : "border-dashed border-line bg-surface opacity-55"
              }`}
            >
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={() => onToggleOutOfScope(item.id)}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#101828]"
                aria-label={`Exclude "${item.text}"`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateOutOfScope(item.id, e.target.value)}
                  className="w-full rounded bg-transparent px-1 py-0.5 text-xs font-bold text-ink focus:bg-surface focus:outline-none"
                />
                <p className="px-1 text-[11px] leading-snug text-ink-subtle">
                  {item.reason}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="no-print flex items-center gap-2">
          <input
            type="text"
            value={newExclusion}
            onChange={(e) => setNewExclusion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newExclusion.trim()) {
                onAddOutOfScope(newExclusion.trim());
                setNewExclusion("");
              }
            }}
            placeholder="Add another exclusion..."
            className="flex-1 rounded-full border border-line bg-surface-warm px-4 py-2 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            disabled={!newExclusion.trim()}
            onClick={() => {
              onAddOutOfScope(newExclusion.trim());
              setNewExclusion("");
            }}
            className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-surface disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>

        {/* Scope Protection Clause */}
        <div className="rounded-xl border border-line bg-surface-warm p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Scope note for proposals
            </span>
            <button
              type="button"
              onClick={() => copyText("clause", changeOrderClause)}
              className="no-print inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
            >
              {copiedKey === "clause" ? (
                <Check className="h-3 w-3 text-confirmed-fg" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{copiedKey === "clause" ? "Copied" : "Copy note"}</span>
            </button>
          </div>
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            {changeOrderClause}
          </p>
        </div>

        {/* Executive Sign-Off Block (visible on Print-PDF only) */}
        <div className="print-only pt-8">
          <div className="grid grid-cols-2 gap-10 border-t border-line pt-6 text-xs text-ink-muted">
            <div className="space-y-6">
              <div className="border-b border-ink/50 pb-1" />
              <div className="flex justify-between">
                <span>Prepared by</span>
                <span>Date</span>
              </div>
            </div>
            <div className="space-y-6">
              <div className="border-b border-ink/50 pb-1" />
              <div className="flex justify-between">
                <span>Approved by client</span>
                <span>Date</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
