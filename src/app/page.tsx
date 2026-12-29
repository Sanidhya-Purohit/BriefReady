"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  FileSearch,
  MessageSquareQuote,
  UserRound,
} from "lucide-react";
import { AuditTab } from "@/components/AuditTab";
import { BriefTab } from "@/components/BriefTab";
import { DimensionMatrixModal } from "@/components/DimensionMatrixModal";
import { FollowUpPanel } from "@/components/FollowUpPanel";
import { HeroPreviewGraphic } from "@/components/HeroPreviewGraphic";
import { ProjectDrawer } from "@/components/ProjectDrawer";
import { ProjectsOverview } from "@/components/ProjectsOverview";
import { ReadinessHeader } from "@/components/ReadinessHeader";
import { ReplyStudioTab } from "@/components/ReplyStudioTab";
import { SourcePane } from "@/components/SourcePane";
import { TopNav } from "@/components/TopNav";
import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/core/dimensionsLibrary";
import { buildQuestionsFromAudit } from "@/lib/core/fallbackParser";
import { scrubPii } from "@/lib/core/piiScrubber";
import { buildBriefFieldsFromAudit, calculateReadiness } from "@/lib/core/readiness";
import {
  WORKSPACE_STORAGE_KEY,
  createEmptyProject,
  createInitialWorkspace,
  duplicateProject,
  getProjectDisplayTitle,
  isProjectMeaningful,
  loadWorkspaceFromStorage,
  parseAnyBackupJson,
} from "@/lib/core/workspace";
import type {
  AnalysisResult,
  AnalyzeAttachment,
  AuditItem,
  FollowUpDiff,
  ProjectRecord,
  QuoteSpan,
  SessionSnapshot,
  WorkspaceState,
  WorkspaceTab,
} from "@/lib/core/schema";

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

  const [workspace, setWorkspace] = useState<WorkspaceState>(() => createInitialWorkspace());
  const [viewMode, setViewMode] = useState<"workspace" | "overview">("workspace");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Ephemeral UI state tied to the active view
  const [attachment, setAttachment] = useState<AnalyzeAttachment | null>(null);
  const [followUpInput, setFollowUpInput] = useState("");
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

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  }, []);

  // Probe server mode without exposing any secrets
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

  // Load workspace from localStorage with automatic v1 -> v2 migration
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const loaded = loadWorkspaceFromStorage(window.localStorage);
      setWorkspace(loaded);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-save full multi-project workspace to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Storage quota full — ignore gracefully
    }
  }, [hydrated, workspace]);

  // Global Ctrl+K / Cmd+K quick project switcher
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeProject = useMemo(
    () =>
      workspace.projects.find((p) => p.id === workspace.activeProjectId) ??
      workspace.projects[0] ??
      createEmptyProject(),
    [workspace]
  );

  const activeProjectCount = useMemo(
    () => workspace.projects.filter((p) => !p.archived).length,
    [workspace.projects]
  );

  const readiness = useMemo(
    () =>
      activeProject.analysis
        ? calculateReadiness(activeProject.analysis.auditItems)
        : null,
    [activeProject.analysis]
  );

  const updateProjectById = useCallback(
    (
      projectId: string,
      updater: (project: ProjectRecord) => ProjectRecord,
      touchTimestamp = true
    ) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        savedAt: now,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          const next = updater(p);
          return touchTimestamp ? { ...next, updatedAt: now } : next;
        }),
      }));
    },
    []
  );

  const updateActiveProject = useCallback(
    (updater: (project: ProjectRecord) => ProjectRecord, touchTimestamp = true) => {
      updateProjectById(activeProject.id, updater, touchTimestamp);
    },
    [activeProject.id, updateProjectById]
  );

  const resetEphemeralUi = () => {
    setAttachment(null);
    setFollowUpInput("");
    setActiveHighlight(null);
    setFocusedItemId(null);
    setErrorMessage(null);
    setMatrixOpen(false);
  };

  const handleSelectProject = (projectId: string) => {
    setWorkspace((prev) => ({ ...prev, activeProjectId: projectId }));
    setViewMode("workspace");
    resetEphemeralUi();
  };

  const handleNewProject = () => {
    // Reuse current project if it's already completely empty
    if (!isProjectMeaningful(activeProject) && !activeProject.archived) {
      setViewMode("workspace");
      resetEphemeralUi();
      showToast("Ready for a new brief");
      return;
    }

    const fresh = createEmptyProject();
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      schemaVersion: 2,
      activeProjectId: fresh.id,
      projects: [fresh, ...prev.projects],
      savedAt: now,
    }));
    setViewMode("workspace");
    resetEphemeralUi();
    showToast("New project created");
  };

  const handleDuplicateProject = (projectId: string) => {
    const target = workspace.projects.find((p) => p.id === projectId);
    if (!target) return;
    const copy = duplicateProject(target);
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: copy.id,
      projects: [copy, ...prev.projects],
      savedAt: copy.updatedAt,
    }));
    showToast("Project duplicated");
  };

  const handleTogglePin = (projectId: string) => {
    updateProjectById(projectId, (p) => ({ ...p, pinned: !p.pinned }), false);
  };

  const handleToggleArchive = (projectId: string) => {
    const target = workspace.projects.find((p) => p.id === projectId);
    if (!target) return;
    const nextArchived = !target.archived;
    updateProjectById(projectId, (p) => ({ ...p, archived: nextArchived }), true);
    showToast(nextArchived ? "Project archived" : "Project restored");
  };

  const handleRenameProject = (projectId: string, name: string, clientName: string) => {
    updateProjectById(projectId, (p) => ({ ...p, name, clientName }), true);
    showToast("Project updated");
  };

  const handleDeleteProject = (projectId: string) => {
    setWorkspace((prev) => {
      const remaining = prev.projects.filter((p) => p.id !== projectId);
      if (remaining.length === 0) {
        const fresh = createEmptyProject();
        return {
          schemaVersion: 2,
          activeProjectId: fresh.id,
          projects: [fresh],
          savedAt: new Date().toISOString(),
        };
      }
      const nextActive =
        prev.activeProjectId === projectId
          ? (remaining.find((p) => !p.archived)?.id ?? remaining[0]?.id ?? "")
          : prev.activeProjectId;
      return {
        ...prev,
        activeProjectId: nextActive,
        projects: remaining,
        savedAt: new Date().toISOString(),
      };
    });
    resetEphemeralUi();
    showToast("Project deleted");
  };

  const handleLoadSample = (sample: SampleRequest) => {
    updateActiveProject((p) => ({
      ...p,
      rawInput: sample.text,
      selectedSampleId: sample.id,
    }));
    setAttachment(null);
    setErrorMessage(null);
    setActiveHighlight(null);
    showToast(`Loaded "${sample.pillLabel}" sample`);
  };

  const runAnalysisForText = async (
    textInput: string,
    fileAttachment: AnalyzeAttachment | null
  ) => {
    const targetId = activeProject.id;
    const shouldMask = activeProject.piiMasked;
    const shouldMaskHandles = activeProject.maskHandles;

    setErrorMessage(null);
    setIsAnalyzing(true);
    setActiveHighlight(null);
    setFocusedItemId(null);

    try {
      const textToSend = shouldMask
        ? scrubPii(textInput, shouldMaskHandles).scrubbedText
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
      updateProjectById(targetId, (p) => ({
        ...p,
        name: p.name.trim() ? p.name : result.projectTitle,
        analysis: result,
        lastDiff: null,
        followUpRound: 0,
        activeTab: "audit",
        history: [createSnapshot(1, "Initial message", result)],
      }));
      setFollowUpInput("");
    } catch {
      setErrorMessage("Connection issue while reviewing. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = () => {
    void runAnalysisForText(activeProject.rawInput, attachment);
  };

  const handleOneClickDemo = () => {
    const first = SAMPLE_REQUESTS[0];
    if (!first) return;
    updateActiveProject((p) => ({
      ...p,
      rawInput: first.text,
      selectedSampleId: first.id,
    }));
    setAttachment(null);
    void runAnalysisForText(first.text, null);
  };

  const handleResolveFollowUp = async () => {
    if (!activeProject.analysis || !followUpInput.trim()) return;
    const targetId = activeProject.id;
    const nextRound = activeProject.followUpRound + 1;

    setErrorMessage(null);
    setIsResolving(true);

    try {
      const textToSend = activeProject.piiMasked
        ? scrubPii(followUpInput, activeProject.maskHandles).scrubbedText
        : followUpInput;

      const response = await fetch("/api/resolve-followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentAnalysis: activeProject.analysis,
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
      updateProjectById(targetId, (p) => ({
        ...p,
        analysis: updated,
        lastDiff: diff,
        followUpRound: nextRound,
        activeTab: "audit",
        history: [...p.history.slice(-11), createSnapshot(p.history.length + 1, `Reply #${nextRound}`, updated)],
      }));
      setFollowUpInput("");
      showToast(diff.summaryText);
    } catch {
      setErrorMessage("Connection issue while updating brief.");
    } finally {
      setIsResolving(false);
    }
  };

  const handleResolveManually = (itemId: string, confirmedSummary: string) => {
    updateActiveProject((p) => {
      if (!p.analysis) return p;
      const nextItems: AuditItem[] = p.analysis.auditItems.map((item) =>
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
      const nextBrief = p.analysis.briefFields.map((field) =>
        target && field.dimensionId === target.dimensionId
          ? {
              ...field,
              value: confirmedSummary,
              provenance: "Confirmed (Manual)" as const,
              quoteVerified: true,
            }
          : field
      );
      const nextAnalysis: AnalysisResult = {
        ...p.analysis,
        auditItems: nextItems,
        briefFields: nextBrief,
        clientQuestions: buildQuestionsFromAudit(nextItems),
      };
      return {
        ...p,
        analysis: nextAnalysis,
        history: [
          ...p.history.slice(-11),
          createSnapshot(p.history.length + 1, "Manual update", nextAnalysis),
        ],
      };
    });
    showToast("Saved — readiness updated");
  };

  const handleUpdateBriefField = (fieldId: string, newValue: string) => {
    updateActiveProject((p) => {
      if (!p.analysis) return p;
      const targetField = p.analysis.briefFields.find((f) => f.id === fieldId);
      const isBlank =
        newValue.trim() === "" ||
        newValue.trim().toLowerCase() === "to be confirmed";

      const nextBrief = p.analysis.briefFields.map((f) =>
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
        ? p.analysis.auditItems.map((item) =>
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
        : p.analysis.auditItems;

      return {
        ...p,
        analysis: {
          ...p.analysis,
          briefFields: nextBrief,
          auditItems: nextItems,
          clientQuestions: buildQuestionsFromAudit(nextItems),
        },
      };
    });
  };

  const handleRestoreSnapshot = (snap: SessionSnapshot) => {
    updateActiveProject((p) => ({
      ...p,
      analysis: {
        ...snap.analysis,
        briefFields: buildBriefFieldsFromAudit(
          snap.analysis.auditItems,
          snap.analysis.briefFields
        ),
      },
    }));
    setActiveHighlight(null);
    showToast(`Restored ${snap.versionLabel}`);
  };

  const handleExportWorkspaceJson = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-projects-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Saved backup of ${workspace.projects.length} projects`);
  };

  const handleImportJson = (raw: string) => {
    try {
      const parsed = parseAnyBackupJson(raw);
      if (parsed.kind === "workspace") {
        setWorkspace(parsed.workspace);
        setViewMode("overview");
        resetEphemeralUi();
        showToast(`Opened ${parsed.workspace.projects.length} projects`);
      } else {
        setWorkspace((prev) => ({
          ...prev,
          activeProjectId: parsed.project.id,
          projects: [parsed.project, ...prev.projects],
          savedAt: new Date().toISOString(),
        }));
        setViewMode("workspace");
        resetEphemeralUi();
        showToast("Imported brief as a new project");
      }
    } catch {
      setErrorMessage("That file isn't a valid BriefReady backup.");
    }
  };

  const activeTitle = getProjectDisplayTitle(activeProject);
  const activeTab: WorkspaceTab = activeProject.activeTab;

  const showSampleReplyButton =
    activeProject.selectedSampleId === "sample_web" ||
    (activeProject.analysis !== null &&
      activeProject.analysis.detectedDomain === "web_development" &&
      /modern website quickly/i.test(activeProject.analysis.extractedTranscript));

  const currentStep = !activeProject.analysis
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
        activeMode={activeProject.analysis?.analysisMode ?? null}
        projectTitle={activeTitle}
        projectCount={activeProjectCount}
        viewMode={viewMode}
        history={activeProject.history}
        onOpenDrawer={() => setDrawerOpen(true)}
        onToggleOverview={() =>
          setViewMode((prev) => (prev === "overview" ? "workspace" : "overview"))
        }
        onNewProject={handleNewProject}
        onRestoreSnapshot={handleRestoreSnapshot}
        onExportJson={handleExportWorkspaceJson}
        onImportJson={handleImportJson}
      />

      {/* Quiet Offline Banner */}
      {viewMode === "workspace" && activeProject.analysis?.analysisMode === "fallback" && (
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
        {viewMode === "overview" ? (
          <ProjectsOverview
            projects={workspace.projects}
            activeProjectId={activeProject.id}
            onSelectProject={handleSelectProject}
            onNewProject={handleNewProject}
            onTogglePin={handleTogglePin}
            onToggleArchive={handleToggleArchive}
            onDuplicate={handleDuplicateProject}
            onDelete={handleDeleteProject}
            onBackToWorkspace={() => setViewMode("workspace")}
          />
        ) : (
          <>
            {/* Editorial Landing Header (only for a fresh blank project) */}
            {!activeProject.analysis && (
              <div className="no-print mb-7 space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-2xl space-y-2.5">
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[42px] leading-[1.08]">
                      Turn messy client messages into clear, ready-to-send briefs.
                    </h1>
                    <p className="text-[15px] leading-relaxed text-ink-muted">
                      Manage every client project in one place. Check what&apos;s confirmed, spot vague wording before quoting, and write natural follow-ups that sound like you.
                    </p>
                  </div>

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

            {/* Active Session Slim Step + Inline Client Label */}
            {activeProject.analysis && (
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

                {/* Lightweight Inline Client Name Label */}
                <label className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs shadow-xs focus-within:border-brand">
                  <UserRound className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                  <input
                    type="text"
                    value={activeProject.clientName}
                    onChange={(e) =>
                      updateActiveProject((p) => ({ ...p, clientName: e.target.value }))
                    }
                    placeholder="Add client name"
                    className="w-36 bg-transparent text-xs font-medium text-ink placeholder:text-ink-subtle/75 focus:outline-none"
                    aria-label="Client name for this project"
                  />
                </label>
              </div>
            )}

            {/* Split-Pane Studio Desk (Independent Left Scroll) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="no-print space-y-4 lg:col-span-5 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-92px)] lg:overflow-y-auto lg:pr-1.5 lg:pb-4">
                <SourcePane
                  rawInput={activeProject.rawInput}
                  onRawInputChange={(value) =>
                    updateActiveProject((p) => ({ ...p, rawInput: value }))
                  }
                  piiMasked={activeProject.piiMasked}
                  onPiiMaskedChange={(masked) =>
                    updateActiveProject((p) => ({ ...p, piiMasked: masked }), false)
                  }
                  maskHandles={activeProject.maskHandles}
                  onMaskHandlesChange={(mask) =>
                    updateActiveProject((p) => ({ ...p, maskHandles: mask }), false)
                  }
                  attachment={attachment}
                  onAttachmentChange={setAttachment}
                  isAnalyzing={isAnalyzing}
                  onAnalyze={handleAnalyze}
                  analysis={activeProject.analysis}
                  activeHighlight={activeHighlight}
                  onClearHighlight={() => setActiveHighlight(null)}
                  onLoadSample={handleLoadSample}
                  errorMessage={errorMessage}
                  selectedSampleId={activeProject.selectedSampleId}
                  betweenSlot={
                    activeProject.analysis ? (
                      <FollowUpPanel
                        followUpInput={followUpInput}
                        onFollowUpInputChange={setFollowUpInput}
                        isResolving={isResolving}
                        onResolve={handleResolveFollowUp}
                        lastDiff={activeProject.lastDiff}
                        showSampleReplyButton={showSampleReplyButton}
                      />
                    ) : null
                  }
                />
              </div>

              <div className="print-container space-y-4 lg:col-span-7">
                {!activeProject.analysis || !readiness ? (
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
                            {activeProject.analysis.projectTitle}
                          </h1>
                          {activeProject.clientName && (
                            <p className="mt-1 text-xs font-medium text-ink-muted">
                              Prepared for {activeProject.clientName}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-xs text-ink-muted">
                          <p className="font-semibold text-ink">
                            {activeProject.analysis.detectedDomainLabel}
                          </p>
                          <p>{new Date(activeProject.analysis.analyzedAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>

                    <div className="no-print">
                      <ReadinessHeader
                        analysis={activeProject.analysis}
                        readiness={readiness}
                        history={activeProject.history}
                        onOpenMatrix={() => setMatrixOpen(true)}
                        onJumpToItem={(item) => {
                          updateActiveProject((p) => ({ ...p, activeTab: "audit" }), false);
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
                          badge: `${activeProject.analysis.auditItems.length}`,
                          icon: FileSearch,
                        },
                        {
                          key: "brief" as const,
                          label: "Brief & PDF",
                          badge: `${activeProject.analysis.deliverablesChecklist.length}`,
                          icon: ClipboardCheck,
                        },
                        {
                          key: "reply" as const,
                          label: "Client note",
                          badge: `${Math.min(activeProject.analysis.clientQuestions.filter((q) => q.includeInReply).length, 5)}`,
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
                            onClick={() =>
                              updateActiveProject((p) => ({ ...p, activeTab: tab.key }), false)
                            }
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
                        items={activeProject.analysis.auditItems}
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
                        analysis={activeProject.analysis}
                        onUpdateBriefField={handleUpdateBriefField}
                        onToggleDeliverable={(id) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    deliverablesChecklist: p.analysis.deliverablesChecklist.map(
                                      (d) => (d.id === id ? { ...d, checked: !d.checked } : d)
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                        onAddDeliverable={(text) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    deliverablesChecklist: [
                                      ...p.analysis.deliverablesChecklist,
                                      {
                                        id: `del_manual_${Date.now()}`,
                                        text,
                                        confirmed: true,
                                        checked: false,
                                        provenance: "Confirmed (Manual)",
                                      },
                                    ],
                                  },
                                }
                              : p
                          )
                        }
                        onUpdateDeliverable={(id, text) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    deliverablesChecklist: p.analysis.deliverablesChecklist.map(
                                      (d) => (d.id === id ? { ...d, text } : d)
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                        onDeleteDeliverable={(id) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    deliverablesChecklist: p.analysis.deliverablesChecklist.filter(
                                      (d) => d.id !== id
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                        onToggleOutOfScope={(id) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    outOfScopeShield: p.analysis.outOfScopeShield.map((o) =>
                                      o.id === id ? { ...o, enabled: !o.enabled } : o
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                        onAddOutOfScope={(text) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    outOfScopeShield: [
                                      ...p.analysis.outOfScopeShield,
                                      {
                                        id: `oos_manual_${Date.now()}`,
                                        text,
                                        enabled: true,
                                        reason: "Added manually.",
                                      },
                                    ],
                                  },
                                }
                              : p
                          )
                        }
                        onUpdateOutOfScope={(id, text) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    outOfScopeShield: p.analysis.outOfScopeShield.map((o) =>
                                      o.id === id ? { ...o, text } : o
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                      />
                    </div>

                    <div className={activeTab === "reply" ? "block no-print" : "hidden"}>
                      <ReplyStudioTab
                        analysis={activeProject.analysis}
                        onToggleQuestion={(questionId) =>
                          updateActiveProject((p) =>
                            p.analysis
                              ? {
                                  ...p,
                                  analysis: {
                                    ...p.analysis,
                                    clientQuestions: p.analysis.clientQuestions.map((q) =>
                                      q.id === questionId
                                        ? { ...q, includeInReply: !q.includeInReply }
                                        : q
                                    ),
                                  },
                                }
                              : p
                          )
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="no-print border-t border-line bg-surface/60 py-3.5">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11.5px] text-ink-subtle sm:px-7">
          <span>BriefReady · Saves all projects privately in your browser</span>
          <span>Press Ctrl+K to switch projects anytime</span>
        </div>
      </footer>

      {/* Slide-Over Project Switcher Drawer */}
      <ProjectDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        projects={workspace.projects}
        activeProjectId={activeProject.id}
        onSelectProject={handleSelectProject}
        onNewProject={handleNewProject}
        onOpenOverview={() => setViewMode("overview")}
        onTogglePin={handleTogglePin}
        onToggleArchive={handleToggleArchive}
        onDuplicate={handleDuplicateProject}
        onDelete={handleDeleteProject}
        onRename={handleRenameProject}
      />

      {activeProject.analysis && (
        <DimensionMatrixModal
          open={matrixOpen}
          onClose={() => setMatrixOpen(false)}
          analysis={activeProject.analysis}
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
