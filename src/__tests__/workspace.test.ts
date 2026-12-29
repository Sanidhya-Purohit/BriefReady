import { describe, expect, it } from "vitest";
import { runFallbackAnalysis, runFallbackFollowUp } from "@/lib/core/fallbackParser";
import { SAMPLE_REQUESTS } from "@/lib/core/dimensionsLibrary";
import {
  computeWorkspaceSummary,
  createEmptyProject,
  deriveProjectStatus,
  duplicateProject,
  getProjectDisplayTitle,
  migrateLegacySession,
  parseAnyBackupJson,
  sortAndFilterProjects,
} from "@/lib/core/workspace";
import type { PersistedSession } from "@/lib/core/schema";

describe("workspace multi-project helpers", () => {
  it("derives draft, waiting, ready, and archived statuses accurately", () => {
    const draft = createEmptyProject();
    expect(deriveProjectStatus(draft).key).toBe("draft");

    const sample = SAMPLE_REQUESTS[0];
    if (!sample || !sample.sampleFollowUp) throw new Error("Missing sample");
    const initialAnalysis = runFallbackAnalysis(sample.text);
    const waiting = createEmptyProject({ analysis: initialAnalysis });
    expect(deriveProjectStatus(waiting).key).toBe("waiting");
    expect(deriveProjectStatus(waiting).score).toBeLessThan(30);

    const resolved = runFallbackFollowUp(initialAnalysis, sample.sampleFollowUp, 1);
    const ready = createEmptyProject({ analysis: resolved.updated });
    expect(deriveProjectStatus(ready).key).toBe("ready");
    expect(deriveProjectStatus(ready).score).toBeGreaterThanOrEqual(90);

    const archived = { ...ready, archived: true };
    expect(deriveProjectStatus(archived).key).toBe("archived");
  });

  it("sorts pinned projects first and filters by query and status", () => {
    const oldPinned = createEmptyProject({
      name: "Studio Site",
      clientName: "Elena",
      pinned: true,
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    const newerUnpinned = createEmptyProject({
      name: "Coffee Rebrand",
      clientName: "Maya",
      pinned: false,
      updatedAt: "2026-12-29T10:00:00.000Z",
    });
    const archived = createEmptyProject({
      name: "Old Campaign",
      archived: true,
      updatedAt: "2026-12-30T10:00:00.000Z",
    });

    const allActive = sortAndFilterProjects([newerUnpinned, archived, oldPinned], {
      filter: "all",
    });
    expect(allActive.map((p) => p.name)).toEqual(["Studio Site", "Coffee Rebrand"]);

    const searchMaya = sortAndFilterProjects([newerUnpinned, oldPinned], {
      query: "maya",
    });
    expect(searchMaya.map((p) => p.name)).toEqual(["Coffee Rebrand"]);

    const onlyArchived = sortAndFilterProjects([newerUnpinned, archived, oldPinned], {
      filter: "archived",
    });
    expect(onlyArchived.map((p) => p.name)).toEqual(["Old Campaign"]);
  });

  it("migrates legacy v1 single-project session into v2 workspace seamlessly", () => {
    const analysis = runFallbackAnalysis("Need a website quickly for our studio");
    const legacy: PersistedSession = {
      schemaVersion: 1,
      rawInput: "Need a website quickly for our studio",
      piiMasked: true,
      analysis,
      lastDiff: null,
      history: [],
      savedAt: "2026-12-28T10:00:00.000Z",
    };

    const migrated = migrateLegacySession(legacy);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.projects).toHaveLength(1);
    expect(migrated.projects[0]?.id).toBe(migrated.activeProjectId);
    expect(migrated.projects[0]?.analysis?.projectTitle).toBe(analysis.projectTitle);
  });

  it("duplicates projects with fresh IDs and parses both v1 and v2 backup JSON", () => {
    const original = createEmptyProject({
      name: "Fitness App",
      clientName: "PeakFit",
      rawInput: "Mobile MVP for iOS and Android",
    });
    const copy = duplicateProject(original);
    expect(copy.id).not.toBe(original.id);
    expect(getProjectDisplayTitle(copy)).toBe("Fitness App (Copy)");

    const summary = computeWorkspaceSummary([original, copy]);
    expect(summary.totalActive).toBe(2);
    expect(summary.draftCount).toBe(2);

    const parsedV2 = parseAnyBackupJson(
      JSON.stringify({
        schemaVersion: 2,
        activeProjectId: original.id,
        projects: [original, copy],
        savedAt: new Date().toISOString(),
      })
    );
    expect(parsedV2.kind).toBe("workspace");

    const parsedV1 = parseAnyBackupJson(
      JSON.stringify({
        schemaVersion: 1,
        rawInput: "Logo needed ASAP",
        piiMasked: true,
        analysis: null,
        lastDiff: null,
        history: [],
        savedAt: new Date().toISOString(),
      })
    );
    expect(parsedV1.kind).toBe("project");
  });
});
