import type { AnalysisResult, ClientQuestion } from "./schema";

export type ReplyChannel = "dm" | "email";
export type ReplyTone = "warm" | "direct" | "formal";

export interface ComposedReply {
  subject: string;
  body: string;
  includedQuestions: ClientQuestion[];
}

function cleanSentence(text: string): string {
  return text.trim().replace(/\s+/g, " ").replace(/[?!.]+$/, "");
}

function turnQuestionNatural(q: ClientQuestion): string {
  const raw = q.question.trim();

  // Convert vague-term prompts into calm, human wording without sounding like a form.
  const vagueMatch = raw.match(
    /^Regarding\s+"([^"]+)"\s+for\s+([^:]+):\s*can you make this concrete\?/i
  );
  if (vagueMatch?.[1] && vagueMatch[2]) {
    const term = vagueMatch[1];
    const area = vagueMatch[2].trim().toLowerCase();
    return `You mentioned "${term}" for ${area} — do you have a specific reference or outcome in mind so we match what you're picturing?`;
  }

  // Convert dimension prompts cleanly
  const dimMatch = raw.match(/^(?:Can|Could) you confirm\s+(.+)\?$/i);
  if (dimMatch?.[1]) {
    const topic = dimMatch[1].trim().toLowerCase();
    if (topic.includes("pages") || topic.includes("sitemap")) {
      return "Which pages do you want included in the first version?";
    }
    if (topic.includes("budget")) {
      return "Do you have a rough budget range in mind for this?";
    }
    if (topic.includes("deadline") || topic.includes("turnaround")) {
      return "Are you aiming for a particular launch date or timeframe?";
    }
    if (topic.includes("copy") || topic.includes("assets")) {
      return "Will you be sharing the final text and images, or should that be part of the scope?";
    }
    if (topic.includes("hosting") || topic.includes("domain")) {
      return "Do you already have a domain and hosting set up, or would you like help with that?";
    }
    if (topic.includes("features") || topic.includes("integrations")) {
      return "Are there any specific features you definitely need, like forms, bookings, or payments?";
    }
    if (topic.includes("definition of done") || topic.includes("revision")) {
      return "How many rounds of revisions do you usually expect before signing off?";
    }
    if (topic.includes("cms") || topic.includes("admin")) {
      return "Do you need an easy way for your team to edit text or add posts later?";
    }
    if (topic.includes("purpose") || topic.includes("audience")) {
      return "Who is the main audience for this, and what's the main goal you want it to achieve?";
    }
    if (topic.includes("visual style") || topic.includes("reference")) {
      return "Do you have a couple of websites or styles you already like as a starting point?";
    }
    return `What do you have in mind for ${topic}?`;
  }

  const cleaned = cleanSentence(raw);
  return `${cleaned}?`;
}

