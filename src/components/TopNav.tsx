"use client";

import { useRef } from "react";
import {
  Download,
  FileCheck2,
  History,
  RotateCcw,
  ShieldCheck,
  Upload,
  Cpu,
} from "lucide-react";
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
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-white">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-[15px] font-semibold tracking-tight text-ink">
              BriefReady
            </span>
            <span className="hidden text-xs text-ink-subtle sm:inline truncate">
              Zero-Assumption Project Brief Review
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Runtime Mode Pill */}
          <span
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${
              effectiveMode === "gemini"
                ? "border-confirmed-border bg-confirmed-bg text-confirmed-fg"
                : effectiveMode === "fallback"
                  ? "border-unclear-border bg-unclear-bg text-amber-800"
                  : "border-line bg-slate-50 text-ink-subtle"
            }`}
            title={
              effectiveMode === "gemini"
                ? `Connected to Gemini API (${serverModel})`
                : effectiveMode === "fallback"
                  ? "Running locally using deterministic analyzer — set GEMINI_API_KEY for live multimodal AI"
                  : "Checking server mode"
            }
          >
            {effectiveMode === "gemini" ? (
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Cpu className="h-3 w-3" aria-hidden="true" />
            )}
            <span>
              {effectiveMode === "gemini"
                ? `AI: ${serverModel}`
                : effectiveMode === "fallback"
                  ? "Local Fallback Mode"
                  : "Initializing..."}
            </span>
          </span>

          {/* Version History Dropdown */}
          {history.length > 0 && (
            <div className="relative group">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
                aria-label="Session version history"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline font-mono">
                  v{history.length}
                </span>
              </button>
              <div className="invisible absolute right-0 top-full mt-1.5 w-72 rounded-lg border border-line bg-surface p-1.5 opacity-0 shadow-lg transition group-hover:visible group-focus-within:visible group-hover:opacity-100 group-focus-within:opacity-100">
                <p className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Session Timeline
                </p>
                <div className="max-h-60 overflow-y-auto space-y-0.5">
                  {[...history].reverse().map((snap) => (
                    <button
                      key={snap.id}
                      type="button"
                      onClick={() => onRestoreSnapshot(snap)}
                      className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition hover:bg-canvas"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-ink">
                            {snap.versionLabel}
                          </span>
                          <span className="truncate text-ink-muted">
                            {snap.reason}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-ink-subtle">
                          {new Date(snap.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                        {snap.score}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Import JSON Session */}
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Import BriefReady session JSON"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
            title="Restore a previously exported BriefReady .json snapshot"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Import</span>
          </button>

          {hasSession && (
            <>
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-line-strong hover:text-ink"
                title="Save session backup as .json (local only, zero cloud storage)"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Backup</span>
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-missing-border hover:bg-missing-bg hover:text-missing-fg"
                title="Reset session and clear saved local data"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Reset / New</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
