import type { AnalysisResult, PersistedSession, Provenance } from "./schema";
import { PersistedSessionSchema } from "./schema";
import { calculateReadiness } from "./readiness";

/** Human-friendly provenance labels — never exposes internal technical/AI phrasing to clients. */
export function formatHumanProvenance(provenance: Provenance): string {
  switch (provenance) {
    case "Confirmed (AI)":
      return "From message";
    case "Confirmed (Manual)":
      return "Added manually";
    case "Confirmed (Follow-Up)":
      return "From follow-up";
    case "Unverified Quote":
      return "Check quote";
    case "Needs Clarification":
      return "Needs detail";
    case "Not Provided":
    default:
      return "Not stated";
  }
}

export function buildChangeOrderClause(analysis: AnalysisResult): string {
  const activeExclusions = analysis.outOfScopeShield.filter((item) => item.enabled);
  const listText =
    activeExclusions.length > 0
      ? ` Excluded unless added in writing: ${activeExclusions
          .map((e) => e.text.toLowerCase())
          .join("; ")}.`
      : "";
  return `Scope Note: This estimate covers only the items confirmed above. Any item marked "To be confirmed" is excluded from the baseline quote and will be priced and approved separately before work begins.${listText}`;
}

export function exportBriefMarkdown(analysis: AnalysisResult): string {
  const readiness = calculateReadiness(analysis.auditItems);
  const enabledShield = analysis.outOfScopeShield.filter((item) => item.enabled);
  const checkedDeliverables = analysis.deliverablesChecklist;

  const lines: string[] = [
    `# ${analysis.projectTitle}`,
    "",
    `**Project Type:** ${analysis.detectedDomainLabel}  `,
    `**Scope Readiness:** ${readiness.score}% (${readiness.gateLabel})  `,
    `**Date:** ${new Date(analysis.analyzedAt).toLocaleDateString()}`,
    "",
    "## Scope Summary",
    "",
    "| Area | Agreed Specification | Source |",
    "| :--- | :--- | :--- |",
    ...analysis.briefFields.map((f) => {
      const safeVal = f.value.replace(/\|/g, "\\|").replace(/\n/g, " ");
      const safeProv = formatHumanProvenance(f.provenance);
      return `| ${f.label} | ${safeVal} | ${safeProv} |`;
    }),
    "",
    "## Deliverables",
    "",
    ...(checkedDeliverables.length > 0
      ? checkedDeliverables.map((d) => `- [${d.checked ? "x" : " "}] ${d.text}`)
      : ["- Pending final confirmation from client."]),
    "",
    "## Out of Scope",
    "",
    ...(enabledShield.length > 0
      ? enabledShield.map((o) => `- ${o.text} — ${o.reason}`)
      : ["- None listed."]),
    "",
    `> ${buildChangeOrderClause(analysis)}`,
    "",
    "---",
    "Prepared by: _____________________  Date: __________  ",
    "Approved by: _____________________  Date: __________",
  ];

  return lines.join("\n");
}

export function exportBriefPlainText(analysis: AnalysisResult): string {
  const readiness = calculateReadiness(analysis.auditItems);
  const enabledShield = analysis.outOfScopeShield.filter((item) => item.enabled);

  const lines: string[] = [
    analysis.projectTitle.toUpperCase(),
    `Project Type: ${analysis.detectedDomainLabel}`,
    `Scope Status: ${readiness.score}% — ${readiness.gateLabel}`,
    `Date: ${new Date(analysis.analyzedAt).toLocaleDateString()}`,
    "",
    "SCOPE SUMMARY",
    "-------------",
    ...analysis.briefFields.map(
      (f) => `- ${f.label}: ${f.value} (${formatHumanProvenance(f.provenance)})`
    ),
    "",
    "DELIVERABLES",
    "------------",
    ...(analysis.deliverablesChecklist.length > 0
      ? analysis.deliverablesChecklist.map(
          (d) => `[${d.checked ? "x" : " "}] ${d.text}`
        )
      : ["Pending final confirmation."]),
    "",
    "OUT OF SCOPE",
    "------------",
    ...(enabledShield.length > 0
      ? enabledShield.map((o) => `- ${o.text} (${o.reason})`)
      : ["None listed."]),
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
