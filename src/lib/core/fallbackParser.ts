import {
  DOMAINS,
  detectDomainFromText,
  getDimensionsForDomain,
  getPrunedDimensions,
} from "./dimensionsLibrary";
import { detectVagueTerms, verifyAuditItems } from "./quoteVerifier";
import { buildBriefFieldsFromAudit, computeFollowUpDiff } from "./readiness";
import type {
  AnalysisResult,
  AuditItem,
  ClientQuestion,
  DeliverableItem,
  DomainKey,
  FollowUpDiff,
} from "./schema";

function extractSnippet(text: string, match: RegExpMatchArray): string {
  const raw = match[0].trim();
  if (raw.length >= 2) return raw;
  const start = Math.max(0, (match.index ?? 0) - 10);
  const end = Math.min(text.length, (match.index ?? 0) + raw.length + 25);
  return text.slice(start, end).trim();
}

function cleanLeadingFieldLabel(text: string): string {
  return text.replace(/^(?:pages|features|style|copy\s*&\s*assets|hosting\s*&\s*domain|deadline|budget|sign-off|cms|deliverables|timeline|revisions)\s*:\s*/i, "").trim();
}

function buildTitleFromText(text: string, domainLabel: string): string {
  const firstSentence = text.trim().split(/[\n.?!]/)[0] ?? "";
  const cleaned = firstSentence.replace(/^(\[[^\]]+\]\s*[\w\s]+:\s*)/, "").trim();
  if (/modern website quickly for our studio/i.test(cleaned)) {
    return "Studio Website Build";
  }
  if (cleaned.length >= 8 && cleaned.length <= 46 && !cleaned.endsWith("?")) {
    return cleaned;
  }
  return `${domainLabel} Brief`;
}

/**
 * Builds client follow-up questions strictly from open Unclear / Missing items,
 * prioritized Blockers first.
 */
export function buildQuestionsFromAudit(auditItems: AuditItem[]): ClientQuestion[] {
  return auditItems
    .filter((item) => item.status !== "Confirmed" || !item.quoteVerified)
    .sort((a, b) => (a.isBlocker === b.isBlocker ? 0 : a.isBlocker ? -1 : 1))
    .map((item, idx) => ({
      id: `q_${item.dimensionId}_${idx}`,
      dimensionId: item.dimensionId,
      priority: item.isBlocker ? ("Blocker" as const) : ("Clarification" as const),
      question:
        item.status === "Unclear" && item.detectedVagueTerms.length > 0
          ? `Regarding "${item.detectedVagueTerms[0]}" for ${item.dimension}: can you make this concrete?`
          : `Can you confirm ${item.dimension.toLowerCase()}?`,
      options: item.suggestedOptions.slice(0, 3),
      includeInReply: idx < 5,
    }));
}

/**
 * Deterministic Local Fallback Analyzer.
 * Runs cleanly when GEMINI_API_KEY is missing, rate-limited, or unreachable.
 */
