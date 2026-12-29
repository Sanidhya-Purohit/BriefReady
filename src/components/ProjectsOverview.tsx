"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Copy,
  Pin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  computeWorkspaceSummary,
  deriveProjectStatus,
  formatRelativeTime,
  getProjectDisplayTitle,
  sortAndFilterProjects,
  type ProjectFilterKey,
} from "@/lib/core/workspace";
import type { ProjectRecord } from "@/lib/core/schema";
import { MiniReadinessRing } from "./MiniReadinessRing";

interface ProjectsOverviewProps {
  projects: ProjectRecord[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onTogglePin: (projectId: string) => void;
  onToggleArchive: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onBackToWorkspace: () => void;
}

export function ProjectsOverview({
  projects,
  activeProjectId,
  onSelectProject,
  onNewProject,
  onTogglePin,
  onToggleArchive,
  onDuplicate,
  onDelete,
  onBackToWorkspace,
}: ProjectsOverviewProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProjectFilterKey>("all");

  const summary = useMemo(() => computeWorkspaceSummary(projects), [projects]);
  const visible = useMemo(
    () => sortAndFilterProjects(projects, { query, filter }),
    [projects, query, filter]
  );

  return (
    <div className="space-y-6 animate-card-in">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[36px] leading-tight">
            All client projects
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Switch between briefs, track which quotes are ready, and keep every revision saved locally.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="rounded-full border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:bg-surface-warm"
          >
            Back to active brief
          </button>
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New project
          </button>
        </div>
      </div>

      {/* Portfolio Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Active projects", value: summary.totalActive, accent: "text-ink" },
          { label: "Ready to quote", value: summary.readyCount, accent: "text-confirmed-fg" },
          { label: "Waiting on reply", value: summary.waitingCount, accent: "text-unclear-fg" },
          {
            label: "Average clarity",
            value: summary.avgScore === null ? "—" : `${summary.avgScore}%`,
            accent: "text-brand",
          },
        ].map((stat) => (
          <div key={stat.label} className="paper-card rounded-2xl px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              {stat.label}
            </p>
            <p className={`mt-1 font-display text-3xl font-semibold ${stat.accent}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search + Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "Active", count: summary.totalActive },
              { key: "ready", label: "Ready", count: summary.readyCount },
              { key: "waiting", label: "Waiting", count: summary.waitingCount },
              { key: "draft", label: "Drafts", count: summary.draftCount },
              { key: "archived", label: "Archived", count: summary.archivedCount },
            ] as const
          )
            .filter((f) => f.key !== "archived" || f.count > 0 || filter === "archived")
            .map((chip) => {
              const active = filter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className={`font-mono text-[10.5px] ${active ? "text-stone-300" : "text-ink-subtle"}`}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
        </div>

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by client or title..."
            className="w-full rounded-full border border-line bg-surface py-1.5 pl-9 pr-3 text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      {/* Tactile Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filter !== "archived" && (
          <button
            type="button"
            onClick={onNewProject}
            className="paper-card-hover flex min-h-[172px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-strong bg-surface-warm/50 p-6 text-center transition hover:border-brand hover:bg-brand-soft/40"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-brand shadow-xs border border-line">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-sm font-bold text-ink">Start a new project</span>
            <span className="text-xs text-ink-subtle">
              Paste a message, chat dump, screenshot, or PDF
            </span>
          </button>
        )}

        {visible.map((project) => {
          const status = deriveProjectStatus(project);
          const title = getProjectDisplayTitle(project);
          const isActive = project.id === activeProjectId;

          const statusPill =
            status.key === "ready"
              ? "border-confirmed-border bg-confirmed-bg text-confirmed-fg"
              : status.key === "waiting"
                ? "border-unclear-border bg-unclear-bg text-unclear-fg"
                : status.key === "archived"
                  ? "border-line bg-canvas text-ink-subtle"
                  : "border-line bg-surface-warm text-ink-muted";

          return (
            <article
              key={project.id}
              className={`paper-card paper-card-hover flex flex-col justify-between rounded-2xl p-5 ${
                isActive ? "ring-2 ring-brand border-brand" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {project.pinned && (
                        <Pin className="h-3.5 w-3.5 fill-brand text-brand shrink-0" aria-hidden="true" />
                      )}
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${statusPill}`}>
                        {status.label}
                      </span>
                      {project.analysis && (
                        <span className="rounded-full border border-line bg-surface-warm px-2 py-0.5 text-[10.5px] font-medium text-ink-subtle">
                          {project.analysis.detectedDomainLabel}
                        </span>
                      )}
                    </div>
                    <h2 className="pt-1 text-[16px] font-bold leading-snug text-ink truncate">
                      {title}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {project.clientName || "No client label yet"}
                    </p>
                  </div>

                  <MiniReadinessRing score={status.score} statusKey={status.key} size={46} />
                </div>

                {project.rawInput.trim() && (
                  <p className="mt-3 line-clamp-2 rounded-lg bg-surface-warm px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-muted">
                    {project.rawInput.trim()}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-[11px] text-ink-subtle">
                  Updated {formatRelativeTime(project.updatedAt)}
                  {project.history.length > 0 ? ` · v${project.history.length}` : ""}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onTogglePin(project.id)}
                    className={`rounded-md p-1.5 transition hover:bg-surface-warm ${
                      project.pinned ? "text-brand" : "text-ink-subtle hover:text-ink"
                    }`}
                    title={project.pinned ? "Unpin" : "Pin"}
                    aria-label="Pin project"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(project.id)}
                    className="rounded-md p-1.5 text-ink-subtle transition hover:bg-surface-warm hover:text-ink"
                    title="Duplicate"
                    aria-label="Duplicate project"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleArchive(project.id)}
                    className="rounded-md p-1.5 text-ink-subtle transition hover:bg-surface-warm hover:text-ink"
                    title={project.archived ? "Restore" : "Archive"}
                    aria-label={project.archived ? "Restore project" : "Archive project"}
                  >
                    {project.archived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(project.id)}
                    className="rounded-md p-1.5 text-ink-subtle transition hover:bg-missing-bg hover:text-missing-fg"
                    title="Delete"
                    aria-label="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="ml-1 inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[11px] font-semibold text-surface transition hover:bg-[#2f2d29]"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
