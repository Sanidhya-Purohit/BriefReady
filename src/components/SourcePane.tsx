"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  ScanEye,
  Shield,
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
  activeHighlight: { span: QuoteSpan; label: string; status: "Confirmed" | "Unclear" | "Missing" } | null;
  onClearHighlight: () => void;
  onLoadSample: (sample: SampleRequest) => void;
  errorMessage: string | null;
}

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

  const markStyle =
    status === "Unclear"
      ? "bg-amber-200/80 text-amber-950 ring-2 ring-amber-400"
      : "bg-emerald-200/80 text-emerald-950 ring-2 ring-emerald-500";

  return (
    <span className="whitespace-pre-wrap">
      {before}
      <mark
        ref={targetRef}
        className={`highlight-pulse rounded-[3px] px-0.5 font-semibold ${markStyle}`}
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
        `Cleaned ${res.removedArtifacts} timestamp/thread ${res.removedArtifacts === 1 ? "marker" : "markers"}.`
      );
      setTimeout(() => setCleanNotice(null), 3500);
    } else {
      setCleanNotice("No WhatsApp/Slack timestamps detected.");
      setTimeout(() => setCleanNotice(null), 2500);
    }
  };

  const processFile = async (file: File) => {
    setFileError(null);
    setFileStatus(null);

    if (file.size > MAX_FILE_BYTES) {
      setFileError("File exceeds 5MB limit. Please compress or paste text directly.");
      return;
    }

    const lower = file.name.toLowerCase();

    // Plain text / Markdown -> client-side read
    if (lower.endsWith(".txt") || lower.endsWith(".md") || file.type === "text/plain") {
      try {
        const content = await file.text();
        onRawInputChange(content.slice(0, MAX_TEXT_CHARS));
        onAttachmentChange(null);
        setFileStatus(`Loaded text from ${file.name}`);
      } catch {
        setFileError("Could not read text file.");
      }
      return;
    }

    // DOCX -> lazy-load mammoth strictly on client when needed
    if (lower.endsWith(".docx")) {
      setFileStatus(`Extracting text from ${file.name}...`);
      try {
        const mammoth = await import("mammoth");
        const buffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: buffer });
        onRawInputChange(result.value.trim().slice(0, MAX_TEXT_CHARS));
        onAttachmentChange(null);
        setFileStatus(`Extracted ${result.value.trim().length} chars from ${file.name}`);
      } catch {
        setFileError("Could not parse .docx file. Try saving as PDF or pasting text.");
        setFileStatus(null);
      }
      return;
    }

    // Native Gemini multimodal files: PNG, JPG, WEBP, PDF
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
      setFileError("Supported files: PNG, JPG, WEBP, PDF, DOCX, TXT, or MD.");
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
      setFileStatus(`Attached ${file.name} (${Math.round(file.size / 1024)} KB)`);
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
      {/* Input Composer Card */}
      <section
        className={`rounded-xl border bg-surface transition ${
          isDragging ? "border-cobalt ring-2 ring-cobalt/20" : "border-line"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-label="Client Request Input"
      >
        {/* Header + Sample Pills */}
        <div className="border-b border-line px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Client Request Source
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-ink-subtle">Samples:</span>
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onLoadSample(sample)}
                  className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted transition hover:border-cobalt/40 hover:bg-cobalt-soft hover:text-cobalt"
                  title={sample.title}
                >
                  {sample.pillLabel}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Textarea */}
        <div className="p-4 space-y-3">
          <div className="relative">
            <label htmlFor="client-request-input" className="sr-only">
              Paste raw client request message
            </label>
            <textarea
              id="client-request-input"
              value={rawInput}
              onChange={(e) => onRawInputChange(e.target.value.slice(0, MAX_TEXT_CHARS))}
              placeholder="Paste a messy WhatsApp dump, email thread, or project request — or drop a screenshot / PDF / DOCX here..."
              rows={analysis ? 4 : 7}
              className="w-full resize-y rounded-lg border border-line bg-canvas/70 px-3 py-2.5 font-mono text-[12.5px] leading-relaxed text-ink placeholder:text-ink-subtle/70 focus:border-cobalt focus:bg-surface focus:outline-none"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg border-2 border-dashed border-cobalt bg-cobalt-soft/90 text-xs font-semibold text-cobalt">
                Drop PNG, JPG, WEBP, PDF, DOCX, TXT, or MD
              </div>
            )}
          </div>

          {/* Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCleanTimestamps}
                disabled={rawInput.trim().length === 0}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 font-medium text-ink-muted transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Wand2 className="h-3 w-3" aria-hidden="true" />
                Clean Chat Timestamps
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
                aria-label="Upload screenshot, PDF, DOCX, or text file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
              >
                <Paperclip className="h-3 w-3" aria-hidden="true" />
                Attach File
              </button>
            </div>

            <span className="font-mono text-[10px] text-ink-subtle">
              {rawInput.length.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()}
            </span>
          </div>

          {/* Notices / Attached File */}
          {cleanNotice && (
            <p className="text-[11px] font-medium text-cobalt" role="status">
              {cleanNotice}
            </p>
          )}
          {fileStatus && !fileError && (
            <p className="text-[11px] font-medium text-confirmed-fg" role="status">
              {fileStatus}
            </p>
          )}
          {fileError && (
            <p className="text-[11px] font-medium text-missing-fg" role="alert">
              {fileError}
            </p>
          )}
          {attachment && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-cobalt/30 bg-cobalt-soft px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {attachment.mimeType === "application/pdf" ? (
                  <FileText className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
                )}
                <span className="truncate font-medium text-ink">{attachment.name}</span>
                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle border border-line">
                  {attachment.mimeType.split("/")[1]?.toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAttachmentChange(null);
                  setFileStatus(null);
                }}
                className="rounded p-0.5 text-ink-subtle hover:bg-white hover:text-ink"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* PII Masking Bar + Analyze CTA */}
          <div className="flex flex-col gap-2.5 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={piiMasked}
                  onChange={(e) => onPiiMaskedChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-line-strong text-cobalt focus:ring-cobalt"
                />
                <Shield className="h-3.5 w-3.5 text-confirmed-fg" aria-hidden="true" />
                <span>Mask PII locally before AI</span>
              </label>

              {piiMasked && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-5 text-[11px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-ink-subtle">
                    <input
                      type="checkbox"
                      checked={maskHandles}
                      onChange={(e) => onMaskHandlesChange(e.target.checked)}
                      className="h-3 w-3 rounded border-line-strong text-cobalt"
                    />
                    <span>Include @handles</span>
                  </label>
                  <span
                    className={`font-mono ${
                      piiPreview && piiPreview.redactedCount > 0
                        ? "font-semibold text-confirmed-fg"
                        : "text-ink-subtle"
                    }`}
                  >
                    {piiPreview && piiPreview.redactedCount > 0
                      ? `${piiPreview.redactedCount} PII ${
                          piiPreview.redactedCount === 1 ? "item" : "items"
                        } masked locally`
                      : "0 PII items detected"}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onAnalyze}
              disabled={!canAnalyze}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {analysis ? "Re-Analyze" : "Analyze Request"}
                </>
              )}
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-missing-border bg-missing-bg px-3 py-2 text-xs text-missing-fg"
            >
              {errorMessage}
            </div>
          )}
        </div>
      </section>

      {/* Pinned Evidence Source Viewer (with interactive verbatim span highlights) */}
      {analysis && (
        <section
          className="rounded-xl border border-line bg-surface"
          aria-label="Pinned Client Evidence Transcript"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <ScanEye className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
              <h3 className="text-xs font-semibold text-ink">
                Pinned Evidence Source
              </h3>
            </div>
            {activeHighlight ? (
              <button
                type="button"
                onClick={onClearHighlight}
                className="inline-flex items-center gap-1 rounded bg-cobalt-soft px-2 py-0.5 font-mono text-[10px] font-medium text-cobalt hover:bg-blue-100"
              >
                <span>Highlighting: {activeHighlight.label}</span>
                <X className="h-2.5 w-2.5" />
              </button>
            ) : (
              <span className="text-[11px] text-ink-subtle">
                Click any quote chip to highlight
              </span>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto px-4 py-3 space-y-3">
            <div>
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Original Request
              </p>
              <div className="rounded-lg border border-line bg-canvas p-3 font-mono text-[12px] leading-relaxed text-ink">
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
              <div>
                <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-confirmed-fg">
                  Client Follow-Up Reply
                </p>
                <div className="rounded-lg border border-confirmed-border bg-confirmed-bg/40 p-3 font-mono text-[12px] leading-relaxed text-ink">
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
