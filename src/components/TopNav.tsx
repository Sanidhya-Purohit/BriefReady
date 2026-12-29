"use client";

import { useRef } from "react";
import {
  ChevronDown,
  Download,
  FolderKanban,
  History,
  Plus,
  Upload,
} from "lucide-react";
import type { SessionSnapshot } from "@/lib/core/schema";

interface TopNavProps {
  serverMode: "gemini" | "fallback" | "checking";
  serverModel: string;
  activeMode: "gemini" | "fallback" | null;
  projectTitle: string;
  projectCount: number;
  viewMode: "workspace" | "overview";
  history: SessionSnapshot[];
  onOpenDrawer: () => void;
  onToggleOverview: () => void;
  onNewProject: () => void;
  onRestoreSnapshot: (snapshot: SessionSnapshot) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
}

export function TopNav({
  serverMode,
  serverModel,
  activeMode,
  projectTitle,
  projectCount,
  viewMode,
  history,
  onOpenDrawer,
  onToggleOverview,
  onNewProject,
  onRestoreSnapshot,
  onExportJson,
  onImportJson,
}: TopNavProps) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const effectiveMode = activeMode ?? (serverMode === "checking" ? null : serverMode);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportJson(text);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/92 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-7">
        {/* Left: Brand + Instant Project Switcher */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleOverview}
            className="flex shrink-0 items-center gap-2.5 text-left"
            title={viewMode === "overview" ? "Back to workspace" : "View all projects"}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-surface shadow-xs">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                <rect x="4" y="3.5" width="13" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M7.5 8.5h6M7.5 12h4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                <circle cx="17.5" cy="17.5" r="4" fill="#D9462F" />
                <path d="M15.8 17.5l1.1 1.1 2.2-2.2" stroke="#FFFDF9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="hidden font-display text-[19px] font-semibold tracking-tight text-ink sm:inline">
              BriefReady
            </span>
          </button>

          <span className="hidden h-5 w-px bg-line sm:inline-block" aria-hidden="true" />

          {/* Project Switcher Pill (opens slide-over drawer) */}
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex min-w-0 max-w-[230px] items-center gap-2 rounded-full border border-line bg-surface-warm px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong hover:bg-surface sm:max-w-[290px]"
            title="Switch projects (Ctrl+K)"
          >
            <FolderKanban className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
            <span className="truncate">{projectTitle}</span>
            <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-subtle border border-line">
              {projectCount}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleOverview}
            className={`hidden md:inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "overview"
                ? "bg-ink text-surface"
                : "text-ink-muted hover:bg-surface-warm hover:text-ink"
            }`}
          >
            All projects
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {effectiveMode && (
            <span
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-2.5 py-1 text-[11px] font-medium text-ink-muted"
              title={
                effectiveMode === "gemini"
                  ? `Live analysis active (${serverModel})`
                  : "Offline mode — add a Gemini API key in .env.local for image/PDF reading"
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  effectiveMode === "gemini" ? "bg-confirmed-fg" : "bg-unclear-fg"
                }`}
                aria-hidden="true"
              />
              <span>{effectiveMode === "gemini" ? "Live" : "Offline mode"}</span>
            </span>
          )}

          {/* Version History Dropdown (per active project) */}
          {viewMode === "workspace" && history.length > 0 && (
            <div className="relative group">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
                aria-label="Project revision history"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono text-[11px]">v{history.length}</span>
              </button>
              <div className="invisible absolute right-0 top-full mt-2 w-72 rounded-xl border border-line bg-surface p-2 opacity-0 shadow-xl transition group-hover:visible group-focus-within:visible group-hover:opacity-100 group-focus-within:opacity-100">
                <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  This project&apos;s history
                </p>
                <div className="max-h-64 overflow-y-auto space-y-0.5">
                  {[...history].reverse().map((snap) => (
                    <button
                      key={snap.id}
                      type="button"
                      onClick={() => onRestoreSnapshot(snap)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-surface-warm"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-ink">
                            {snap.versionLabel}
                          </span>
                          <span className="truncate text-ink-muted">{snap.reason}</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-subtle">
                          {new Date(snap.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-confirmed-bg px-2 py-0.5 font-mono text-[11px] font-semibold text-confirmed-fg">
                        {snap.score}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Import Backup (supports v1 single brief or v2 full workspace) */}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Open saved backup"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
            title="Import a saved workspace or single brief .json"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Import</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
            title="Back up all projects to a local .json file"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Backup all</span>
          </button>

          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover"
            title="Create a new project brief"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </div>
    </header>
  );
}
