"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clapperboard,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
  Palette,
  Paperclip,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/core/dimensionsLibrary";
import { cleanChatTimestamps } from "@/lib/core/chatCleaner";
import { scrubPii } from "@/lib/core/piiScrubber";
import {
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  type AnalysisResult,
  type AnalyzeAttachment,
  type QuoteSpan,
} from "@/lib/core/schema";
import { SpotlightCard } from "./motion/SpotlightCard";
import { STUDIO_EASE } from "./motion/presets";

interface SourcePaneProps {
  rawInput: string;
  onRawInputChange: (value: string) => void;
  piiMasked: boolean;
  onPiiMaskedChange: (masked: boolean) => void;
  maskHandles: boolean;
  onMaskHandlesChange: (mask: boolean) => void;
  attachment: AnalyzeAttachment | null;
  onAttachmentChange: (file: AnalyzeAttachment | null) => void;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  analysis: AnalysisResult | null;
  activeHighlight: {
    span: QuoteSpan;
    label: string;
    status: "Confirmed" | "Unclear" | "Missing";
  } | null;
  onClearHighlight: () => void;
  onLoadSample: (sample: SampleRequest) => void;
  errorMessage: string | null;
  selectedSampleId: string | null;
  betweenSlot?: React.ReactNode;
}

const SAMPLE_META: Record<
  string,
  { subtitle: string; tag: string; icon: typeof Globe; tint: string }
> = {
  sample_web: {
    subtitle: "Vague studio website request",
    tag: "10% → 90% demo",
    icon: Globe,
    tint: "bg-[#FDF0EC] text-[#D9462F] border-[#F5C9BE]",
  },
  sample_design: {
    subtitle: "Messy WhatsApp coffee rebrand",
    tag: "Timestamps",
    icon: Palette,
    tint: "bg-[#FEF6E4] text-[#A65F04] border-[#F2D38A]",
  },
  sample_video: {
    subtitle: "Short-form launch reels",
    tag: "Budget cited",
    icon: Clapperboard,
    tint: "bg-[#E9F6F0] text-[#0D6E52] border-[#ADDBC9]",
  },
  sample_mobile: {
    subtitle: "Coaching app with contact info",
    tag: "Privacy mask",
    icon: Smartphone,
    tint: "bg-[#F2EFFA] text-[#5B3CA6] border-[#D9D0F2]",
  },
};

function HighlightedText({
  text,
  span,
  status,
  targetRef,
}: {
  text: string;
  span: QuoteSpan | null;
  status?: "Confirmed" | "Unclear" | "Missing";
  targetRef: React.RefObject<HTMLElement | null>;
}) {
  if (!span || span.startIndex >= text.length || span.endIndex <= span.startIndex) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  const start = Math.max(0, Math.min(span.startIndex, text.length));
  const end = Math.max(start, Math.min(span.endIndex, text.length));
  const before = text.slice(0, start);
  const match = text.slice(start, end);
  const after = text.slice(end);

  return (
    <span className="whitespace-pre-wrap">
      {before}
      <mark
        ref={targetRef}
        className={`highlight-pulse font-semibold ${
          status === "Unclear" ? "marker-unclear" : "marker-confirmed"
        }`}
      >
        {match}
      </mark>
      {after}
    </span>
  );
}

