"use client";

import { ArrowRight, CheckCircle2, Loader2, MessageSquarePlus, Sparkles } from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/core/dimensionsLibrary";
import { MAX_FOLLOWUP_CHARS, type FollowUpDiff } from "@/lib/core/schema";

interface FollowUpPanelProps {
  followUpInput: string;
  onFollowUpInputChange: (val: string) => void;
  isResolving: boolean;
  onResolve: () => void;
  lastDiff: FollowUpDiff | null;
  showSampleReplyButton: boolean;
}

export function FollowUpPanel({
  followUpInput,
  onFollowUpInputChange,
  isResolving,
  onResolve,
  lastDiff,
  showSampleReplyButton,
}: FollowUpPanelProps) {
  const sampleFollowUp = SAMPLE_REQUESTS[0]?.sampleFollowUp ?? "";

  return (
    <section
      className="paper-card rounded-2xl overflow-hidden"
      aria-label="Update brief with client reply"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-warm px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-confirmed-bg text-confirmed-fg">
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <h3 className="text-[13px] font-semibold text-ink">
            Got a reply? Paste it here
          </h3>
        </div>

        {showSampleReplyButton && sampleFollowUp && (
          <button
            type="button"
            onClick={() => onFollowUpInputChange(sampleFollowUp)}
            className="inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg px-2.5 py-1 text-[11px] font-semibold text-confirmed-fg transition hover:bg-[#d7efe4]"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Try sample reply
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {lastDiff && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-confirmed-border bg-confirmed-bg px-3.5 py-2.5 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-confirmed-fg">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{lastDiff.summaryText}</span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-confirmed-border bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-confirmed-fg">
                <span>{lastDiff.previousScore}%</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <span>{lastDiff.newScore}%</span>
              </span>
            </div>
            {lastDiff.resolvedDimensions.length > 0 && (
              <p className="text-[11px] text-[#0b523d]">
                Updated: {lastDiff.resolvedDimensions.join(", ")}
              </p>
            )}
          </div>
        )}

        <label htmlFor="followup-reply-input" className="sr-only">
          Paste the client&apos;s follow-up message
        </label>
        <textarea
          id="followup-reply-input"
          value={followUpInput}
          onChange={(e) => onFollowUpInputChange(e.target.value.slice(0, MAX_FOLLOWUP_CHARS))}
          placeholder="Paste the client's follow-up email or chat reply. Already confirmed manual edits stay untouched."
          rows={4}
          className="w-full resize-y rounded-xl border border-line bg-surface-warm/70 px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink placeholder:text-ink-subtle/75 focus:border-confirmed-fg focus:bg-surface focus:outline-none"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-ink-subtle">
            Keeps manual edits locked
          </span>
          <button
            type="button"
            onClick={onResolve}
            disabled={isResolving || followUpInput.trim().length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-confirmed-fg px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#09553f] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isResolving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Updating...
              </>
            ) : (
              <>
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                Update brief
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
