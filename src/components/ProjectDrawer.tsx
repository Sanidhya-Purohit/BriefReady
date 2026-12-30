"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  Copy,
  FolderKanban,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deriveProjectStatus,
  formatRelativeTime,
  getProjectDisplayTitle,
  sortAndFilterProjects,
  type ProjectFilterKey,
} from "@/lib/core/workspace";
import type { ProjectRecord } from "@/lib/core/schema";
import { MiniReadinessRing } from "./MiniReadinessRing";
import { SPRING_SHEET } from "./motion/presets";

interface ProjectDrawerProps {
  open: boolean;
  onClose: () => void;
  projects: ProjectRecord[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onOpenOverview: () => void;
  onTogglePin: (projectId: string) => void;
  onToggleArchive: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onRename: (projectId: string, name: string, clientName: string) => void;
}

export function ProjectDrawer({
  open,
  onClose,
  projects,
  activeProjectId,
  onSelectProject,
  onNewProject,
  onOpenOverview,
  onTogglePin,
  onToggleArchive,
  onDuplicate,
  onDelete,
  onRename,
}: ProjectDrawerProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProjectFilterKey>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editClient, setEditClient] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => searchRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const counts = useMemo(() => {
    let all = 0;
    let ready = 0;
    let waiting = 0;
    let draft = 0;
    let archived = 0;
    for (const p of projects) {
      const s = deriveProjectStatus(p).key;
      if (s === "archived") archived += 1;
      else {
        all += 1;
        if (s === "ready") ready += 1;
        else if (s === "waiting") waiting += 1;
        else draft += 1;
      }
    }
    return { all, ready, waiting, draft, archived };
  }, [projects]);

  const visibleProjects = useMemo(
    () => sortAndFilterProjects(projects, { query, filter }),
    [projects, query, filter]
  );

  const startEdit = (p: ProjectRecord) => {
    setEditingId(p.id);
    setEditName(getProjectDisplayTitle(p));
    setEditClient(p.clientName);
  };

  const saveEdit = (projectId: string) => {
    onRename(projectId, editName.trim(), editClient.trim());
    setEditingId(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Projects switcher"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-ink/35 backdrop-blur-[3px]"
            onClick={onClose}
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: "-100%", opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0.9 }}
            transition={SPRING_SHEET}
            className="relative z-10 flex h-full w-full max-w-[390px] flex-col border-r border-line bg-surface shadow-2xl"
          >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-warm px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-surface">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-none text-ink">
                Projects
              </h2>
              <p className="mt-0.5 text-[11px] text-ink-subtle">
                {counts.all} active · saved locally
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-ink-subtle transition hover:bg-canvas hover:text-ink"
            aria-label="Close projects drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="flex items-center gap-2 px-4 pt-3.5 pb-2">
          <button
            type="button"
            onClick={() => {
              onNewProject();
              onClose();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-hover"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New project
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenOverview();
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-surface-warm"
          >
            All view
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or clients..."
              className="w-full rounded-full border border-line bg-surface-warm py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle/75 focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1 px-4 pb-3">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "ready", label: "Ready", count: counts.ready },
              { key: "waiting", label: "Waiting", count: counts.waiting },
              { key: "draft", label: "Draft", count: counts.draft },
              { key: "archived", label: "Archived", count: counts.archived },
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
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className={`font-mono text-[10px] ${active ? "text-stone-300" : "text-ink-subtle"}`}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
        </div>

        {/* Project List */}
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
          {visibleProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface-warm/60 px-4 py-10 text-center text-xs text-ink-subtle">
              No matching projects.
            </div>
          ) : (
            visibleProjects.map((project) => {
              const status = deriveProjectStatus(project);
              const isActive = project.id === activeProjectId;
              const isEditing = editingId === project.id;
              const title = getProjectDisplayTitle(project);

              return (
                <div
                  key={project.id}
                  className={`group rounded-xl border p-2.5 transition ${
                    isActive
                      ? "border-brand bg-brand-soft/60 shadow-xs"
                      : "border-line bg-surface hover:border-line-strong hover:bg-surface-warm/70"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2 p-1">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Project name"
                        className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(project.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                      />
                      <input
                        type="text"
                        value={editClient}
                        onChange={(e) => setEditClient(e.target.value)}
                        placeholder="Client name (optional)"
                        className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(project.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(project.id)}
                          className="rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-surface"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(project.id);
                          onClose();
                        }}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <MiniReadinessRing score={status.score} statusKey={status.key} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {project.pinned && (
                              <Pin className="h-3 w-3 shrink-0 fill-brand text-brand" aria-hidden="true" />
                            )}
                            <span className="truncate text-[13px] font-bold text-ink">
                              {title}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-ink-subtle">
                            {project.clientName && (
                              <span className="font-medium text-ink-muted truncate max-w-[110px]">
                                {project.clientName}
                              </span>
                            )}
                            {project.clientName && <span>·</span>}
                            <span>{status.label}</span>
                            <span>·</span>
                            <span>{formatRelativeTime(project.updatedAt)}</span>
                          </div>
                        </div>
                      </button>

                      {/* Hover/Focus Row Actions */}
                      <div className="mt-2 flex items-center justify-end gap-1 border-t border-line/70 pt-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePin(project.id)}
                          className={`rounded-md p-1 transition hover:bg-white ${
                            project.pinned ? "text-brand" : "text-ink-subtle hover:text-ink"
                          }`}
                          title={project.pinned ? "Unpin" : "Pin to top"}
                          aria-label={project.pinned ? "Unpin project" : "Pin project"}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(project)}
                          className="rounded-md p-1 text-ink-subtle transition hover:bg-white hover:text-ink"
                          title="Rename project or client"
                          aria-label="Rename project"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(project.id)}
                          className="rounded-md p-1 text-ink-subtle transition hover:bg-white hover:text-ink"
                          title="Duplicate project"
                          aria-label="Duplicate project"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleArchive(project.id)}
                          className="rounded-md p-1 text-ink-subtle transition hover:bg-white hover:text-ink"
                          title={project.archived ? "Restore project" : "Archive project"}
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
                          className="rounded-md p-1 text-ink-subtle transition hover:bg-missing-bg hover:text-missing-fg"
                          title="Delete project"
                          aria-label="Delete project"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="border-t border-line bg-surface-warm px-4 py-2.5 text-[11px] text-ink-subtle flex items-center justify-between">
          <span>Tip: quick switch anytime</span>
          <kbd className="rounded border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
            Ctrl K
          </kbd>
        </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
