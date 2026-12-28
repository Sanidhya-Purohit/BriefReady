"use client";

import { ArrowRight, CheckCircle2, Loader2, MessageSquareReply, Sparkles } from "lucide-react";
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
      className="rounded-xl border border-line bg-surface"
      aria-label="Round-Trip Client Follow-Up Auto-Resolver"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex items-center gap-2">
          <MessageSquareReply className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-ink">
            Round-Trip: Paste Client&apos;s Reply
          </h3>
        </div>

        {showSampleReplyButton && sampleFollowUp && (
          <button
            type="button"
            onClick={() => onFollowUpInputChange(sampleFollowUp)}
            className="inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-confirmed-bg px-2.5 py-0.5 text-[11px] font-medium text-confirmed-fg transition hover:bg-emerald-100"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Load Sample Client Reply
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {lastDiff && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-confirmed-border bg-confirmed-bg px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-confirmed-fg">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{lastDiff.summaryText}</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 border border-confirmed-border shrink-0">
                <span>{lastDiff.previousScore}%</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <span>{lastDiff.newScore}%</span>
              </span>
            </div>
            {lastDiff.resolvedDimensions.length > 0 && (
              <p className="mt-1 text-[11px] text-emerald-900/80">
                Upgraded to <span className="font-mono font-medium">Confirmed (Follow-Up)</span>:{" "}
                {lastDiff.resolvedDimensions.join(", ")}
              </p>
            )}
          </div>
        )}

        <label htmlFor="followup-reply-input" className="sr-only">
          Paste the client&apos;s follow-up reply
        </label>
        <textarea
          id="followup-reply-input"
          value={followUpInput}
          onChange={(e) => onFollowUpInputChange(e.target.value.slice(0, MAX_FOLLOWUP_CHARS))}
          placeholder="After sending your Reply Studio questions, paste the client's answer here to auto-resolve blockers without overwriting manual edits..."
          rows={4}
          className="w-full resize-y rounded-lg border border-line bg-canvas/70 px-3 py-2 font-mono text-[12px] leading-relaxed text-ink placeholder:text-ink-subtle/70 focus:border-confirmed-fg focus:bg-surface focus:outline-none"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-ink-subtle">
            Preserves all <span className="font-mono">Confirmed (Manual)</span> decisions
          </span>
          <button
            type="button"
            onClick={onResolve}
            disabled={isResolving || followUpInput.trim().length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isResolving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Resolving...
              </>
            ) : (
              <>
                <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                Resolve Follow-Up
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
