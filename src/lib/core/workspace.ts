import { calculateReadiness } from "./readiness";
import {
  PersistedSessionSchema,
  ProjectRecordSchema,
  WorkspaceStateSchema,
  type PersistedSession,
  type ProjectRecord,
  type WorkspaceState,
} from "./schema";

export const LEGACY_STORAGE_KEY = "briefready_session_v1";
export const WORKSPACE_STORAGE_KEY = "briefready_workspace_v2";

export type ProjectStatusKey = "draft" | "waiting" | "ready" | "archived";
export type ProjectFilterKey = "all" | "ready" | "waiting" | "draft" | "archived";

export interface DerivedProjectStatus {
  key: ProjectStatusKey;
  label: string;
  score: number | null;
  confirmedCount: number;
  totalDimensions: number;
  openBlockers: number;
}

export interface WorkspaceSummary {
  totalActive: number;
  readyCount: number;
  waitingCount: number;
  draftCount: number;
  archivedCount: number;
  avgScore: number | null;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `proj_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyProject(
  overrides: Partial<ProjectRecord> = {}
): ProjectRecord {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    name: "",
    clientName: "",
    pinned: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
    rawInput: "",
    piiMasked: true,
    maskHandles: false,
    selectedSampleId: null,
    analysis: null,
    lastDiff: null,
    history: [],
    followUpRound: 0,
    activeTab: "audit",
    ...overrides,
  };
}

export function createInitialWorkspace(): WorkspaceState {
  const first = createEmptyProject();
  return {
    schemaVersion: 2,
    activeProjectId: first.id,
    projects: [first],
    savedAt: new Date().toISOString(),
  };
}

export function getProjectDisplayTitle(project: ProjectRecord): string {
  const explicit = project.name.trim();
  if (explicit) return explicit;
  const fromAnalysis = project.analysis?.projectTitle.trim();
  if (fromAnalysis) return fromAnalysis;
  const firstLine = project.rawInput
    .trim()
    .split("\n")[0]
    ?.replace(/^\[[^\]]+\]\s*[^:]+:\s*/, "")
    .trim();
  if (firstLine) {
    return firstLine.length > 42 ? `${firstLine.slice(0, 40)}...` : firstLine;
  }
  return "Untitled brief";
}

export function deriveProjectStatus(project: ProjectRecord): DerivedProjectStatus {
  if (project.archived) {
    const metrics = project.analysis
      ? calculateReadiness(project.analysis.auditItems)
      : null;
    return {
      key: "archived",
      label: "Archived",
      score: metrics?.score ?? null,
      confirmedCount: metrics?.confirmedCount ?? 0,
      totalDimensions: metrics?.totalDimensions ?? 0,
      openBlockers: metrics?.unresolvedBlockers ?? 0,
    };
  }

  if (!project.analysis) {
    return {
      key: "draft",
      label: "Draft",
      score: null,
      confirmedCount: 0,
      totalDimensions: 0,
      openBlockers: 0,
    };
  }

  const metrics = calculateReadiness(project.analysis.auditItems);
  if (metrics.gate === "safe_to_quote") {
    return {
      key: "ready",
      label: "Ready to quote",
      score: metrics.score,
      confirmedCount: metrics.confirmedCount,
      totalDimensions: metrics.totalDimensions,
      openBlockers: metrics.unresolvedBlockers,
    };
  }

  return {
    key: "waiting",
    label: "Waiting on client",
    score: metrics.score,
    confirmedCount: metrics.confirmedCount,
    totalDimensions: metrics.totalDimensions,
    openBlockers: metrics.unresolvedBlockers,
  };
}

export function computeWorkspaceSummary(projects: ProjectRecord[]): WorkspaceSummary {
  let totalActive = 0;
  let readyCount = 0;
  let waitingCount = 0;
  let draftCount = 0;
  let archivedCount = 0;
  let scoreSum = 0;
  let scoredCount = 0;

  for (const project of projects) {
    const status = deriveProjectStatus(project);
    if (status.key === "archived") {
      archivedCount += 1;
      continue;
    }
    totalActive += 1;
    if (status.key === "ready") readyCount += 1;
    else if (status.key === "waiting") waitingCount += 1;
    else draftCount += 1;

    if (status.score !== null) {
      scoreSum += status.score;
      scoredCount += 1;
    }
  }

  return {
    totalActive,
    readyCount,
    waitingCount,
    draftCount,
    archivedCount,
    avgScore: scoredCount > 0 ? Math.round(scoreSum / scoredCount) : null,
  };
}

export function sortAndFilterProjects(
  projects: ProjectRecord[],
  options: { query?: string; filter?: ProjectFilterKey } = {}
): ProjectRecord[] {
  const q = (options.query ?? "").trim().toLowerCase();
  const filter = options.filter ?? "all";

  return projects
    .filter((p) => {
      const status = deriveProjectStatus(p);
      if (filter === "archived") return status.key === "archived";
      if (status.key === "archived") return false;
      if (filter !== "all" && status.key !== filter) return false;

      if (!q) return true;
      const haystack = [
        getProjectDisplayTitle(p),
        p.clientName,
        p.analysis?.detectedDomainLabel ?? "",
        p.rawInput.slice(0, 200),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

export function duplicateProject(source: ProjectRecord): ProjectRecord {
  const now = new Date().toISOString();
  const baseTitle = getProjectDisplayTitle(source);
  return {
    ...source,
    id: generateId(),
    name: `${baseTitle} (Copy)`,
    pinned: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function migrateLegacySession(legacy: PersistedSession): WorkspaceState {
  const project = createEmptyProject({
    name: legacy.analysis?.projectTitle ?? "",
    rawInput: legacy.rawInput,
    piiMasked: legacy.piiMasked,
    analysis: legacy.analysis,
    lastDiff: legacy.lastDiff,
    history: legacy.history.slice(-12),
    followUpRound: Math.max(0, legacy.history.length - 1),
    createdAt: legacy.savedAt,
    updatedAt: legacy.savedAt,
  });

  return {
    schemaVersion: 2,
    activeProjectId: project.id,
    projects: [project],
    savedAt: new Date().toISOString(),
  };
}

/**
 * Loads workspace safely from localStorage with automatic v1 -> v2 migration.
 */
export function loadWorkspaceFromStorage(storage: Storage): WorkspaceState {
  try {
    const rawV2 = storage.getItem(WORKSPACE_STORAGE_KEY);
    if (rawV2) {
      const parsed = WorkspaceStateSchema.safeParse(JSON.parse(rawV2));
      if (parsed.success) {
        const exists = parsed.data.projects.some(
          (p) => p.id === parsed.data.activeProjectId
        );
        return {
          ...parsed.data,
          activeProjectId: exists
            ? parsed.data.activeProjectId
            : (parsed.data.projects[0]?.id ?? ""),
        };
      }
      storage.removeItem(WORKSPACE_STORAGE_KEY);
    }

    const rawV1 = storage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const parsedV1 = PersistedSessionSchema.safeParse(JSON.parse(rawV1));
      if (parsedV1.success) {
        const migrated = migrateLegacySession(parsedV1.data);
        storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // Ignore malformed storage and start fresh
  }

  return createInitialWorkspace();
}

export function isProjectMeaningful(project: ProjectRecord): boolean {
  return Boolean(
    project.rawInput.trim().length > 0 ||
      project.analysis !== null ||
      project.clientName.trim().length > 0 ||
      project.name.trim().length > 0
  );
}

/**
 * Parses either a v2 WorkspaceState backup, a legacy v1 PersistedSession, or a single ProjectRecord.
 */
export function parseAnyBackupJson(
  rawJson: string
):
  | { kind: "workspace"; workspace: WorkspaceState }
  | { kind: "project"; project: ProjectRecord } {
  const data: unknown = JSON.parse(rawJson);

  const v2 = WorkspaceStateSchema.safeParse(data);
  if (v2.success) {
    return { kind: "workspace", workspace: v2.data };
  }

  const single = ProjectRecordSchema.safeParse(data);
  if (single.success) {
    return {
      kind: "project",
      project: { ...single.data, id: generateId(), updatedAt: new Date().toISOString() },
    };
  }

  const v1 = PersistedSessionSchema.safeParse(data);
  if (v1.success) {
    const migrated = migrateLegacySession(v1.data);
    const proj = migrated.projects[0];
    if (proj) {
      return { kind: "project", project: proj };
    }
  }

  throw new Error("Unsupported backup file format.");
}

export function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
