import type { AnalysisResult, ClientQuestion } from "./schema";

export type ReplyChannel = "dm" | "email" | "proposal";
export type ReplyTone = "warm" | "direct" | "formal";

export interface ComposedReply {
  subject: string;
  body: string;
  includedQuestions: ClientQuestion[];
}

const LETTERS = ["a", "b", "c", "d"];

function cleanOption(raw: string): string {
  return raw.replace(/^[A-D]\)\s*/i, "").trim();
}

function formatOptionsForChannel(options: string[], channel: ReplyChannel): string {
  const trimmed = options.slice(0, 3).map(cleanOption).filter(Boolean);
  if (trimmed.length === 0) return "";
  if (channel === "dm") {
    return trimmed.map((o, i) => `${LETTERS[i]}) ${o}`).join("  ·  ");
  }
  return trimmed.map((o, i) => `   ${LETTERS[i]}) ${o}`).join("\n");
}

function normalizeQuestion(raw: string): string {
  return raw
    .replace(/^Regarding\s+"([^"]+)"\s+for\s+([^:]+):\s*can you make this concrete\?/i, (_, term: string, dim: string) =>
      `You mentioned "${term}" for ${dim.toLowerCase()}. Do you have a specific example or target in mind?`
    )
    .replace(/^Can you confirm\s+(.+)\?$/i, (_, rest: string) =>
      `Could you confirm ${rest}?`
    )
    .trim();
}

function formatCleanProjectTitle(analysis: AnalysisResult): string {
  const raw = analysis.projectTitle.trim();
  if (raw.length > 0 && raw.length <= 52 && !raw.endsWith("?")) {
    return raw.toLowerCase().startsWith("the ") ? raw : raw;
  }
  return `the ${analysis.detectedDomainLabel.toLowerCase()} project`;
}

/**
 * Composes crisp, official, natural human correspondence tailored to channel & tone.
 * Designed so the recipient always reads calm, senior-level communication — never robotic or templated.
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

  const selected = analysis.clientQuestions
    .filter((q) => q.includeInReply)
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "Blocker" ? -1 : 1));

  const includedQuestions = selected.slice(0, Math.max(1, maxQuestions));
  const projectName = formatCleanProjectTitle(analysis);

  const subject =
    tone === "formal"
      ? `Scope clarification: ${projectName}`
      : `A few quick details for ${projectName}`;

  const opening =
    channel === "dm"
      ? tone === "formal"
        ? `Hello. Thank you for sending over ${projectName}. Before I prepare a formal estimate, could you confirm these points?`
        : tone === "direct"
          ? `Thanks for sharing this. Before I send a fixed quote for ${projectName}, please confirm:`
          : `Hi, thanks for reaching out about ${projectName}. To give you an accurate quote and timeline, could you confirm a few details?`
      : tone === "formal"
        ? `Dear Client,\n\nThank you for your inquiry regarding ${projectName}. To ensure our proposal reflects an accurate scope, timeline, and fixed fee, please review and confirm the items below.`
        : tone === "direct"
          ? `Hi,\n\nThanks for sending the details for ${projectName}. Before I put together a firm quote, could you confirm the following?`
          : `Hi,\n\nThank you for reaching out about ${projectName}. Before I send over a fixed estimate and schedule, it would help to clarify a few points so nothing is assumed on either side.`;

  const notedRecap =
    channel !== "dm" && confirmedItems.length > 0
      ? `\n\nConfirmed so far:\n${confirmedItems
          .slice(0, 4)
          .map((item) => `• ${item.dimension}: ${item.summary}`)
          .join("\n")}`
      : "";

  const questionsBlock =
    includedQuestions.length === 0
      ? "\n\nEverything needed to prepare your estimate is confirmed. I will follow up shortly with the written proposal and schedule."
      : `\n\n${includedQuestions
          .map((q, idx) => {
            const text = normalizeQuestion(q.question);
            const opts = formatOptionsForChannel(q.options, channel);
            if (!opts) return `${idx + 1}. ${text}`;
            return channel === "dm"
              ? `${idx + 1}. ${text}\n   ${opts}`
              : `${idx + 1}. ${text}\n${opts}`;
          })
          .join(channel === "dm" ? "\n\n" : "\n\n")}`;

  const proposalNote =
    channel === "proposal"
      ? `\n\nNot included unless added in writing:\n${analysis.outOfScopeShield
          .filter((o) => o.enabled)
          .slice(0, 5)
          .map((o) => `• ${o.text}`)
          .join("\n")}\n\nAny work outside the confirmed list above will be scoped and approved separately before starting.`
      : "";

  const closing =
    channel === "dm"
      ? tone === "formal"
        ? "\n\nOnce confirmed, I will send through the written quote and schedule."
        : tone === "direct"
          ? "\n\nReply with the numbers and letters (for example, 1a, 2b) and I will send the quote over."
          : "\n\nA quick reply with the numbers and letters works well, or let me know if a brief call is easier."
      : tone === "formal"
        ? "\n\nPlease reply at your convenience, or propose a time for a brief call if you would prefer to walk through these together.\n\nKind regards,\n[Your Name]\n[Role / Studio]"
        : tone === "direct"
          ? "\n\nOnce you confirm these, I will turn around a clear quote and timeline.\n\nBest,\n[Your Name]"
          : "\n\nFeel free to reply with short notes or letter choices, or let me know if a 10-minute call would be simpler.\n\nBest regards,\n[Your Name]";

  return {
    subject,
    body: `${opening}${notedRecap}${questionsBlock}${proposalNote}${closing}`.trim(),
    includedQuestions,
  };
}
