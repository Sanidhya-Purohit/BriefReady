"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  Info,
  MessageSquareQuote,
  Scale,
  ShieldCheck,
  Sparkles,
  FileSearch,
  AlertTriangle,
} from "lucide-react";
import { AuditTab } from "@/components/AuditTab";
import { BriefTab } from "@/components/BriefTab";
import { DimensionMatrixModal } from "@/components/DimensionMatrixModal";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { ReadinessHeader } from "@/components/ReadinessHeader";
import { ReplyStudioTab } from "@/components/ReplyStudioTab";
import { SourcePane } from "@/components/SourcePane";
import { TopNav } from "@/components/TopNav";
import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/core/dimensionsLibrary";
import { parseSessionBackupJson } from "@/lib/core/exportUtils";
import { scrubPii } from "@/lib/core/piiScrubber";
import { buildBriefFieldsFromAudit, calculateReadiness } from "@/lib/core/readiness";
import { buildQuestionsFromAudit } from "@/lib/core/fallbackParser";
import {
  PersistedSessionSchema,
  type AnalysisResult,
  type AnalyzeAttachment,
  type AuditItem,
  type FollowUpDiff,
  type PersistedSession,
  type QuoteSpan,
  type SessionSnapshot,
} from "@/lib/core/schema";

const STORAGE_KEY = "briefready_session_v1";

type WorkspaceTab = "audit" | "brief" | "reply";

function createSnapshot(
  versionIndex: number,
  reason: string,
  analysis: AnalysisResult
): SessionSnapshot {
  return {
    id: `snap_${Date.now()}_${versionIndex}`,
    versionLabel: `v${versionIndex}`,
    reason,
    timestamp: new Date().toISOString(),
    score: calculateReadiness(analysis.auditItems).score,
    analysis,
  };
}

