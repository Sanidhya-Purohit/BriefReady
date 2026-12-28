import type { AnalysisResult, ClientQuestion } from "./schema";

export type ReplyChannel = "dm" | "email" | "proposal";
export type ReplyTone = "warm" | "direct" | "formal";

export interface ComposedReply {
  subject: string;
  body: string;
  includedQuestions: ClientQuestion[];
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

function formatOptions(options: string[], channel: ReplyChannel): string {
  if (options.length === 0) return "";
  const cleaned = options.slice(0, 3).map((opt, idx) => {
    const stripped = opt.replace(/^[A-D]\)\s*/i, "").trim();
    const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
    return `${letter}) ${stripped}`;
  });
  return channel === "dm" ? `   ${cleaned.join("  |  ")}` : cleaned.map((c) => `   - ${c}`).join("\n");
}

/**
 * Generates a ready-to-send, channel- and tone-aware client follow-up message
 * strictly capping to the Top 5 selected Blocker/Clarification questions by default.
 */
export function composeClientReply(
  analysis: AnalysisResult,
  channel: ReplyChannel,
  tone: ReplyTone,
  maxQuestions = 5
): ComposedReply {
  const confirmedItems = analysis.auditItems.filter(
    (item) =>
      item.status === "Confirmed" &&
      (item.quoteVerified || item.provenance === "Confirmed (Manual)")
  );

  // Respect user toggle checkboxes, prioritized Blockers first
  const selected = analysis.clientQuestions
    .filter((q) => q.includeInReply)
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "Blocker" ? -1 : 1));

  const includedQuestions = selected.slice(0, Math.max(1, maxQuestions));

  const projectRef = analysis.projectTitle || `${analysis.detectedDomainLabel} project`;
  const subject = `Quick scoping questions for ${projectRef}`;

  // Openings by channel + tone
  const greeting =
    tone === "formal"
      ? channel === "dm"
        ? `Hello — thank you for sharing details on ${projectRef}.`
        : `Hello,\n\nThank you for reaching out regarding ${projectRef}. To ensure an accurate scope and fixed quote with no hidden assumptions, please confirm the items below.`
      : tone === "direct"
        ? channel === "dm"
          ? `Thanks for the request! Before I send a fixed quote for ${projectRef}, can you confirm these ${includedQuestions.length} items?`
          : `Hi,\n\nThanks for sending this over. To lock in an accurate quote and timeline for ${projectRef}, please reply with quick picks for the items below:`
        : channel === "dm"
          ? `Hey! Excited to help with ${projectRef} 👋 So I can give you a fair, accurate quote with no surprises, could you reply with A/B/C for these?`
          : `Hi,\n\nThanks for reaching out about ${projectRef} — I'd love to help! Before I put together a firm quote and timeline, could you confirm a few quick details below?`;

  const recap =
    channel !== "dm" && confirmedItems.length > 0
      ? `\n\nWhat I've noted so far:\n${confirmedItems
          .slice(0, 4)
          .map((item) => `- ${item.dimension}: ${item.summary}`)
          .join("\n")}`
      : "";

  const questionBlock =
    includedQuestions.length === 0
      ? "\n\nAll key scope dimensions are confirmed! I'll proceed with drafting your final proposal and timeline."
      : `\n\n${includedQuestions
          .map((q, i) => {
            const opts = formatOptions(q.options, channel);
            return `${i + 1}. ${q.question}${opts ? `\n${opts}` : ""}`;
          })
          .join(channel === "dm" ? "\n" : "\n\n")}`;

  const proposalExtras =
    channel === "proposal"
      ? `\n\nOut of Scope (unless added in writing):\n${analysis.outOfScopeShield
          .filter((o) => o.enabled)
          .slice(0, 5)
          .map((o) => `- ${o.text}`)
          .join("\n")}\n\nAny item not listed as Confirmed above will be treated as out of scope and quoted separately upon written approval.`
      : "";

  const signOff =
    tone === "formal"
      ? channel === "dm"
        ? "\n\nReply with numbers & letters (e.g., 1A, 2B) and I will issue a formal quote."
        : "\n\nBest regards,\n[Your Name / Studio]"
      : tone === "direct"
        ? channel === "dm"
          ? "\n\nJust reply like \"1A, 2B, 3C\" and I'll send the quote right away."
          : "\n\nReply with quick answers (e.g., 1A, 2B) and I'll send the quote.\n\nBest,\n[Your Name]"
        : channel === "dm"
          ? "\n\nJust reply \"1A, 2B...\" or brief notes — happy to jump on a quick 10-min call if easier!"
          : "\n\nShort replies (like 1A, 2B) work great — or let me know if a quick 10-minute call is easier.\n\nWarmly,\n[Your Name]";

  return {
    subject,
    body: `${greeting}${recap}${questionBlock}${proposalExtras}${signOff}`.trim(),
    includedQuestions,
  };
}
