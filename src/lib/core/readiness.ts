import type {
  AnalysisResult,
  AuditItem,
  BriefField,
  FollowUpDiff,
  ReadinessMetrics,
} from "./schema";

/**
 * Transparent Scope Readiness Calculator.
 * Formula: Math.round((confirmedCoreDimensions / totalActiveDomainDimensions) * 100)
 * Only verified Confirmed items (or explicit Confirmed (Manual)) count toward readiness.
 */
export function calculateReadiness(auditItems: AuditItem[]): ReadinessMetrics {
  const totalDimensions = auditItems.length;
  if (totalDimensions === 0) {
    return {
      score: 0,
      confirmedCount: 0,
      unclearCount: 0,
      missingCount: 0,
      totalDimensions: 0,
      unresolvedBlockers: 0,
      gate: "do_not_quote",
      gateLabel: "Do Not Quote Yet — No Scope Analyzed",
      gateDetail: "Paste a client request and run analysis to compute readiness.",
    };
  }

  let confirmedCount = 0;
  let unclearCount = 0;
  let missingCount = 0;
  let unresolvedBlockers = 0;

  for (const item of auditItems) {
    const isVerifiedConfirmed =
      item.status === "Confirmed" &&
      (item.quoteVerified || item.provenance === "Confirmed (Manual)");

    if (isVerifiedConfirmed) {
      confirmedCount += 1;
    } else if (item.status === "Unclear" || (item.status === "Confirmed" && !item.quoteVerified)) {
      unclearCount += 1;
      if (item.isBlocker) unresolvedBlockers += 1;
    } else {
      missingCount += 1;
      if (item.isBlocker) unresolvedBlockers += 1;
    }
  }

  const score = Math.round((confirmedCount / totalDimensions) * 100);

  if (unresolvedBlockers > 0 && score < 90) {
    return {
      score,
      confirmedCount,
      unclearCount,
      missingCount,
      totalDimensions,
      unresolvedBlockers,
      gate: "do_not_quote",
      gateLabel: `Do Not Quote Yet — ${unresolvedBlockers} ${unresolvedBlockers === 1 ? "Blocker" : "Blockers"} Unresolved`,
      gateDetail: `${confirmedCount}/${totalDimensions} dimensions verified. Resolve blocker gaps before sending a fixed quote.`,
    };
  }

  if (score < 70) {
    return {
      score,
      confirmedCount,
      unclearCount,
      missingCount,
      totalDimensions,
      unresolvedBlockers,
      gate: "do_not_quote",
      gateLabel: `Do Not Quote Yet — ${score}% Verified Scope`,
      gateDetail: `${confirmedCount}/${totalDimensions} dimensions verified. Readiness must reach at least 70% to reduce rework risk.`,
    };
  }

  if (score < 90) {
    return {
      score,
      confirmedCount,
      unclearCount,
      missingCount,
      totalDimensions,
      unresolvedBlockers,
      gate: "almost_ready",
      gateLabel: "Almost Ready — Minor Clarifications",
      gateDetail:
        unresolvedBlockers > 0
          ? `${confirmedCount}/${totalDimensions} verified, ${unresolvedBlockers} blocker${unresolvedBlockers === 1 ? "" : "s"} left to confirm.`
          : `${confirmedCount}/${totalDimensions} verified. Confirm remaining minor items before final sign-off.`,
    };
  }

  return {
    score,
    confirmedCount,
    unclearCount,
    missingCount,
    totalDimensions,
    unresolvedBlockers,
    gate: "safe_to_quote",
    gateLabel: "Safe to Quote",
    gateDetail:
      unresolvedBlockers === 0
        ? `${confirmedCount}/${totalDimensions} dimensions verified with zero open blockers.`
        : `${confirmedCount}/${totalDimensions} verified (${unresolvedBlockers} minor blocker noted — confirm in proposal).`,
  };
}

/**
 * Builds Editable Brief fields strictly from AuditItems.
 * Unconfirmed dimensions ALWAYS default to "To be confirmed".
 */
export function buildBriefFieldsFromAudit(
  auditItems: AuditItem[],
  existingFields?: BriefField[]
): BriefField[] {
  const existingByDim = new Map<string, BriefField>();
  if (existingFields) {
    for (const f of existingFields) {
      if (f.dimensionId) existingByDim.set(f.dimensionId, f);
    }
  }

  return auditItems.map((item) => {
    const prev = existingByDim.get(item.dimensionId);
    // Preserve manual edits when re-syncing after follow-up
    if (prev && prev.provenance === "Confirmed (Manual)") {
      return prev;
    }

    const isVerified =
      item.status === "Confirmed" &&
      (item.quoteVerified || item.provenance === "Confirmed (Manual)");

    return {
      id: prev?.id ?? `brief_${item.dimensionId}`,
      dimensionId: item.dimensionId,
      label: item.dimension,
      value: isVerified ? item.summary : "To be confirmed",
      provenance: item.provenance,
      quoteVerified: item.quoteVerified,
      verbatimQuote: item.verbatimQuote,
      quoteSpan: item.quoteSpan,
    };
  });
}

/**
 * Computes a clean Live Diff between previous and updated AnalysisResult.
 */
export function computeFollowUpDiff(
  previous: AnalysisResult,
  next: AnalysisResult
): FollowUpDiff {
  const prevMetrics = calculateReadiness(previous.auditItems);
  const nextMetrics = calculateReadiness(next.auditItems);

  const prevByDim = new Map(previous.auditItems.map((i) => [i.dimensionId, i]));
  const resolvedDimensions: string[] = [];
  const updatedDimensions: string[] = [];

  for (const item of next.auditItems) {
    const prev = prevByDim.get(item.dimensionId);
    if (!prev) continue;
    const wasConfirmed =
      prev.status === "Confirmed" &&
      (prev.quoteVerified || prev.provenance === "Confirmed (Manual)");
    const isNowConfirmed =
      item.status === "Confirmed" &&
      (item.quoteVerified || item.provenance === "Confirmed (Manual)");

    if (!wasConfirmed && isNowConfirmed) {
      resolvedDimensions.push(item.dimension);
    } else if (prev.summary !== item.summary || prev.status !== item.status) {
      updatedDimensions.push(item.dimension);
    }
  }

  const count = resolvedDimensions.length;
  const summaryText =
    count > 0
      ? `${count} ${count === 1 ? "dimension" : "dimensions"} resolved: Readiness ${prevMetrics.score}% → ${nextMetrics.score}%`
      : `No new dimensions confirmed yet (${prevMetrics.score}% → ${nextMetrics.score}%). Review open blockers below.`;

  return {
    previousScore: prevMetrics.score,
    newScore: nextMetrics.score,
    resolvedDimensions,
    updatedDimensions,
    blockersRemaining: nextMetrics.unresolvedBlockers,
    summaryText,
  };
}
