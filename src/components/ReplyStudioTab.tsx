"use client";

import { useMemo, useState } from "react";
import { Check, Copy, FileText, Mail, MessageCircle } from "lucide-react";
import { buildSafeMailtoUrl } from "@/lib/core/exportUtils";
import {
  composeClientReply,
  type ReplyChannel,
  type ReplyTone,
} from "@/lib/core/replyComposer";
import type { AnalysisResult } from "@/lib/core/schema";

interface ReplyStudioTabProps {
  analysis: AnalysisResult;
  onToggleQuestion: (questionId: string) => void;
}

export function ReplyStudioTab({
  analysis,
  onToggleQuestion,
}: ReplyStudioTabProps) {
  const [channel, setChannel] = useState<ReplyChannel>("dm");
  const [tone, setTone] = useState<ReplyTone>("warm");
  const [copied, setCopied] = useState(false);

  const composed = useMemo(
    () => composeClientReply(analysis, channel, tone, 5),
    [analysis, channel, tone]
  );

  // Key overrides by composed draft signature so changing channel/tone/questions resets cleanly without useEffect setState.
  const draftKey = `${channel}|${tone}|${composed.subject}|${composed.body}`;
  const [subjectDraft, setSubjectDraft] = useState<{ key: string; value: string } | null>(null);
  const [bodyDraft, setBodyDraft] = useState<{ key: string; value: string } | null>(null);

  const subject = subjectDraft?.key === draftKey ? subjectDraft.value : composed.subject;
  const messageBody = bodyDraft?.key === draftKey ? bodyDraft.value : composed.body;
  const isDirty = subjectDraft?.key === draftKey || bodyDraft?.key === draftKey;

  const handleCopy = async () => {
    const full =
      channel === "email" ? `Subject: ${subject}\n\n${messageBody}` : messageBody;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const mailtoUrl = buildSafeMailtoUrl(subject, messageBody);
  const blockerCount = analysis.clientQuestions.filter(
    (q) => q.priority === "Blocker"
  ).length;
  const selectedCount = analysis.clientQuestions.filter(
    (q) => q.includeInReply
  ).length;

  return (
    <div className="space-y-4">
      {/* Controls Card */}
      <div className="rounded-xl border border-line bg-surface p-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Channel Switcher */}
          <div className="space-y-1">
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
              Channel
            </span>
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
              {[
                { key: "dm" as const, label: "WhatsApp / Slack", icon: MessageCircle },
                { key: "email" as const, label: "Email", icon: Mail },
                { key: "proposal" as const, label: "Proposal Note", icon: FileText },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = channel === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setChannel(opt.key)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-surface text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{opt.label}</span>
                    <span className="sm:hidden">
                      {opt.key === "dm" ? "DM" : opt.key === "email" ? "Email" : "Note"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone Switcher */}
          <div className="space-y-1">
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
              Tone
            </span>
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
              {[
                { key: "warm" as const, label: "Warm" },
                { key: "direct" as const, label: "Direct" },
                { key: "formal" as const, label: "Formal" },
              ].map((opt) => {
                const active = tone === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTone(opt.key)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-surface text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Email Subject */}
        {channel === "email" && (
          <div className="space-y-1">
            <label
              htmlFor="reply-subject"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Subject Line
            </label>
            <input
              id="reply-subject"
              type="text"
              value={subject}
              onChange={(e) => {
                setSubjectDraft({ key: draftKey, value: e.target.value });
              }}
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
            />
          </div>
        )}

        {/* Editable Message Body */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="reply-message-body"
              className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Ready-to-Send Message (Top 5 Blockers Auto-Capped)
            </label>
            <span className="font-mono text-[10px] text-ink-subtle">
              {messageBody.length} chars{isDirty ? " · edited" : ""}
            </span>
          </div>
          <textarea
            id="reply-message-body"
            value={messageBody}
            onChange={(e) => {
              setBodyDraft({ key: draftKey, value: e.target.value });
            }}
            rows={12}
            className="w-full resize-y rounded-lg border border-line bg-canvas/70 px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
          />
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-[11px] text-ink-subtle">
            {blockerCount} {blockerCount === 1 ? "blocker" : "blockers"} open ·{" "}
            {Math.min(selectedCount, 5)} included in message
          </span>

          <div className="flex items-center gap-2">
            <a
              href={mailtoUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-cobalt hover:text-cobalt"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Open in Email
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-cobalt-hover"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Message
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Question Picker (Fine-Tune which A/B/C Questions are Included) */}
      {analysis.clientQuestions.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-ink">
              Prioritized Question Queue ({analysis.clientQuestions.length})
            </h3>
            <span className="text-[11px] text-ink-subtle">
              Max 5 sent at once to maximize client reply rate
            </span>
          </div>

          <ul className="divide-y divide-line rounded-lg border border-line">
            {analysis.clientQuestions.map((q) => (
              <li key={q.id} className="flex items-start gap-2.5 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={q.includeInReply}
                  onChange={() => onToggleQuestion(q.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-strong text-cobalt focus:ring-cobalt"
                  aria-label={`Include question: ${q.question}`}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase border ${
                        q.priority === "Blocker"
                          ? "border-missing-border bg-missing-bg text-missing-fg"
                          : "border-unclear-border bg-unclear-bg text-amber-800"
                      }`}
                    >
                      {q.priority}
                    </span>
                    <span className="text-xs font-medium text-ink">{q.question}</span>
                  </div>
                  {q.options.length > 0 && (
                    <p className="font-mono text-[11px] text-ink-subtle">
                      {q.options.join("  ·  ")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