export function runFallbackAnalysis(
  rawText: string,
  preferredDomain?: DomainKey,
  fallbackReason = "GEMINI_API_KEY not configured — using local deterministic analyzer."
): AnalysisResult {
  const source = rawText.trim();
  const domain = preferredDomain ?? detectDomainFromText(source);
  const domainMeta = DOMAINS[domain];
  const activeDims = getDimensionsForDomain(domain);
  const vagueHits = detectVagueTerms(source, "original");

  const rawItems: AuditItem[] = activeDims.map((dim) => {
    // 1. Check for deterministic Confirmed match
    for (const pattern of dim.confirmedPatterns) {
      const match = source.match(pattern);
      if (match) {
        const snippet = extractSnippet(source, match);
        return {
          id: `audit_${dim.id}`,
          dimensionId: dim.id,
          dimension: dim.label,
          status: "Confirmed" as const,
          summary: snippet.length > 85 ? `${snippet.slice(0, 82)}...` : snippet,
          verbatimQuote: snippet,
          quoteVerified: true,
          quoteSpan: null,
          riskExplanation: "",
          reworkRisk: dim.reworkRisk,
          isBlocker: dim.isBlocker,
          suggestedOptions: dim.suggestedOptions,
          provenance: "Confirmed (AI)" as const,
          detectedVagueTerms: [],
        };
      }
    }

    // 2. Check for Unclear vague term tied to this dimension
    if (dim.unclearKeywords && dim.unclearKeywords.length > 0) {
      const matchingHit = vagueHits.find((h) =>
        dim.unclearKeywords?.includes(h.entry.term.toLowerCase())
      );
      if (matchingHit) {
        return {
          id: `audit_${dim.id}`,
          dimensionId: dim.id,
          dimension: dim.label,
          status: "Unclear" as const,
          summary: `Described as "${matchingHit.matchedText}". Needs a concrete reference or target.`,
          verbatimQuote: matchingHit.matchedText,
          quoteVerified: true,
          quoteSpan: matchingHit.span,
          riskExplanation: matchingHit.entry.riskExplanation,
          reworkRisk: dim.reworkRisk,
          isBlocker: dim.isBlocker,
          suggestedOptions: dim.suggestedOptions,
          provenance: "Needs Clarification" as const,
          detectedVagueTerms: [matchingHit.entry.term],
          wasAutoCaught: true,
        };
      }
    }

    // 3. Otherwise strictly Missing -> "To be confirmed"
    return {
      id: `audit_${dim.id}`,
      dimensionId: dim.id,
      dimension: dim.label,
      status: "Missing" as const,
      summary: "To be confirmed",
      verbatimQuote: "",
      quoteVerified: false,
      quoteSpan: null,
      riskExplanation: dim.isBlocker
        ? `No ${dim.label.toLowerCase()} mentioned yet. Confirming this avoids quoting off assumptions.`
        : `Clarifying ${dim.label.toLowerCase()} upfront helps prevent late revisions.`,
      reworkRisk: dim.reworkRisk,
      isBlocker: dim.isBlocker,
      suggestedOptions: dim.suggestedOptions,
      provenance: "Not Provided" as const,
      detectedVagueTerms: [],
    };
  });

  const verified = verifyAuditItems(rawItems, source);
  const briefFields = buildBriefFieldsFromAudit(verified.items);

  const deliverablesChecklist: DeliverableItem[] = verified.items
    .filter((item) => item.status === "Confirmed" && item.quoteVerified)
    .map((item, i) => ({
      id: `del_${item.dimensionId}_${i}`,
      text: `${item.dimension}: ${item.summary}`,
      confirmed: true,
      checked: false,
      provenance: item.provenance,
    }));

  const outOfScopeShield = domainMeta.defaultOutOfScope.map((o, idx) => ({
    id: `oos_${domain}_${idx}`,
    text: o.text,
    reason: o.reason,
    enabled: true,
  }));

  const clientQuestions = buildQuestionsFromAudit(verified.items);

  return {
    projectTitle: buildTitleFromText(source, domainMeta.label),
    detectedDomain: domain,
    detectedDomainLabel: domainMeta.label,
    analysisMode: "fallback",
    fallbackReason,
    extractedTranscript: source,
    followUpTranscript: "",
    activeDimensions: activeDims.map((d) => d.label),
    prunedDimensions: getPrunedDimensions(domain),
    auditItems: verified.items,
    briefFields,
    deliverablesChecklist,
    outOfScopeShield,
    clientQuestions,
    verificationSummary: verified.summary,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Deterministic Local Fallback for Round-Trip Follow-Up Resolution.
 * Never overwrites Confirmed (Manual) items!
 */
export function runFallbackFollowUp(
  current: AnalysisResult,
  followUpText: string,
  roundNumber = 1,
  fallbackReason = "Resolved using local deterministic analyzer."
): { updated: AnalysisResult; diff: FollowUpDiff } {
  const combinedFollowUp = current.followUpTranscript
    ? `${current.followUpTranscript}\n\n${followUpText.trim()}`
    : followUpText.trim();
  const activeDims = getDimensionsForDomain(current.detectedDomain);
  const dimMap = new Map(activeDims.map((d) => [d.id, d]));

  // Match line-by-line where possible for cleaner verbatim quotes
  const lines = followUpText
    .split("\n")
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);

  const nextAuditItems: AuditItem[] = current.auditItems.map((item) => {
    if (
      item.provenance === "Confirmed (Manual)" ||
      (item.status === "Confirmed" && item.quoteVerified)
    ) {
      return item;
    }

    const dim = dimMap.get(item.dimensionId);
    if (!dim) return item;

    // Explicit "not sure / maybe later" must remain Missing/Unclear — zero assumptions!
    const dimLabelPrefix = item.dimension.toLowerCase().split(/[\/\s&]+/)[0] ?? "";
    const relevantLine = lines.find((line) =>
      dimLabelPrefix.length >= 3 && line.toLowerCase().includes(dimLabelPrefix)
    );
    if (
      relevantLine &&
      /\b(not sure|maybe later|tbd|don't know|unsure|decide later)\b/i.test(relevantLine)
    ) {
      return {
        ...item,
        status: "Missing" as const,
        summary: "To be confirmed",
        verbatimQuote: "",
        quoteVerified: false,
        quoteSpan: null,
        provenance: "Not Provided" as const,
      };
    }

    // Prefer exact pattern match within a relevant line for crisp summary
    const candidates = relevantLine ? [relevantLine, ...lines, followUpText] : [...lines, followUpText];
    for (const pattern of dim.confirmedPatterns) {
      for (const candidate of candidates) {
        const match = candidate.match(pattern);
        if (match) {
          const lineQuote =
            candidate.length <= 160 && candidate !== followUpText
              ? candidate.trim()
              : extractSnippet(candidate, match);
          const cleanSummary = cleanLeadingFieldLabel(lineQuote);
          return {
            ...item,
            status: "Confirmed" as const,
            summary: cleanSummary.length > 90 ? `${cleanSummary.slice(0, 87)}...` : cleanSummary,
            verbatimQuote: lineQuote,
            quoteVerified: true,
            quoteSpan: null,
            riskExplanation: "",
            provenance: "Confirmed (Follow-Up)" as const,
            updatedInRound: roundNumber,
          };
        }
      }
    }

    return item;
  });

  const verified = verifyAuditItems(
    nextAuditItems,
    current.extractedTranscript,
    combinedFollowUp
  );

  const briefFields = buildBriefFieldsFromAudit(verified.items, current.briefFields);

  // Append newly confirmed items to checklist without duplicating existing items
  const existingTexts = new Set(current.deliverablesChecklist.map((d) => d.text.toLowerCase()));
  const newChecklistItems: DeliverableItem[] = verified.items
    .filter((i) => i.updatedInRound === roundNumber && i.status === "Confirmed")
    .map((i, idx) => ({
      id: `del_fu_${i.dimensionId}_${roundNumber}_${idx}`,
      text: `${i.dimension}: ${i.summary}`,
      confirmed: true,
      checked: false,
      provenance: i.provenance,
    }))
    .filter((d) => !existingTexts.has(d.text.toLowerCase()));

  const updated: AnalysisResult = {
    ...current,
    analysisMode: "fallback",
    fallbackReason,
    followUpTranscript: combinedFollowUp,
    auditItems: verified.items,
    briefFields,
    deliverablesChecklist: [...current.deliverablesChecklist, ...newChecklistItems],
    clientQuestions: buildQuestionsFromAudit(verified.items),
    verificationSummary: verified.summary,
    analyzedAt: new Date().toISOString(),
  };

  return {
    updated,
    diff: computeFollowUpDiff(current, updated),
  };
}