export default function BriefReadyPage() {
  const [hydrated, setHydrated] = useState(false);
  const [serverMode, setServerMode] = useState<"gemini" | "fallback" | "checking">("checking");
  const [serverModel, setServerModel] = useState("local-deterministic-v1");

  const [rawInput, setRawInput] = useState("");
  const [piiMasked, setPiiMasked] = useState(true);
  const [maskHandles, setMaskHandles] = useState(false);
  const [attachment, setAttachment] = useState<AnalyzeAttachment | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [followUpInput, setFollowUpInput] = useState("");
  const [lastDiff, setLastDiff] = useState<FollowUpDiff | null>(null);
  const [history, setHistory] = useState<SessionSnapshot[]>([]);
  const [followUpRound, setFollowUpRound] = useState(0);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("audit");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeHighlight, setActiveHighlight] = useState<{
    span: QuoteSpan;
    label: string;
    status: "Confirmed" | "Unclear" | "Missing";
  } | null>(null);
  const [matrixOpen, setMatrixOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Probe server mode (gemini vs fallback) without exposing any secrets
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { mode?: string; model?: string }) => {
        if (cancelled) return;
        setServerMode(data.mode === "gemini" ? "gemini" : "fallback");
        if (typeof data.model === "string") setServerModel(data.model);
      })
      .catch(() => {
        if (!cancelled) setServerMode("fallback");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Rehydrate persisted localStorage session safely with Zod validation after mount
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = PersistedSessionSchema.safeParse(JSON.parse(saved));
          if (parsed.success) {
            setRawInput(parsed.data.rawInput);
            setPiiMasked(parsed.data.piiMasked);
            setAnalysis(parsed.data.analysis);
            setLastDiff(parsed.data.lastDiff);
            setHistory(parsed.data.history);
          } else {
            window.localStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch {
        // Ignore malformed storage and start clean
      } finally {
        if (!cancelled) setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedSession = {
        schemaVersion: 1,
        rawInput,
        piiMasked,
        analysis,
        lastDiff,
        history: history.slice(-12), // cap snapshots for storage hygiene
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded — ignore gracefully
    }
  }, [hydrated, rawInput, piiMasked, analysis, lastDiff, history]);

  const readiness = useMemo(
    () => (analysis ? calculateReadiness(analysis.auditItems) : null),
    [analysis]
  );

  const pushSnapshot = (reason: string, nextAnalysis: AnalysisResult) => {
    setHistory((prev) => [...prev.slice(-11), createSnapshot(prev.length + 1, reason, nextAnalysis)]);
  };

  const handleLoadSample = (sample: SampleRequest) => {
    setRawInput(sample.text);
    setAttachment(null);
    setSelectedSampleId(sample.id);
    setErrorMessage(null);
    setActiveHighlight(null);
    showToast(`Loaded "${sample.title}"`);
  };

  const handleAnalyze = async () => {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setActiveHighlight(null);
    setLastDiff(null);

    try {
      const textToSend = piiMasked
        ? scrubPii(rawInput, maskHandles).scrubbedText
        : rawInput;

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          attachment: attachment ?? undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data?.error ?? "Analysis failed. Please try again.");
        return;
      }

      const result = data as AnalysisResult;
      setAnalysis(result);
      setFollowUpRound(0);
      setFollowUpInput("");
      setActiveTab("audit");
      setHistory([createSnapshot(1, "Initial Request", result)]);
    } catch {
      setErrorMessage("Network error while analyzing request. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResolveFollowUp = async () => {
    if (!analysis || !followUpInput.trim()) return;
    setErrorMessage(null);
    setIsResolving(true);

    const nextRound = followUpRound + 1;
    try {
      const textToSend = piiMasked
        ? scrubPii(followUpInput, maskHandles).scrubbedText
        : followUpInput;

      const response = await fetch("/api/resolve-followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentAnalysis: analysis,
          followUpText: textToSend,
          roundNumber: nextRound,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data?.error ?? "Could not resolve follow-up reply.");
        return;
      }

      const updated = data.analysis as AnalysisResult;
      const diff = data.diff as FollowUpDiff;
      setAnalysis(updated);
      setLastDiff(diff);
      setFollowUpRound(nextRound);
      setFollowUpInput("");
      setActiveTab("audit");
      pushSnapshot(`Follow-Up #${nextRound}`, updated);
      showToast(diff.summaryText);
    } catch {
      setErrorMessage("Network error while resolving follow-up.");
    } finally {
      setIsResolving(false);
    }
  };

  const handleResolveManually = (itemId: string, confirmedSummary: string) => {
    if (!analysis) return;
    const nextItems: AuditItem[] = analysis.auditItems.map((item) =>
      item.id === itemId
        ? {
            ...item,
            status: "Confirmed",
            summary: confirmedSummary,
            provenance: "Confirmed (Manual)",
            quoteVerified: true,
            riskExplanation: "",
          }
        : item
    );

    const nextBrief = analysis.briefFields.map((field) => {
      const target = nextItems.find((i) => i.id === itemId);
      if (target && field.dimensionId === target.dimensionId) {
        return {
          ...field,
          value: confirmedSummary,
          provenance: "Confirmed (Manual)" as const,
          quoteVerified: true,
        };
      }
      return field;
    });

    const updated: AnalysisResult = {
      ...analysis,
      auditItems: nextItems,
      briefFields: nextBrief,
      clientQuestions: buildQuestionsFromAudit(nextItems),
    };
    setAnalysis(updated);
    pushSnapshot("Manual Confirmation", updated);
    showToast("Marked Confirmed (Manual) — Readiness updated");
  };

  const handleUpdateBriefField = (fieldId: string, newValue: string) => {
    if (!analysis) return;
    const targetField = analysis.briefFields.find((f) => f.id === fieldId);
    const nextBrief = analysis.briefFields.map((f) =>
      f.id === fieldId
        ? {
            ...f,
            value: newValue,
            provenance:
              newValue.trim().toLowerCase() === "to be confirmed" ||
              newValue.trim() === ""
                ? ("Not Provided" as const)
                : ("Confirmed (Manual)" as const),
            quoteVerified: newValue.trim().toLowerCase() !== "to be confirmed" && newValue.trim() !== "",
          }
        : f
    );

    // Mirror inline brief edits into corresponding Audit item for score consistency
    const nextItems = targetField?.dimensionId
      ? analysis.auditItems.map((item) => {
          if (item.dimensionId !== targetField.dimensionId) return item;
          const isTbc =
            newValue.trim() === "" ||
            newValue.trim().toLowerCase() === "to be confirmed";
          return {
            ...item,
            status: isTbc ? ("Missing" as const) : ("Confirmed" as const),
            summary: isTbc ? "To be confirmed" : newValue,
            provenance: isTbc
              ? ("Not Provided" as const)
              : ("Confirmed (Manual)" as const),
            quoteVerified: !isTbc,
          };
        })
      : analysis.auditItems;

    setAnalysis({
      ...analysis,
      briefFields: nextBrief,
      auditItems: nextItems,
      clientQuestions: buildQuestionsFromAudit(nextItems),
    });
  };

  const handleToggleDeliverable = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      deliverablesChecklist: analysis.deliverablesChecklist.map((d) =>
        d.id === id ? { ...d, checked: !d.checked } : d
      ),
    });
  };

  const handleAddDeliverable = (text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      deliverablesChecklist: [
        ...analysis.deliverablesChecklist,
        {
          id: `del_manual_${Date.now()}`,
          text,
          confirmed: true,
          checked: false,
          provenance: "Confirmed (Manual)",
        },
      ],
    });
  };

  const handleUpdateDeliverable = (id: string, text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      deliverablesChecklist: analysis.deliverablesChecklist.map((d) =>
        d.id === id ? { ...d, text } : d
      ),
    });
  };

  const handleDeleteDeliverable = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      deliverablesChecklist: analysis.deliverablesChecklist.filter((d) => d.id !== id),
    });
  };

  const handleToggleOutOfScope = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      outOfScopeShield: analysis.outOfScopeShield.map((o) =>
        o.id === id ? { ...o, enabled: !o.enabled } : o
      ),
    });
  };

  const handleAddOutOfScope = (text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      outOfScopeShield: [
        ...analysis.outOfScopeShield,
        {
          id: `oos_manual_${Date.now()}`,
          text,
          enabled: true,
          reason: "Added manually to protect scope boundary.",
        },
      ],
    });
  };

  const handleUpdateOutOfScope = (id: string, text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      outOfScopeShield: analysis.outOfScopeShield.map((o) =>
        o.id === id ? { ...o, text } : o
      ),
    });
  };

  const handleToggleQuestion = (questionId: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      clientQuestions: analysis.clientQuestions.map((q) =>
        q.id === questionId ? { ...q, includeInReply: !q.includeInReply } : q
      ),
    });
  };

  const handleRestoreSnapshot = (snap: SessionSnapshot) => {
    setAnalysis({
      ...snap.analysis,
      briefFields: buildBriefFieldsFromAudit(
        snap.analysis.auditItems,
        snap.analysis.briefFields
      ),
    });
    setActiveHighlight(null);
    showToast(`Restored ${snap.versionLabel} (${snap.reason})`);
  };

  const handleExportJson = () => {
    const payload: PersistedSession = {
      schemaVersion: 1,
      rawInput,
      piiMasked,
      analysis,
      lastDiff,
      history,
      savedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-session-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Session backup downloaded");
  };

  const handleImportJson = (raw: string) => {
    try {
      const session = parseSessionBackupJson(raw);
      setRawInput(session.rawInput);
      setPiiMasked(session.piiMasked);
      setAnalysis(session.analysis);
      setLastDiff(session.lastDiff);
      setHistory(session.history);
      setActiveHighlight(null);
      setErrorMessage(null);
      showToast("Session backup restored");
    } catch {
      setErrorMessage("Invalid BriefReady .json backup file.");
    }
  };

  const handleReset = () => {
    setRawInput("");
    setAttachment(null);
    setSelectedSampleId(null);
    setAnalysis(null);
    setFollowUpInput("");
    setLastDiff(null);
    setHistory([]);
    setFollowUpRound(0);
    setActiveHighlight(null);
    setErrorMessage(null);
    setActiveTab("audit");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast("Session cleared");
  };

  const showSampleReplyButton =
    selectedSampleId === "sample_web" ||
    (analysis !== null &&
      analysis.detectedDomain === "web_development" &&
      /modern website quickly/i.test(analysis.extractedTranscript));

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopNav
        serverMode={serverMode}
        serverModel={serverModel}
        activeMode={analysis?.analysisMode ?? null}
        hasSession={Boolean(analysis || rawInput.trim())}
        history={history}
        onRestoreSnapshot={handleRestoreSnapshot}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onReset={handleReset}
      />

      {/* Top Fallback Notice Banner */}
      {analysis?.analysisMode === "fallback" && (
        <div className="no-print border-b border-unclear-border bg-unclear-bg">
          <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-2 px-4 py-2 text-xs text-amber-950 sm:px-6">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-unclear-fg" aria-hidden="true" />
            <span className="font-semibold">
              Running in Local Deterministic Fallback Mode
            </span>
            <span className="text-amber-800">
              — {analysis.fallbackReason ?? "Set GEMINI_API_KEY in .env.local to enable live Gemini multimodal analysis."}
            </span>
          </div>
        </div>
      )}

      {/* Main Split-Pane Workspace */}
      <main className="print-container mx-auto w-full max-w-[1480px] flex-1 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* LEFT PANE (40% ~ 5 cols): Source + Pinned Evidence + Round-Trip Follow-Up */}
          <div className="no-print space-y-4 lg:col-span-5 lg:sticky lg:top-[76px]">
            <SourcePane
              rawInput={rawInput}
              onRawInputChange={setRawInput}
              piiMasked={piiMasked}
              onPiiMaskedChange={setPiiMasked}
              maskHandles={maskHandles}
              onMaskHandlesChange={setMaskHandles}
              attachment={attachment}
              onAttachmentChange={setAttachment}
              isAnalyzing={isAnalyzing}
              onAnalyze={handleAnalyze}
              analysis={analysis}
              activeHighlight={activeHighlight}
              onClearHighlight={() => setActiveHighlight(null)}
              onLoadSample={handleLoadSample}
              errorMessage={errorMessage}
            />

            {analysis && (
              <FollowUpPanel
                followUpInput={followUpInput}
                onFollowUpInputChange={setFollowUpInput}
                isResolving={isResolving}
                onResolve={handleResolveFollowUp}
                lastDiff={lastDiff}
                showSampleReplyButton={showSampleReplyButton}
              />
            )}
          </div>

          {/* RIGHT PANE (60% ~ 7 cols): Readiness Header + Tabbed Workspace */}
          <div className="print-container space-y-4 lg:col-span-7">
            {!analysis || !readiness ? (
              <section className="rounded-xl border border-line bg-surface p-6 sm:p-10 space-y-7">
                <div className="max-w-xl space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cobalt/25 bg-cobalt-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Zero-Assumption Scoping Engine
                  </span>
                  <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px] leading-tight">
                    Stop quoting on silent assumptions.
                  </h1>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    Paste a vague email, WhatsApp dump, screenshot, PDF, or DOCX on the left.
                    BriefReady verifies every claim with exact verbatim quotes, flags vague
                    words, marks missing decisions{" "}
                    <span className="font-mono font-medium text-missing-fg">
                      &ldquo;To be confirmed&rdquo;
                    </span>
                    , and drafts a fast A/B/C client reply.
                  </p>
                </div>

                {/* 3 Named Pillars */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      icon: FileSearch,
                      title: "Verbatim Quote Verifier",
                      desc: "Every confirmed claim is substring-checked deterministically with click-to-highlight offsets.",
                    },
                    {
                      icon: Scale,
                      title: "Adaptive 39-Dim Matrix",
                      desc: "Auto-detects Web, Design, Video, Mobile, or Copy/Auto and prunes irrelevant checks.",
                    },
                    {
                      icon: MessageSquareQuote,
                      title: "Round-Trip Resolver",
                      desc: "Paste the client's reply to jump readiness scores live without losing manual edits.",
                    },
                  ].map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <div
                        key={feat.title}
                        className="rounded-lg border border-line bg-canvas p-4 space-y-1.5"
                      >
                        <Icon className="h-4 w-4 text-cobalt" aria-hidden="true" />
                        <h2 className="text-xs font-semibold text-ink">{feat.title}</h2>
                        <p className="text-[11.5px] leading-relaxed text-ink-muted">
                          {feat.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Demo Shortcut */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong bg-canvas/60 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <Info className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
                    <span>
                      Try Sample #1 (&ldquo;modern website quickly&rdquo;) to test the full{" "}
                      <span className="font-mono font-semibold text-ink">
                        Do Not Quote → Safe to Quote
                      </span>{" "}
                      round-trip flow.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const first = SAMPLE_REQUESTS[0];
                      if (first) handleLoadSample(first);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Load Sample #1
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* Print Header (visible only when printing PDF) */}
                <div className="print-only border-b border-ink pb-3 mb-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-ink-subtle">
                    BriefReady · Zero-Assumption Project Brief
                  </p>
                  <h1 className="text-2xl font-bold text-ink mt-1">
                    {analysis.projectTitle}
                  </h1>
                  <p className="text-xs text-ink-muted mt-1">
                    Domain: {analysis.detectedDomainLabel} · Scope Readiness:{" "}
                    {readiness.score}% ({readiness.gateLabel}) · Generated:{" "}
                    {new Date(analysis.analyzedAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="no-print">
                  <ReadinessHeader
                    analysis={analysis}
                    readiness={readiness}
                    onOpenMatrix={() => setMatrixOpen(true)}
                  />
                </div>

                {/* Tab Bar */}
                <div
                  className="no-print flex items-center gap-1 rounded-xl border border-line bg-surface p-1"
                  role="tablist"
                  aria-label="Workspace tabs"
                >
                  {[
                    {
                      key: "audit" as const,
                      label: "Audit",
                      badge: `${analysis.auditItems.length}`,
                      icon: FileSearch,
                    },
                    {
                      key: "brief" as const,
                      label: "Editable Brief & Checklist",
                      badge: `${analysis.deliverablesChecklist.length}`,
                      icon: ClipboardCheck,
                    },
                    {
                      key: "reply" as const,
                      label: "Client Reply Studio",
                      badge: `${analysis.clientQuestions.length}`,
                      icon: MessageSquareQuote,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.key)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                          active
                            ? "bg-ink text-white shadow-sm"
                            : "text-ink-muted hover:bg-canvas hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{tab.label}</span>
                        <span
                          className={`hidden sm:inline rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            active
                              ? "bg-white/15 text-white"
                              : "bg-canvas text-ink-subtle"
                          }`}
                        >
                          {tab.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Tab Content */}
                <div className={activeTab === "audit" ? "block" : "hidden"}>
                  <AuditTab
                    items={analysis.auditItems}
                    onHighlightQuote={(item, span) => {
                      setActiveHighlight({
                        span,
                        label: item.dimension,
                        status: item.status,
                      });
                    }}
                    onResolveManually={handleResolveManually}
                  />
                </div>

                <div className={activeTab === "brief" ? "block print-only-force" : "hidden print-only"}>
                  <BriefTab
                    analysis={analysis}
                    onUpdateBriefField={handleUpdateBriefField}
                    onToggleDeliverable={handleToggleDeliverable}
                    onAddDeliverable={handleAddDeliverable}
                    onUpdateDeliverable={handleUpdateDeliverable}
                    onDeleteDeliverable={handleDeleteDeliverable}
                    onToggleOutOfScope={handleToggleOutOfScope}
                    onAddOutOfScope={handleAddOutOfScope}
                    onUpdateOutOfScope={handleUpdateOutOfScope}
                  />
                </div>

                <div className={activeTab === "reply" ? "block no-print" : "hidden"}>
                  <ReplyStudioTab
                    analysis={analysis}
                    onToggleQuestion={handleToggleQuestion}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-line bg-surface/60 py-3">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-ink-subtle sm:px-6">
          <span>
            BriefReady — Stateless backend + browser <span className="font-mono">localStorage</span> auto-save. Zero database, zero login.
          </span>
          <span className="font-mono">
            Evidence-backed · Verbatim verified · Zero assumptions
          </span>
        </div>
      </footer>

      {/* Dimension Matrix Modal */}
      {analysis && (
        <DimensionMatrixModal
          open={matrixOpen}
          onClose={() => setMatrixOpen(false)}
          analysis={analysis}
        />
      )}

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-ink/10 bg-ink px-3.5 py-2 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
