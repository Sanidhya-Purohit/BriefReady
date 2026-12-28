import { describe, expect, it } from "vitest";
import {
  detectVagueTerms,
  findVerbatimSpan,
  verifyAuditItems,
} from "@/lib/core/quoteVerifier";
import type { AuditItem } from "@/lib/core/schema";

describe("quoteVerifier", () => {
  it("finds verbatim spans across whitespace and case differences with exact original offsets", () => {
    const source = "Hey!  Can you build a\n  MODERN   website quickly?";
    const span = findVerbatimSpan(source, "modern website quickly", "original");
    expect(span).not.toBeNull();
    if (!span) return;
    expect(span.source).toBe("original");
    expect(source.slice(span.startIndex, span.endIndex)).toBe(
      "MODERN   website quickly"
    );
  });

  it("returns null when quote is not verbatim in source", () => {
    const source = "Hey, can you build a website for our studio?";
    expect(findVerbatimSpan(source, "budget is $5000")).toBeNull();
  });

  it("catches vague terms from the deterministic ambiguity lexicon", () => {
    const hits = detectVagueTerms(
      "We need a modern, clean, professional site ASAP."
    );
    const terms = hits.map((h) => h.entry.term);
    expect(terms).toContain("modern");
    expect(terms).toContain("clean");
    expect(terms).toContain("professional");
    expect(terms).toContain("asap");
  });

  it("downgrades hallucinated quotes to Unverified Quote and keeps Missing as To be confirmed", () => {
    const source = "Hey, can you build a modern website quickly for our studio?";
    const items: AuditItem[] = [
      {
        id: "1",
        dimensionId: "web_budget",
        dimension: "Budget Range",
        status: "Confirmed",
        summary: "$10,000 budget",
        verbatimQuote: "our budget is $10,000", // hallucinated!
        quoteVerified: true,
        quoteSpan: null,
        riskExplanation: "",
        reworkRisk: "High",
        isBlocker: true,
        suggestedOptions: [],
        provenance: "Confirmed (AI)",
        detectedVagueTerms: [],
      },
      {
        id: "2",
        dimensionId: "web_cms_admin",
        dimension: "CMS / Admin Editing",
        status: "Missing",
        summary: "WordPress assumed", // should be forced to "To be confirmed"
        verbatimQuote: "",
        quoteVerified: false,
        quoteSpan: null,
        riskExplanation: "",
        reworkRisk: "Medium",
        isBlocker: false,
        suggestedOptions: [],
        provenance: "Not Provided",
        detectedVagueTerms: [],
      },
    ];

    const result = verifyAuditItems(items, source);
    expect(result.summary.unverifiedQuotes).toBe(1);
    expect(result.items[0]?.quoteVerified).toBe(false);
    expect(result.items[0]?.provenance).toBe("Unverified Quote");
    expect(result.items[1]?.summary).toBe("To be confirmed");
  });

  it("preserves Confirmed (Manual) edits without requiring a source quote", () => {
    const item: AuditItem = {
      id: "m1",
      dimensionId: "web_budget",
      dimension: "Budget Range",
      status: "Confirmed",
      summary: "$5,000 verbal agreement",
      verbatimQuote: "",
      quoteVerified: true,
      quoteSpan: null,
      riskExplanation: "",
      reworkRisk: "High",
      isBlocker: true,
      suggestedOptions: [],
      provenance: "Confirmed (Manual)",
      detectedVagueTerms: [],
    };
    const result = verifyAuditItems([item], "Unrelated short text");
    expect(result.items[0]?.quoteVerified).toBe(true);
    expect(result.items[0]?.provenance).toBe("Confirmed (Manual)");
  });
});
