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
import type { AnalysisResult, BriefField, DeliverableItem, OutOfScopeItem } from "@/lib/core/schema";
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
      // Clipboard blocked in some headless contexts — fail silently
    }
  };

  const changeOrderClause = buildChangeOrderClause(analysis);

  return (
    <div className="space-y-5">
      {/* Export Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2.5">
        <span className="text-xs font-medium text-ink-muted">
          Client-ready exports (unconfirmed items remain &ldquo;To be confirmed&rdquo;)
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => copyText("md", exportBriefMarkdown(analysis))}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong hover:bg-white"
          >
            {copiedKey === "md" ? (
              <Check className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedKey === "md" ? "Copied MD" : "Copy Markdown"}</span>
          </button>

          <button
            type="button"
            onClick={() => copyText("txt", exportBriefPlainText(analysis))}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong hover:bg-white"
          >
            {copiedKey === "txt" ? (
              <Check className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedKey === "txt" ? "Copied Text" : "Copy Plain Text"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Print-PDF</span>
          </button>
        </div>
      </div>

      {/* Inline-Editable Brief Table */}
      <section className="print-card overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold text-ink">Editable Project Brief</h2>
          <p className="text-xs text-ink-subtle">
            Click any value to edit inline. Editing promotes the field to{" "}
            <span className="font-mono">Confirmed (Manual)</span>.
          </p>
        </div>

        <div className="divide-y divide-line">
          {analysis.briefFields.map((field: BriefField) => {
            const isTbc = field.value.trim().toLowerCase() === "to be confirmed";
            return (
              <div
                key={field.id}
                className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-12 sm:items-start"
              >
                <div className="sm:col-span-4 space-y-1">
                  <label
                    htmlFor={`field-${field.id}`}
                    className="block text-xs font-semibold text-ink"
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
                    className={`w-full rounded-md border px-2.5 py-1.5 text-[13px] transition focus:border-cobalt focus:bg-surface focus:outline-none ${
                      isTbc
                        ? "border-missing-border/70 bg-missing-bg/40 font-mono italic text-missing-fg"
                        : "border-transparent bg-canvas/70 text-ink hover:border-line"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Deliverables Checklist */}
      <section className="print-card rounded-xl border border-line bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Deliverables Checklist
            </h2>
            <p className="text-xs text-ink-subtle">
              Auto-populated only from verified Confirmed items. Edit or add confirmed deliverables.
            </p>
          </div>
          <span className="rounded bg-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted border border-line">
            {analysis.deliverablesChecklist.filter((d) => d.checked).length}/
            {analysis.deliverablesChecklist.length} done
          </span>
        </div>

        {analysis.deliverablesChecklist.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line-strong bg-canvas px-3 py-4 text-center text-xs text-ink-subtle">
            No confirmed deliverables yet. Resolve blockers in the Audit tab or add an item below.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {analysis.deliverablesChecklist.map((item: DeliverableItem) => (
              <li
                key={item.id}
                className="flex items-center gap-2.5 px-3 py-2 text-xs"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggleDeliverable(item.id)}
                  className="h-4 w-4 shrink-0 rounded border-line-strong text-cobalt focus:ring-cobalt"
                  aria-label={`Mark deliverable "${item.text}" complete`}
                />
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateDeliverable(item.id, e.target.value)}
                  className={`min-w-0 flex-1 rounded bg-transparent px-1.5 py-0.5 text-[12.5px] focus:bg-canvas focus:outline-none ${
                    item.checked ? "text-ink-subtle line-through" : "text-ink"
                  }`}
                />
                <span className="hidden sm:inline-flex shrink-0">
                  <ProvenanceBadge provenance={item.provenance} />
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteDeliverable(item.id)}
                  className="no-print shrink-0 rounded p-1 text-ink-subtle transition hover:bg-missing-bg hover:text-missing-fg"
                  aria-label="Remove deliverable"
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
            placeholder="Add a confirmed deliverable (e.g., Deployed Vercel production URL)..."
            className="flex-1 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            disabled={!newDeliverable.trim()}
            onClick={() => {
              onAddDeliverable(newDeliverable.trim());
              setNewDeliverable("");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-cobalt hover:text-cobalt disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </section>

      {/* Out-of-Scope Shield + Change-Order Clause */}
      <section className="print-card rounded-xl border border-line bg-surface p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <div className="mt-0.5 rounded-md bg-ink p-1.5 text-white">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">Out-of-Scope Shield</h2>
              <p className="text-xs text-ink-subtle">
                Explicitly unconfirmed extras excluded from your baseline quote. Toggle or customize each line.
              </p>
            </div>
          </div>
        </div>

        <ul className="space-y-2">
          {analysis.outOfScopeShield.map((item: OutOfScopeItem) => (
            <li
              key={item.id}
              className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 transition ${
                item.enabled
                  ? "border-line bg-canvas/80"
                  : "border-dashed border-line bg-surface opacity-60"
              }`}
            >
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={() => onToggleOutOfScope(item.id)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-line-strong text-ink focus:ring-ink"
                aria-label={`Include "${item.text}" in out-of-scope shield`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateOutOfScope(item.id, e.target.value)}
                  className="w-full rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-ink focus:bg-surface focus:outline-none"
                />
                <p className="px-1 text-[11px] text-ink-subtle">{item.reason}</p>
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
            placeholder="Add custom out-of-scope exclusion..."
            className="flex-1 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            disabled={!newExclusion.trim()}
            onClick={() => {
              onAddOutOfScope(newExclusion.trim());
              setNewExclusion("");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-cobalt hover:text-cobalt disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>

        {/* Micro-Contract Change-Order Clause */}
        <div className="rounded-lg border border-line bg-slate-50 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Ready-to-Paste Change-Order Clause
            </span>
            <button
              type="button"
              onClick={() => copyText("clause", changeOrderClause)}
              className="no-print inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink hover:border-cobalt hover:text-cobalt"
            >
              {copiedKey === "clause" ? (
                <Check className="h-3 w-3 text-confirmed-fg" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{copiedKey === "clause" ? "Copied" : "Copy Clause"}</span>
            </button>
          </div>
          <p className="font-mono text-[11.5px] leading-relaxed text-ink-muted">
            {changeOrderClause}
          </p>
        </div>
      </section>
    </div>
  );
}
