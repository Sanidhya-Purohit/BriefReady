import type { AnalysisResult, PersistedSession } from "./schema";
import { PersistedSessionSchema } from "./schema";
import { calculateReadiness } from "./readiness";

export function buildChangeOrderClause(analysis: AnalysisResult): string {
  const activeExclusions = analysis.outOfScopeShield.filter((item) => item.enabled);
  const listText =
    activeExclusions.length > 0
      ? ` Specifically excluded unless quoted separately: ${activeExclusions
          .map((e) => e.text.toLowerCase())
          .join("; ")}.`
      : "";
  return `Assumptions & Change-Order Notice: This brief reflects only the items explicitly marked "Confirmed" with source verification. Items listed as "To be confirmed" are excluded from the current estimate and require written approval and a separate change order or updated quote before work begins.${listText}`;
}

export function exportBriefMarkdown(analysis: AnalysisResult): string {
  const readiness = calculateReadiness(analysis.auditItems);
  const enabledShield = analysis.outOfScopeShield.filter((item) => item.enabled);
  const checkedDeliverables = analysis.deliverablesChecklist;

  const lines: string[] = [
    `# Project Brief: ${analysis.projectTitle}`,
    "",
    `- **Domain:** ${analysis.detectedDomainLabel}`,
    `- **Scope Readiness:** ${readiness.score}% (${readiness.gateLabel})`,
    `- **Quote Verification:** ${analysis.verificationSummary.verifiedQuotes}/${analysis.verificationSummary.totalQuotedItems} verbatim verified`,
    `- **Generated:** ${new Date(analysis.analyzedAt).toLocaleString()}`,
    "",
    "## Confirmed & Open Scope Fields",
    "",
    "| Dimension | Specification | Status / Provenance |",
    "| :--- | :--- | :--- |",
    ...analysis.briefFields.map((f) => {
      const safeVal = f.value.replace(/\|/g, "\\|").replace(/\n/g, " ");
      const safeProv = f.provenance.replace(/\|/g, "\\|");
      return `| ${f.label} | ${safeVal} | ${safeProv} |`;
    }),
    "",
    "## Deliverables Checklist",
    "",
    ...(checkedDeliverables.length > 0
      ? checkedDeliverables.map(
          (d) => `- [${d.checked ? "x" : " "}] ${d.text} _(${d.provenance})_`
        )
      : ["- _No confirmed deliverables yet — confirm open blockers first._"]),
    "",
    "## Out-of-Scope Shield (Excluded Unless Added in Writing)",
    "",
    ...(enabledShield.length > 0
      ? enabledShield.map((o) => `- **Excluded:** ${o.text} — ${o.reason}`)
      : ["- _None selected._"]),
    "",
    `> ${buildChangeOrderClause(analysis)}`,
  ];

  return lines.join("\n");
}

export function exportBriefPlainText(analysis: AnalysisResult): string {
  const readiness = calculateReadiness(analysis.auditItems);
  const enabledShield = analysis.outOfScopeShield.filter((item) => item.enabled);

  const lines: string[] = [
    `PROJECT BRIEF: ${analysis.projectTitle.toUpperCase()}`,
    `Domain: ${analysis.detectedDomainLabel}`,
    `Scope Readiness: ${readiness.score}% — ${readiness.gateLabel}`,
    `Quotes Verified: ${analysis.verificationSummary.verifiedQuotes}/${analysis.verificationSummary.totalQuotedItems}`,
    "",
    "SCOPE SPECIFICATIONS",
    "--------------------",
    ...analysis.briefFields.map((f) => `- ${f.label}: ${f.value} [${f.provenance}]`),
    "",
    "DELIVERABLES CHECKLIST",
    "----------------------",
    ...(analysis.deliverablesChecklist.length > 0
      ? analysis.deliverablesChecklist.map(
          (d) => `[${d.checked ? "x" : " "}] ${d.text} (${d.provenance})`
        )
      : ["(No confirmed deliverables yet)"]),
    "",
    "OUT-OF-SCOPE SHIELD",
    "-------------------",
    ...(enabledShield.length > 0
      ? enabledShield.map((o) => `- Excluded: ${o.text} (${o.reason})`)
      : ["(None selected)"]),
    "",
    buildChangeOrderClause(analysis),
  ];

  return lines.join("\n");
}

/**
 * Safe mailto: URL builder with length guard to avoid browser truncation issues.
 */
export function buildSafeMailtoUrl(subject: string, body: string): string {
  const clippedBody = body.length > 1800 ? `${body.slice(0, 1800)}...` : body;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(clippedBody)}`;
}

/**
 * Parses and strictly validates an imported JSON session backup.
 */
export function parseSessionBackupJson(rawJson: string): PersistedSession {
  const parsed: unknown = JSON.parse(rawJson);
  return PersistedSessionSchema.parse(parsed);
}
