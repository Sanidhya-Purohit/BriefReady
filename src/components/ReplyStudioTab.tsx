"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Eye, Mail, MessageCircle, Pencil } from "lucide-react";
import { buildSafeMailtoUrl } from "@/lib/core/exportUtils";
import {
  composeClientReply,
  type ReplyChannel,
  type ReplyTone,
} from "@/lib/core/replyComposer";
import type { AnalysisResult } from "@/lib/core/schema";
import { SlidingPillGroup } from "./motion/SlidingPillGroup";
import { STUDIO_EASE } from "./motion/presets";

interface ReplyStudioTabProps {
  analysis: AnalysisResult;
  onToggleQuestion: (questionId: string) => void;
}

export function ReplyStudioTab({
  analysis,
  onToggleQuestion,
}: ReplyStudioTabProps) {
  const [channel, setChannel] = useState<ReplyChannel>("email");
  const [tone, setTone] = useState<ReplyTone>("warm");
  const [viewMode, setViewMode] = useState<"preview" | "edit">("preview");
  const [copied, setCopied] = useState(false);

  const composed = useMemo(
    () => composeClientReply(analysis, channel, tone, 5),
    [analysis, channel, tone]
  );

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
  const selectedCount = analysis.clientQuestions.filter((q) => q.includeInReply).length;

  return (
    <div className="space-y-4">
      <div className="paper-card rounded-2xl p-5 space-y-4">
        {/* Controls Row: Animated Sliding Pills */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <span className="block text-[10.5px] font-bold uppercase tracking-wider text-ink-subtle">
              Send via
            </span>
            <SlidingPillGroup<ReplyChannel>
              layoutId="reply-channel-pill"
              ariaLabel="Send channel"
              value={channel}
              onChange={setChannel}
              options={[
                { key: "email", label: "Email", icon: Mail },
                { key: "dm", label: "WhatsApp", icon: MessageCircle },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[10.5px] font-bold uppercase tracking-wider text-ink-subtle">
              Tone
            </span>
            <SlidingPillGroup<ReplyTone>
              layoutId="reply-tone-pill"
              variant="light"
              ariaLabel="Message tone"
              value={tone}
              onChange={setTone}
              options={[
                { key: "warm", label: "Friendly" },
                { key: "direct", label: "Concise" },
                { key: "formal", label: "Formal" },
              ]}
            />
          </div>
        </div>

        {/* Preview / Edit Toggle */}
        <div className="flex items-center justify-between border-t border-line pt-3">
          <SlidingPillGroup<"preview" | "edit">
            layoutId="reply-mode-pill"
            variant="light"
            size="sm"
            ariaLabel="View mode"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { key: "preview", label: "Preview", icon: Eye },
              { key: "edit", label: "Edit text", icon: Pencil },
            ]}
          />

          <span className="text-[11px] text-ink-subtle">
            {Math.min(selectedCount, 5)}{" "}
            {Math.min(selectedCount, 5) === 1 ? "question" : "questions"}
            {isDirty ? " · edited" : ""}
          </span>
        </div>

        {/* Realistic Preview Frame OR Editable Textarea with smooth transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${viewMode}-${channel}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: STUDIO_EASE }}
          >
        {viewMode === "preview" ? (
          channel === "dm" ? (
            <div className="rounded-2xl border border-line bg-[#EFEAE2] p-4 sm:p-5">
              <div className="mx-auto max-w-md space-y-2">
                <div className="text-center">
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-medium text-ink-muted shadow-xs">
                    WhatsApp preview
                  </span>
                </div>
                <div className="ml-auto rounded-2xl rounded-tr-sm bg-[#DCF8C6] px-4 py-3 text-[13px] leading-relaxed text-[#142214] shadow-xs whitespace-pre-wrap">
                  {messageBody}
                  <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-[#4d6f4d]">
                    <span>Now</span>
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
              <div className="border-b border-line bg-surface-warm px-5 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-14 text-ink-subtle">Subject</span>
                  <span className="font-semibold text-ink">{subject}</span>
                </div>
              </div>
              <div className="px-5 py-4 text-[13.5px] leading-[1.7] text-ink whitespace-pre-wrap">
                {messageBody}
              </div>
            </div>
          )
        ) : (
          <div className="space-y-3">
            {channel === "email" && (
              <div className="space-y-1">
                <label
                  htmlFor="reply-subject"
                  className="block text-[10.5px] font-bold uppercase tracking-wider text-ink-subtle"
                >
                  Subject
                </label>
                <input
                  id="reply-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubjectDraft({ key: draftKey, value: e.target.value })}
                  className="w-full rounded-xl border border-line bg-surface-warm px-3.5 py-2 text-xs font-semibold text-ink focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>
            )}
            <label htmlFor="reply-message-body" className="sr-only">
              Edit client message
            </label>
            <textarea
              id="reply-message-body"
              value={messageBody}
              onChange={(e) => setBodyDraft({ key: draftKey, value: e.target.value })}
              rows={11}
              className="w-full resize-y rounded-xl border border-line bg-surface-warm px-4 py-3 text-[13px] leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>
        )}
          </motion.div>
        </AnimatePresence>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-[11.5px] text-ink-subtle">
            Switch to Edit text anytime to adjust the wording
          </span>

          <div className="flex items-center gap-2">
            {channel === "email" && (
              <a
                href={mailtoUrl}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-ink hover:bg-surface-warm"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Open in Mail
              </a>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy message
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Question Picker — clean, no quiz options */}
      {analysis.clientQuestions.length > 0 && (
        <section className="paper-card rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="text-xs font-bold text-ink">
              Choose which questions to ask
            </h3>
            <span className="text-[11px] text-ink-subtle">
              Up to 5 included at once
            </span>
          </div>

          <ul className="divide-y divide-line rounded-xl border border-line overflow-hidden">
            {analysis.clientQuestions.map((q) => (
              <li
                key={q.id}
                className="flex items-center gap-3 bg-surface px-3.5 py-2.5 transition hover:bg-surface-warm/60"
              >
                <input
                  type="checkbox"
                  checked={q.includeInReply}
                  onChange={() => onToggleQuestion(q.id)}
                  className="h-4 w-4 shrink-0 rounded accent-[#035388]"
                  aria-label={`Include question: ${q.question}`}
                />
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                    q.priority === "Blocker"
                      ? "border-missing-border bg-missing-bg text-missing-fg"
                      : "border-unclear-border bg-unclear-bg text-unclear-fg"
                  }`}
                >
                  {q.priority === "Blocker" ? "Key" : "Optional"}
                </span>
                <span className="min-w-0 flex-1 text-xs font-medium text-ink">
                  {q.question}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
