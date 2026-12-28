import { describe, expect, it } from "vitest";
import { SAMPLE_REQUESTS } from "@/lib/core/dimensionsLibrary";
import { runFallbackAnalysis, runFallbackFollowUp } from "@/lib/core/fallbackParser";
import { calculateReadiness } from "@/lib/core/readiness";

describe("fallbackParser round-trip", () => {
  it("flags vague terms in Sample #1 and dramatically jumps readiness after Sample Reply", () => {
    const sample = SAMPLE_REQUESTS[0];
    expect(sample).toBeDefined();
    if (!sample || !sample.sampleFollowUp) return;

    const initial = runFallbackAnalysis(sample.text);
    expect(initial.detectedDomain).toBe("web_development");
    expect(initial.analysisMode).toBe("fallback");
    expect(initial.verificationSummary.lexiconTermsCaught).toContain("modern");
    expect(initial.verificationSummary.lexiconTermsCaught).toContain("quickly");

    const initialMetrics = calculateReadiness(initial.auditItems);
    expect(initialMetrics.score).toBeLessThan(30);
    expect(initialMetrics.gate).toBe("do_not_quote");

    const resolved = runFallbackFollowUp(initial, sample.sampleFollowUp, 1);
    const updatedMetrics = calculateReadiness(resolved.updated.auditItems);

    expect(updatedMetrics.score).toBeGreaterThanOrEqual(80);
    expect(resolved.diff.newScore).toBeGreaterThan(resolved.diff.previousScore);
    expect(resolved.diff.resolvedDimensions.length).toBeGreaterThanOrEqual(5);

    // CMS was explicitly "Not sure yet, maybe later" -> must stay Missing ("To be confirmed")!
    const cms = resolved.updated.auditItems.find((i) => i.dimensionId === "web_cms_admin");
    expect(cms?.status).toBe("Missing");
    expect(cms?.summary).toBe("To be confirmed");
  });

  it("preserves Confirmed (Manual) items during follow-up resolution", () => {
    const initial = runFallbackAnalysis("Need a website quickly for our studio");
    const withManual = {
      ...initial,
      auditItems: initial.auditItems.map((i) =>
        i.dimensionId === "web_budget"
          ? {
              ...i,
              status: "Confirmed" as const,
              summary: "Manual $8,000 retainer",
              provenance: "Confirmed (Manual)" as const,
              quoteVerified: true,
            }
          : i
      ),
    };
    const resolved = runFallbackFollowUp(withManual, "Budget: $4,500", 1);
    const budget = resolved.updated.auditItems.find((i) => i.dimensionId === "web_budget");
    expect(budget?.summary).toBe("Manual $8,000 retainer");
    expect(budget?.provenance).toBe("Confirmed (Manual)");
  });
});