export function SourcePane({
  rawInput,
  onRawInputChange,
  piiMasked,
  onPiiMaskedChange,
  maskHandles,
  onMaskHandlesChange,
  attachment,
  onAttachmentChange,
  isAnalyzing,
  onAnalyze,
  analysis,
  activeHighlight,
  onClearHighlight,
  onLoadSample,
  errorMessage,
  selectedSampleId,
  betweenSlot,
}: SourcePaneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const markRef = useRef<HTMLElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileStatus, setFileStatus] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [cleanNotice, setCleanNotice] = useState<string | null>(null);

  const piiPreview = piiMasked ? scrubPii(rawInput, maskHandles) : null;

  useEffect(() => {
    if (activeHighlight && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeHighlight]);

  const handleCleanTimestamps = () => {
    const res = cleanChatTimestamps(rawInput);
    if (res.changed) {
      onRawInputChange(res.cleanedText);
      setCleanNotice(
        `Cleaned ${res.removedArtifacts} timestamp ${res.removedArtifacts === 1 ? "line" : "markers"}.`
      );
      setTimeout(() => setCleanNotice(null), 3200);
    } else {
      setCleanNotice("No chat timestamps found.");
      setTimeout(() => setCleanNotice(null), 2400);
    }
  };

  const processFile = async (file: File) => {
    setFileError(null);
    setFileStatus(null);

    if (file.size > MAX_FILE_BYTES) {
      setFileError("File is over 5 MB. Compress it or paste the text directly.");
      return;
    }

    const lower = file.name.toLowerCase();

    if (lower.endsWith(".txt") || lower.endsWith(".md") || file.type === "text/plain") {
      try {
        const content = await file.text();
        onRawInputChange(content.slice(0, MAX_TEXT_CHARS));
        onAttachmentChange(null);
        setFileStatus(`Loaded ${file.name}`);
      } catch {
        setFileError("Could not read text file.");
      }
      return;
    }

    if (lower.endsWith(".docx")) {
      setFileStatus(`Reading ${file.name}...`);
      try {
        const mammoth = await import("mammoth");
        const buffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: buffer });
        onRawInputChange(result.value.trim().slice(0, MAX_TEXT_CHARS));
        onAttachmentChange(null);
        setFileStatus(`Extracted text from ${file.name}`);
      } catch {
        setFileError("Could not read this .docx file. Try exporting as PDF or pasting text.");
        setFileStatus(null);
      }
      return;
    }

    const allowedMimes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/pdf",
    ] as const;
    type AllowedMime = (typeof allowedMimes)[number];
    let mime: AllowedMime | null = allowedMimes.includes(file.type as AllowedMime)
      ? (file.type as AllowedMime)
      : null;

    if (!mime) {
      if (lower.endsWith(".png")) mime = "image/png";
      else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) mime = "image/jpeg";
      else if (lower.endsWith(".webp")) mime = "image/webp";
      else if (lower.endsWith(".pdf")) mime = "application/pdf";
    }

    if (!mime) {
      setFileError("Supported formats: PNG, JPG, WEBP, PDF, DOCX, TXT, or MD.");
      return;
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("File read failed"));
        reader.readAsDataURL(file);
      });
      const base64Data = dataUrl.includes(",") ? (dataUrl.split(",")[1] ?? "") : dataUrl;
      onAttachmentChange({
        name: file.name.slice(0, 180),
        mimeType: mime,
        base64Data,
      });
      setFileStatus(`Attached ${file.name}`);
    } catch {
      setFileError("Failed to read uploaded file.");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const canAnalyze = (rawInput.trim().length > 0 || attachment !== null) && !isAnalyzing;

  return (
    <div className="space-y-4">
      {/* Main Composer Card */}
      <section
        className={`paper-card rounded-2xl overflow-hidden transition ${
          isDragging ? "ring-2 ring-brand border-brand" : ""
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-label="Client message input"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-warm px-4 py-3">
          <h2 className="text-[13px] font-semibold text-ink">
            {analysis ? "Client Message" : "Paste a client message"}
          </h2>
          <span className="font-mono text-[10.5px] text-ink-subtle">
            Text · Screenshot · PDF · DOCX
          </span>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative">
            <label htmlFor="client-request-input" className="sr-only">
              Paste the client&apos;s email or chat message
            </label>
            <textarea
              id="client-request-input"
              value={rawInput}
              onChange={(e) => onRawInputChange(e.target.value.slice(0, MAX_TEXT_CHARS))}
              placeholder="Paste an email thread, WhatsApp chat, or rough note — or drag a screenshot or PDF right into this box..."
              rows={analysis ? 4 : 6}
              className="w-full resize-y rounded-xl border border-line bg-surface-warm/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink placeholder:text-ink-subtle/75 focus:border-brand focus:bg-surface focus:outline-none"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-brand bg-brand-soft/95 text-xs font-semibold text-brand">
                Drop PNG, JPG, WEBP, PDF, DOCX, TXT, or MD
              </div>
            )}
          </div>

          {/* Utility Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCleanTimestamps}
                disabled={rawInput.trim().length === 0}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium text-ink-muted transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Wand2 className="h-3 w-3" aria-hidden="true" />
                Clean timestamps
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt,.md,image/png,image/jpeg,image/webp,application/pdf,text/plain"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFile(file);
                  e.target.value = "";
                }}
                className="sr-only"
                aria-label="Attach screenshot, PDF, DOCX, or text file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
              >
                <Paperclip className="h-3 w-3" aria-hidden="true" />
                Attach file
              </button>
            </div>

            <span className="font-mono text-[10.5px] text-ink-subtle">
              {rawInput.length.toLocaleString()} chars
            </span>
          </div>

          {/* Status Feedback */}
          {cleanNotice && (
            <p className="text-[11.5px] font-medium text-brand" role="status">
              {cleanNotice}
            </p>
          )}
          {fileStatus && !fileError && (
            <p className="text-[11.5px] font-medium text-confirmed-fg" role="status">
              {fileStatus}
            </p>
          )}
          {fileError && (
            <p className="text-[11.5px] font-medium text-missing-fg" role="alert">
              {fileError}
            </p>
          )}
          {attachment && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-soft px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {attachment.mimeType === "application/pdf" ? (
                  <FileText className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                )}
                <span className="truncate font-medium text-ink">{attachment.name}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAttachmentChange(null);
                  setFileStatus(null);
                }}
                className="rounded-full p-0.5 text-ink-subtle hover:bg-white hover:text-ink"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Privacy Toggle + Bold Action Button */}
          <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={piiMasked}
                  onChange={(e) => onPiiMaskedChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-line-strong accent-[#0D6E52]"
                />
                <ShieldCheck className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
                <span>Hide contact info locally</span>
              </label>
              {piiMasked && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-5 text-[11px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-ink-subtle">
                    <input
                      type="checkbox"
                      checked={maskHandles}
                      onChange={(e) => onMaskHandlesChange(e.target.checked)}
                      className="h-3 w-3 rounded accent-[#0D6E52]"
                    />
                    <span>Also mask @handles</span>
                  </label>
                  {piiPreview && piiPreview.redactedCount > 0 && (
                    <span className="font-mono font-semibold text-confirmed-fg">
                      {piiPreview.redactedCount} hidden
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onAnalyze}
              disabled={!canAnalyze}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-brand-hover hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking...
                </>
              ) : (
                <>
                  <span>{analysis ? "Re-check brief" : "Review brief"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-missing-border bg-missing-bg px-3.5 py-2.5 text-xs font-medium text-missing-fg"
            >
              {errorMessage}
            </div>
          )}
        </div>
      </section>

      {/* Tactile Visual Sample Deck (shown prominently on initial landing) */}
      {!analysis && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11.5px] font-semibold text-ink-muted">
              Or try a sample message
            </span>
            <span className="text-[11px] text-ink-subtle">One click to fill</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SAMPLE_REQUESTS.map((sample, idx) => {
              const meta = SAMPLE_META[sample.id] ?? {
                subtitle: sample.title,
                tag: sample.pillLabel,
                icon: Sparkles,
                tint: "bg-surface-warm text-ink border-line",
              };
              const Icon = meta.icon;
              const selected = selectedSampleId === sample.id;

              return (
                <motion.div
                  key={sample.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: idx * 0.04, ease: STUDIO_EASE }}
                >
                  <SpotlightCard
                    as="button"
                    onClick={() => onLoadSample(sample)}
                    spotlightColor="rgba(217, 70, 47, 0.09)"
                    className={`paper-card paper-card-hover w-full rounded-xl p-3 text-left ${
                      selected ? "ring-2 ring-brand border-brand" : ""
                    }`}
                  >
                    <div className="flex w-full items-start gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.tint}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-ink">
                            {sample.pillLabel}
                          </span>
                          <span className="rounded-full bg-surface-warm px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-ink-subtle border border-line">
                            {meta.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                          {meta.subtitle}
                        </p>
                      </div>
                    </div>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Follow-up Reply slot sits right above Original wording for quick access */}
      {betweenSlot}

      {/* Pinned Evidence Paper Clipping Viewer (after analysis) */}
      {analysis && (
        <section
          className="paper-card rounded-2xl overflow-hidden"
          aria-label="Original client wording with quote highlights"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-warm px-4 py-2.5">
            <h3 className="text-xs font-semibold text-ink">Original wording</h3>
            {activeHighlight ? (
              <button
                type="button"
                onClick={onClearHighlight}
                className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[10.5px] font-semibold text-brand hover:bg-[#fae2db]"
              >
                <span>{activeHighlight.label}</span>
                <X className="h-2.5 w-2.5" />
              </button>
            ) : (
              <span className="text-[11px] text-ink-subtle">
                Click any quote to highlight
              </span>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto p-4 space-y-3">
            {/* Styled Incoming Message Bubble */}
            <div className="rounded-2xl rounded-tl-sm border border-line bg-surface-warm px-3.5 py-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Initial message
              </p>
              <div className="font-mono text-[12px] leading-relaxed text-ink">
                <HighlightedText
                  text={analysis.extractedTranscript || "(Empty)"}
                  span={
                    activeHighlight?.span.source === "original"
                      ? activeHighlight.span
                      : null
                  }
                  status={activeHighlight?.status}
                  targetRef={markRef}
                />
              </div>
            </div>

            {analysis.followUpTranscript && (
              <div className="rounded-2xl rounded-tl-sm border border-confirmed-border bg-confirmed-bg/55 px-3.5 py-3">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-confirmed-fg">
                  Follow-up reply
                </p>
                <div className="font-mono text-[12px] leading-relaxed text-ink">
                  <HighlightedText
                    text={analysis.followUpTranscript}
                    span={
                      activeHighlight?.span.source === "followup"
                        ? activeHighlight.span
                        : null
                    }
                    status={activeHighlight?.status}
                    targetRef={markRef}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
