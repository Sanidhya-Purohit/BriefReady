import type {
  AnalysisResult,
  AuditItem,
  AuditStatus,
  BriefField,
  FollowUpDiff,
  ReadinessMetrics,
} from "./schema";

/**
 * Single source of truth for an item's effective status after quote verification.
 * Any AI "Confirmed" item whose quote failed verbatim verification is treated as "Unclear"
 * across every UI surface (header, gauge, filters, tiles, card badges, and blocker counts).
 */
export function getEffectiveStatus(item: AuditItem): AuditStatus {
  if (item.status === "Confirmed") {
    return item.quoteVerified || item.provenance === "Confirmed (Manual)"
      ? "Confirmed"
      : "Unclear";
  }
  return item.status;
}

/**
 * Single source of truth for whether an item counts as an open key item (blocker).
 */
export function isKeyItemOpen(item: AuditItem): boolean {
  return item.isBlocker && getEffectiveStatus(item) !== "Confirmed";
}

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
    const status = getEffectiveStatus(item);
    if (status === "Confirmed") {
      confirmedCount += 1;
    } else if (status === "Unclear") {
      unclearCount += 1;
    } else {
      missingCount += 1;
    }
    if (isKeyItemOpen(item)) {
      unresolvedBlockers += 1;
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
      gateLabel: `Hold quote · ${unresolvedBlockers} key ${unresolvedBlockers === 1 ? "item" : "items"} open`,
      gateDetail: `${confirmedCount} of ${totalDimensions} areas confirmed. Clear the key gaps before sending a fixed price.`,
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
      gateLabel: `Hold quote · ${score}% confirmed`,
      gateDetail: `${confirmedCount} of ${totalDimensions} areas confirmed. Aim for at least 70% before committing to a price.`,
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
      gateLabel: "Almost ready · few details left",
      gateDetail:
        unresolvedBlockers > 0
          ? `${confirmedCount} of ${totalDimensions} confirmed, with ${unresolvedBlockers} key ${unresolvedBlockers === 1 ? "item" : "items"} left.`
          : `${confirmedCount} of ${totalDimensions} confirmed. Worth clarifying the remaining notes first.`,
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
    gateLabel: "Ready to quote",
    gateDetail:
      unresolvedBlockers === 0
        ? `${confirmedCount} of ${totalDimensions} areas confirmed with no open blockers.`
        : `${confirmedCount} of ${totalDimensions} confirmed. Note the last open item in your quote.`,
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
      ? `${count} more ${count === 1 ? "item" : "items"} confirmed (${prevMetrics.score}% → ${nextMetrics.score}%)`
      : `No new items confirmed yet (${prevMetrics.score}% → ${nextMetrics.score}%).`;

  return {
    previousScore: prevMetrics.score,
    newScore: nextMetrics.score,
    resolvedDimensions,
    updatedDimensions,
    blockersRemaining: nextMetrics.unresolvedBlockers,
    summaryText,
  };
}
