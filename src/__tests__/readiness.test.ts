import { describe, expect, it } from "vitest";
import { calculateReadiness, getEffectiveStatus, isKeyItemOpen } from "@/lib/core/readiness";
import type { AuditItem } from "@/lib/core/schema";

function makeItem(overrides: Partial<AuditItem>): AuditItem {
  return {
    id: overrides.dimensionId ?? "dim",
    dimensionId: "dim",
    dimension: "Dimension",
    status: "Missing",
    summary: "To be confirmed",
    verbatimQuote: "",
    quoteVerified: false,
    quoteSpan: null,
    riskExplanation: "",
    reworkRisk: "Medium",
    isBlocker: false,
    suggestedOptions: [],
    provenance: "Not Provided",
    detectedVagueTerms: [],
    ...overrides,
  };
}

describe("calculateReadiness", () => {
  it("blocks quoting when blockers remain missing or score < 70%", () => {
    const items = [
      makeItem({ dimensionId: "a", status: "Confirmed", quoteVerified: true, provenance: "Confirmed (AI)" }),
      makeItem({ dimensionId: "b", status: "Missing", isBlocker: true }),
      makeItem({ dimensionId: "c", status: "Missing", isBlocker: true }),
      makeItem({ dimensionId: "d", status: "Unclear", isBlocker: false }),
    ];
    const metrics = calculateReadiness(items);
    expect(metrics.score).toBe(25);
    expect(metrics.unresolvedBlockers).toBe(2);
    expect(metrics.gate).toBe("do_not_quote");
  });

  it("excludes unverified AI quotes from confirmed readiness score", () => {
    const items = [
      makeItem({ dimensionId: "a", status: "Confirmed", quoteVerified: false, provenance: "Unverified Quote" }),
      makeItem({ dimensionId: "b", status: "Confirmed", quoteVerified: true, provenance: "Confirmed (Manual)" }),
    ];
    const metrics = calculateReadiness(items);
    expect(metrics.score).toBe(50);
    expect(metrics.confirmedCount).toBe(1);
  });

  it("returns Safe to Quote at >= 90% with zero missing blockers", () => {
    const items = Array.from({ length: 10 }, (_, idx) =>
      makeItem({
        dimensionId: `d${idx}`,
        status: idx < 9 ? "Confirmed" : "Missing",
        quoteVerified: idx < 9,
        provenance: idx < 9 ? "Confirmed (Follow-Up)" : "Not Provided",
        isBlocker: idx < 9,
      })
    );
    const metrics = calculateReadiness(items);
    expect(metrics.score).toBe(90);
    expect(metrics.gate).toBe("safe_to_quote");
  });

  it("derives unified effective status and open key-item flag when a Confirmed quote is unverified", () => {
    const unverifiedBlocker = makeItem({
      dimensionId: "design_deliverables_formats",
      dimension: "Deliverables & File Formats",
      status: "Confirmed",
      quoteVerified: false,
      provenance: "Unverified Quote",
      isBlocker: true,
    });
    const verifiedConfirmed = makeItem({
      dimensionId: "design_budget",
      status: "Confirmed",
      quoteVerified: true,
      provenance: "Confirmed (AI)",
      isBlocker: true,
    });
    const missingOptional = makeItem({
      dimensionId: "design_usage_rights",
      status: "Missing",
      isBlocker: false,
    });

    expect(getEffectiveStatus(unverifiedBlocker)).toBe("Unclear");
    expect(isKeyItemOpen(unverifiedBlocker)).toBe(true);
    expect(getEffectiveStatus(verifiedConfirmed)).toBe("Confirmed");
    expect(isKeyItemOpen(verifiedConfirmed)).toBe(false);
    expect(getEffectiveStatus(missingOptional)).toBe("Missing");
    expect(isKeyItemOpen(missingOptional)).toBe(false);

    const metrics = calculateReadiness([
      unverifiedBlocker,
      verifiedConfirmed,
      missingOptional,
    ]);
    expect(metrics.confirmedCount).toBe(1);
    expect(metrics.unclearCount).toBe(1);
    expect(metrics.missingCount).toBe(1);
    expect(metrics.unresolvedBlockers).toBe(1);
  });
});
