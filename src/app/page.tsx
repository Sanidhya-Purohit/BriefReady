"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  FileSearch,
  MessageSquareQuote,
} from "lucide-react";
import { AuditTab } from "@/components/AuditTab";
import { BriefTab } from "@/components/BriefTab";
import { DimensionMatrixModal } from "@/components/DimensionMatrixModal";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { HeroPreviewGraphic } from "@/components/HeroPreviewGraphic";
import { ReadinessHeader } from "@/components/ReadinessHeader";
import { ReplyStudioTab } from "@/components/ReplyStudioTab";
import { SourcePane } from "@/components/SourcePane";
import { TopNav } from "@/components/TopNav";
import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/core/dimensionsLibrary";
import { parseSessionBackupJson } from "@/lib/core/exportUtils";
import { buildQuestionsFromAudit } from "@/lib/core/fallbackParser";
import { scrubPii } from "@/lib/core/piiScrubber";
import { buildBriefFieldsFromAudit, calculateReadiness } from "@/lib/core/readiness";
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
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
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
    setTimeout(() => setToastMessage(null), 2800);
  };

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
        // Ignore malformed storage
      } finally {
        if (!cancelled) setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedSession = {
        schemaVersion: 1,
        rawInput,
        piiMasked,
        analysis,
        lastDiff,
        history: history.slice(-12),
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, rawInput, piiMasked, analysis, lastDiff, history]);

  const readiness = useMemo(
    () => (analysis ? calculateReadiness(analysis.auditItems) : null),
    [analysis]
  );

  const pushSnapshot = (reason: string, nextAnalysis: AnalysisResult) => {
    setHistory((prev) => [
      ...prev.slice(-11),
      createSnapshot(prev.length + 1, reason, nextAnalysis),
    ]);
  };

  const handleLoadSample = (sample: SampleRequest) => {
    setRawInput(sample.text);
    setAttachment(null);
    setSelectedSampleId(sample.id);
    setErrorMessage(null);
    setActiveHighlight(null);
    showToast(`Loaded "${sample.pillLabel}" sample`);
  };

  const runAnalysisForText = async (textInput: string, fileAttachment: AnalyzeAttachment | null) => {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setActiveHighlight(null);
    setLastDiff(null);
    setFocusedItemId(null);

    try {
      const textToSend = piiMasked
        ? scrubPii(textInput, maskHandles).scrubbedText
        : textInput;

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          attachment: fileAttachment ?? undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data?.error ?? "Could not review this brief. Please try again.");
        return;
      }

      const result = data as AnalysisResult;
      setAnalysis(result);
      setFollowUpRound(0);
      setFollowUpInput("");
      setActiveTab("audit");
      setHistory([createSnapshot(1, "Initial message", result)]);
    } catch {
      setErrorMessage("Connection issue while reviewing. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = () => {
    void runAnalysisForText(rawInput, attachment);
  };

  const handleOneClickDemo = () => {
    const first = SAMPLE_REQUESTS[0];
    if (!first) return;
    setRawInput(first.text);
    setAttachment(null);
    setSelectedSampleId(first.id);
    void runAnalysisForText(first.text, null);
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
        setErrorMessage(data?.error ?? "Could not read that reply. Please try again.");
        return;
      }

      const updated = data.analysis as AnalysisResult;
      const diff = data.diff as FollowUpDiff;
      setAnalysis(updated);
      setLastDiff(diff);
      setFollowUpRound(nextRound);
      setFollowUpInput("");
      setActiveTab("audit");
      pushSnapshot(`Reply #${nextRound}`, updated);
      showToast(diff.summaryText);
    } catch {
      setErrorMessage("Connection issue while updating brief.");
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

    const target = nextItems.find((i) => i.id === itemId);
    const nextBrief = analysis.briefFields.map((field) => {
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
    pushSnapshot("Manual update", updated);
    showToast("Saved — readiness updated");
  };

  const handleUpdateBriefField = (fieldId: string, newValue: string) => {
    if (!analysis) return;
    const targetField = analysis.briefFields.find((f) => f.id === fieldId);
    const isBlank =
      newValue.trim() === "" ||
      newValue.trim().toLowerCase() === "to be confirmed";

    const nextBrief = analysis.briefFields.map((f) =>
      f.id === fieldId
        ? {
            ...f,
            value: newValue,
            provenance: isBlank ? ("Not Provided" as const) : ("Confirmed (Manual)" as const),
            quoteVerified: !isBlank,
          }
        : f
    );

    const nextItems = targetField?.dimensionId
      ? analysis.auditItems.map((item) =>
          item.dimensionId !== targetField.dimensionId
            ? item
            : {
                ...item,
                status: isBlank ? ("Missing" as const) : ("Confirmed" as const),
                summary: isBlank ? "To be confirmed" : newValue,
                provenance: isBlank
                  ? ("Not Provided" as const)
                  : ("Confirmed (Manual)" as const),
                quoteVerified: !isBlank,
              }
        )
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
          reason: "Added manually.",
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
    showToast(`Restored ${snap.versionLabel}`);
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
    a.download = `briefready-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup saved");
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
      showToast("Brief opened");
    } catch {
      setErrorMessage("That file isn't a valid BriefReady backup.");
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
    setFocusedItemId(null);
    setErrorMessage(null);
    setActiveTab("audit");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast("Desk cleared");
  };

  const showSampleReplyButton =
    selectedSampleId === "sample_web" ||
    (analysis !== null &&
      analysis.detectedDomain === "web_development" &&
      /modern website quickly/i.test(analysis.extractedTranscript));

  const currentStep = !analysis
    ? 1
    : readiness?.gate === "safe_to_quote"
      ? 4
      : activeTab === "reply"
        ? 3
        : 2;

  return (
    <div className="min-h-screen flex flex-col">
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

      {/* Quiet Offline Banner (only shown when actually running offline fallback) */}
      {analysis?.analysisMode === "fallback" && (
        <div className="no-print border-b border-unclear-border bg-unclear-bg">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-4 py-2 text-xs text-[#6b3d00] sm:px-7">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-unclear-fg" aria-hidden="true" />
            <span className="font-semibold">Offline checking mode</span>
            <span className="text-[#8a5205]">
              — Works locally for text. Add a Gemini API key in <code className="font-mono">.env.local</code> for screenshot and PDF reading.
            </span>
          </div>
        </div>
      )}

      <main className="print-container mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-7">
        {/* Bold Editorial Hero Header (shown only before first brief is reviewed) */}
        {!analysis && (
          <div className="no-print mb-7 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2.5">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[42px] leading-[1.08]">
                  Turn messy client messages into clear, ready-to-send briefs.
                </h1>
                <p className="text-[15px] leading-relaxed text-ink-muted">
                  Check what is confirmed, spot vague wording before quoting, and send a calm follow-up note that sounds like you wrote it yourself.
                </p>
              </div>

              {/* Crisp 4-Step Visual Guide */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-[11.5px] font-medium text-ink-muted shadow-xs">
                {["Paste message", "Check gaps", "Send note", "Quote"].map((step, idx) => (
                  <span key={step} className="inline-flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-warm font-mono text-[10px] font-bold text-ink border border-line">
                      {idx + 1}
                    </span>
                    <span className={idx === 0 ? "font-semibold text-ink" : ""}>{step}</span>
                    {idx < 3 && (
                      <ArrowRight className="h-3 w-3 text-ink-subtle/60" aria-hidden="true" />
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Session Slim Step Indicator */}
        {analysis && (
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] shadow-xs">
              {[
                { num: 1, label: "Message" },
                { num: 2, label: "Review gaps" },
                { num: 3, label: "Client note" },
                { num: 4, label: "Ready to quote" },
              ].map((s, idx) => {
                const done = s.num < currentStep;
                const active = s.num === currentStep;
                return (
                  <span key={s.num} className="inline-flex items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold transition ${
                        done
                          ? "bg-confirmed-fg text-white"
                          : active
                            ? "bg-brand text-white"
                            : "bg-surface-warm text-ink-subtle border border-line"
                      }`}
                    >
                      {s.num}
                    </span>
                    <span
                      className={
                        active
                          ? "font-semibold text-ink"
                          : done
                            ? "font-medium text-confirmed-fg"
                            : "text-ink-subtle"
                      }
                    >
                      {s.label}
                    </span>
                    {idx < 3 && (
                      <span className="text-line-strong" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Split-Pane Studio Desk */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT PANE — scrolls independently of the right pane on desktop */}
          <div className="no-print space-y-4 lg:col-span-5 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-92px)] lg:overflow-y-auto lg:pr-1.5 lg:pb-4">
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
              selectedSampleId={selectedSampleId}
              betweenSlot={
                analysis ? (
                  <FollowUpPanel
                    followUpInput={followUpInput}
                    onFollowUpInputChange={setFollowUpInput}
                    isResolving={isResolving}
                    onResolve={handleResolveFollowUp}
                    lastDiff={lastDiff}
                    showSampleReplyButton={showSampleReplyButton}
                  />
                ) : null
              }
            />
          </div>

          {/* RIGHT PANE */}
          <div className="print-container space-y-4 lg:col-span-7">
            {!analysis || !readiness ? (
              <HeroPreviewGraphic onStartDemo={handleOneClickDemo} />
            ) : (
              <>
                {/* Executive Studio Print Header */}
                <div className="print-only border-b-2 border-ink pb-4 mb-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                        Project Brief &amp; Scope Summary
                      </p>
                      <h1 className="font-display mt-1 text-3xl font-semibold text-ink">
                        {analysis.projectTitle}
                      </h1>
                    </div>
                    <div className="text-right text-xs text-ink-muted">
                      <p className="font-semibold text-ink">{analysis.detectedDomainLabel}</p>
                      <p>{new Date(analysis.analyzedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                <div className="no-print">
                  <ReadinessHeader
                    analysis={analysis}
                    readiness={readiness}
                    history={history}
                    onOpenMatrix={() => setMatrixOpen(true)}
                    onJumpToItem={(item) => {
                      setActiveTab("audit");
                      setFocusedItemId(item.id);
                      if (item.quoteSpan) {
                        setActiveHighlight({
                          span: item.quoteSpan,
                          label: item.dimension,
                          status: item.status,
                        });
                      }
                      setTimeout(() => setFocusedItemId(null), 1800);
                    }}
                  />
                </div>

                {/* Pill Workspace Tabs */}
                <div
                  className="no-print paper-card flex items-center gap-1 rounded-full p-1"
                  role="tablist"
                  aria-label="Workspace sections"
                >
                  {[
                    {
                      key: "audit" as const,
                      label: "Review",
                      badge: `${analysis.auditItems.length}`,
                      icon: FileSearch,
                    },
                    {
                      key: "brief" as const,
                      label: "Brief & PDF",
                      badge: `${analysis.deliverablesChecklist.length}`,
                      icon: ClipboardCheck,
                    },
                    {
                      key: "reply" as const,
                      label: "Client note",
                      badge: `${Math.min(analysis.clientQuestions.filter((q) => q.includeInReply).length, 5)}`,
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
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? "bg-ink text-surface shadow-xs"
                            : "text-ink-muted hover:bg-surface-warm hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{tab.label}</span>
                        <span
                          className={`hidden sm:inline rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                            active
                              ? "bg-white/15 text-white"
                              : "bg-surface-warm text-ink-subtle"
                          }`}
                        >
                          {tab.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className={activeTab === "audit" ? "block" : "hidden"}>
                  <AuditTab
                    items={analysis.auditItems}
                    focusedItemId={focusedItemId}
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

                <div className={activeTab === "brief" ? "block" : "hidden print-only"}>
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

      <footer className="no-print border-t border-line bg-surface/60 py-3.5">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11.5px] text-ink-subtle sm:px-7">
          <span>BriefReady · Saves privately in your browser</span>
          <span>No accounts, no database, no guesswork</span>
        </div>
      </footer>

      {analysis && (
        <DimensionMatrixModal
          open={matrixOpen}
          onClose={() => setMatrixOpen(false)}
          analysis={analysis}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-surface shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
