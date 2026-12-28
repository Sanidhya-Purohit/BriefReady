"use client";

import { useRef } from "react";
import { Download, History, RotateCcw, Upload } from "lucide-react";
import type { SessionSnapshot } from "@/lib/core/schema";

interface TopNavProps {
  serverMode: "gemini" | "fallback" | "checking";
  serverModel: string;
  activeMode: "gemini" | "fallback" | null;
  hasSession: boolean;
  history: SessionSnapshot[];
  onRestoreSnapshot: (snapshot: SessionSnapshot) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onReset: () => void;
}

export function TopNav({
  serverMode,
  serverModel,
  activeMode,
  hasSession,
  history,
  onRestoreSnapshot,
  onExportJson,
  onImportJson,
  onReset,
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
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7">
        {/* Editorial Brand Mark */}
        <button
          type="button"
          onClick={hasSession ? onReset : undefined}
          className={`flex items-center gap-3 min-w-0 text-left ${hasSession ? "cursor-pointer" : "cursor-default"}`}
          title={hasSession ? "Start a new brief" : "BriefReady"}
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-surface shadow-xs">
            {/* Custom geometric brand stamp */}
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="4" y="3.5" width="13" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M7.5 8.5h6M7.5 12h4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              <circle cx="17.5" cy="17.5" r="4" fill="#D9462F" />
              <path d="M15.8 17.5l1.1 1.1 2.2-2.2" stroke="#FFFDF9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex flex-col leading-none min-w-0">
            <span className="font-display text-[19px] font-semibold tracking-tight text-ink">
              BriefReady
            </span>
            <span className="mt-0.5 hidden text-[11px] font-medium text-ink-subtle sm:block">
              Client scoping desk
            </span>
          </div>
        </button>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Quiet Status Indicator (zero robotic jargon) */}
          {effectiveMode && (
            <span
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-warm px-2.5 py-1 text-[11px] font-medium text-ink-muted"
              title={
                effectiveMode === "gemini"
                  ? `Live analysis active (${serverModel})`
                  : "Running in offline local mode — add a Gemini API key in .env.local for image/PDF reading"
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

          {/* Version History Dropdown */}
          {history.length > 0 && (
            <div className="relative group">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
                aria-label="Revision timeline"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono text-[11px]">v{history.length}</span>
              </button>
              <div className="invisible absolute right-0 top-full mt-2 w-72 rounded-xl border border-line bg-surface p-2 opacity-0 shadow-xl transition group-hover:visible group-focus-within:visible group-hover:opacity-100 group-focus-within:opacity-100">
                <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Saved snapshots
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

          {/* Import JSON */}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Open saved brief backup"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
            title="Open a saved .json brief file"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Open</span>
          </button>

          {hasSession && (
            <>
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
                title="Save a local backup copy"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Save</span>
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-missing-border hover:bg-missing-bg hover:text-missing-fg"
                title="Clear desk and start a new brief"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New brief</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