function summarizeContextClause(analysis: AnalysisResult): string {
  const title = analysis.projectTitle.trim();
  const isGeneric =
    !title ||
    title.length > 52 ||
    title.toLowerCase().includes("request") ||
    title.toLowerCase().includes("brief");

  if (isGeneric) {
    return `your ${analysis.detectedDomainLabel.toLowerCase()} project`;
  }
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/**
 * Generates natural, human client messages tailored to Email or WhatsApp.
 * - No multiple-choice quiz options.
 * - No bracketed placeholders like [Your Name] or rigid form headers.
 * - Adapts naturally whether 0, 1, or 5 open questions remain.
 */
export function composeClientReply(
  analysis: AnalysisResult,
  channel: ReplyChannel,
  tone: ReplyTone,
  maxQuestions = 5
): ComposedReply {
  const selected = analysis.clientQuestions
    .filter((q) => q.includeInReply)
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "Blocker" ? -1 : 1));

  const includedQuestions = selected.slice(0, Math.max(1, maxQuestions));
  const questions = includedQuestions.map(turnQuestionNatural);
  const projectRef = summarizeContextClause(analysis);

  const confirmedSummary = analysis.auditItems
    .filter(
      (item) =>
        item.status === "Confirmed" &&
        (item.quoteVerified || item.provenance === "Confirmed (Manual)")
    )
    .slice(0, 3)
    .map((item) => item.summary.replace(/\.$/, "").trim())
    .filter((s) => s.length > 0 && s.length <= 48);

  const subject =
    tone === "formal"
      ? `Details needed before quoting ${projectRef}`
      : questions.length === 1
        ? `Quick question on ${projectRef}`
        : `A few questions about ${projectRef}`;

  // When nothing is left to ask, produce a crisp ready-to-quote note.
  if (questions.length === 0) {
    if (channel === "dm") {
      return {
        subject,
        body:
          tone === "formal"
            ? `Thank you for confirming everything for ${projectRef}. I have what I need to prepare your estimate and timeline, and I will send that over shortly.`
            : `Thanks for confirming those details on ${projectRef}. I have everything I need now and will send over your quote and timeline shortly.`,
        includedQuestions,
      };
    }

    return {
      subject: `Ready to quote ${projectRef}`,
      body:
        tone === "formal"
          ? `Hello,\n\nThank you for clarifying the scope for ${projectRef}. I have everything required to prepare a clear proposal, schedule, and fixed fee, and I will follow up with that document shortly.`
          : `Hi,\n\nThanks for sending over those details for ${projectRef}. Everything I need to put together an accurate quote and timeline is clear now, so I will share the proposal shortly.`,
      includedQuestions,
    };
  }

  // WHATSAPP: short, relaxed, real-text pacing
  if (channel === "dm") {
    const opener =
      tone === "formal"
        ? `Hello, thanks for reaching out regarding ${projectRef}. Before I prepare a written quote, could you share a bit more on the following?`
        : tone === "direct"
          ? `Hey, thanks for reaching out about ${projectRef}. Before I put a quote together, a quick couple of things:`
          : `Hey, thanks for sending over ${projectRef}. Just want to double-check a few details before I share a proper quote:`;

    const bodyQuestions =
      questions.length === 1
        ? questions[0] ?? ""
        : questions.map((q) => `– ${q}`).join("\n");

    const closer =
      tone === "formal"
        ? "Whenever you have a moment, just reply here and I will follow up with a clear estimate and timeline."
        : "No need for anything formal — short replies are totally fine, or let me know if a quick call is easier.";

    return {
      subject,
      body: `${opener}\n\n${bodyQuestions}\n\n${closer}`,
      includedQuestions,
    };
  }

  // EMAIL: clean prose, weaves context naturally when available, zero placeholders
  const contextNote =
    confirmedSummary.length >= 2
      ? ` Based on what you've shared so far (${confirmedSummary.slice(0, 2).join(", ")}), I have a good picture of the direction.`
      : "";

  const opener =
    tone === "formal"
      ? `Hello,\n\nThank you for getting in touch regarding ${projectRef}.${contextNote} To prepare an accurate scope, timeline, and fixed estimate, could you clarify the points below?`
      : tone === "direct"
        ? `Hi,\n\nThanks for sending through ${projectRef}.${contextNote} Before I send a firm quote, could you let me know:`
        : `Hi,\n\nThanks for reaching out about ${projectRef}.${contextNote} So I can give you an accurate quote without guessing on anything important, could you share a quick answer on these?`;

  const questionBlock =
    questions.length === 1
      ? questions[0] ?? ""
      : questions.map((q, i) => `${i + 1}. ${q}`).join("\n\n");

  const closer =
    tone === "formal"
      ? "Once those details are confirmed, I will send through a written quote and proposed schedule. If it would be easier to cover this on a brief call, please let me know a time that suits you."
      : tone === "direct"
        ? "As soon as you reply, I can put together a clear quote and timeline."
        : "Brief notes in a reply work great, or we can hop on a short call if that's easier. Once we align on these, I will send over a clear quote and schedule.";

  return {
    subject,
    body: `${opener}\n\n${questionBlock}\n\n${closer}`,
    includedQuestions,
  };
}
