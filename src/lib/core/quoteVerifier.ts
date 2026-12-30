import type { AuditItem, QuoteSource, QuoteSpan, VerificationSummary } from "./schema";

export interface AmbiguityLexiconEntry {
  term: string;
  category: "timeline" | "aesthetic" | "complexity" | "quality" | "budget";
  riskExplanation: string;
}

/**
 * Deterministic Ambiguity Lexicon.
 * Catches subjective, unmeasurable terms even if the LLM misses them or runs in fallback mode.
 */
export const AMBIGUITY_LEXICON: AmbiguityLexiconEntry[] = [
  {
    term: "modern",
    category: "aesthetic",
    riskExplanation:
      '"Modern" means different things to everyone. Ask for 2–3 example sites before designing.',
  },
  {
    term: "simple",
    category: "complexity",
    riskExplanation:
      '"Simple" hides feature count — what feels simple to a client may still require auth, CMS, or responsive edge cases.',
  },
  {
    term: "clean",
    category: "aesthetic",
    riskExplanation:
      '"Clean" gives no guidance on layout density or typography. A quick reference link avoids rework.',
  },
  {
    term: "asap",
    category: "timeline",
    riskExplanation:
      '"ASAP" leaves urgency unspoken and invites rush-hour surprises. Confirm a calendar deadline.',
  },
  {
    term: "quickly",
    category: "timeline",
    riskExplanation:
      '"Quickly" could mean three days or three weeks. Lock in a real target date before starting.',
  },
  {
    term: "fast",
    category: "timeline",
    riskExplanation:
      '"Fast" is unmeasurable — clarify whether it refers to delivery turnaround or runtime performance metrics.',
  },
  {
    term: "soon",
    category: "timeline",
    riskExplanation:
      '"Soon" leaves kickoff and launch expectations unanchored. Confirm an exact target week or date.',
  },
  {
    term: "urgent",
    category: "timeline",
    riskExplanation:
      '"Urgent" may imply weekend or rush work without an agreed rush fee or milestone date.',
  },
  {
    term: "rush",
    category: "timeline",
    riskExplanation:
      '"Rush" implies expedited scheduling — confirm exact deadline and any rush surcharge.',
  },
  {
    term: "cheap",
    category: "budget",
    riskExplanation:
      '"Cheap" lacks a numeric envelope and signals misaligned quality expectations. Establish a concrete budget range.',
  },
  {
    term: "easy",
    category: "complexity",
    riskExplanation:
      '"Easy" often masks UX, edge-case, or accessibility work. Define concrete user flows and acceptance criteria.',
  },
  {
    term: "basic",
    category: "complexity",
    riskExplanation:
      '"Basic" means different things per stakeholder — explicitly enumerate included vs. excluded features.',
  },
  {
    term: "responsive",
    category: "quality",
    riskExplanation:
      '"Responsive" needs target device breakpoints (mobile, tablet, desktop) and supported browser versions.',
  },
  {
    term: "nice",
    category: "aesthetic",
    riskExplanation:
      '"Nice" is non-actionable feedback — request visual references or brand guidelines instead.',
  },
  {
    term: "professional",
    category: "quality",
    riskExplanation:
      '"Professional" varies widely by industry — confirm target audience and concrete benchmarks.',
  },
  {
    term: "sleek",
    category: "aesthetic",
    riskExplanation:
      '"Sleek" suggests visual polish without specifying motion, typography, or layout expectations.',
  },
  {
    term: "intuitive",
    category: "complexity",
    riskExplanation:
      '"Intuitive" is subjective — tie it to concrete user flows, onboarding steps, or usability sign-off criteria.',
  },
  {
    term: "user-friendly",
    category: "complexity",
    riskExplanation:
      '"User-friendly" does not specify flows, accessibility level (WCAG), or mobile support.',
  },
  {
    term: "scalable",
    category: "quality",
    riskExplanation:
      '"Scalable" can range from 100 to 1M users — clarify expected traffic/load and architecture expectations.',
  },
  {
    term: "premium",
    category: "aesthetic",
    riskExplanation:
      '"Premium" often implies custom photography, animation, or typography licenses not yet budgeted.',
  },
  {
    term: "minimal",
    category: "aesthetic",
    riskExplanation:
      '"Minimal" can still hide heavy micro-interactions or art direction requirements. Confirm visual references.',
  },
  {
    term: "fresh",
    category: "aesthetic",
    riskExplanation:
      '"Fresh" lacks concrete direction — ask what feels outdated in the current brand/product.',
  },
  {
    term: "punchy",
    category: "quality",
    riskExplanation:
      '"Punchy" is subjective pacing feedback — share 1–2 example edits/reels to align on rhythm and cuts.',
  },
];

interface NormalizedTextMap {
  normalized: string;
  /** Maps each char index in `normalized` back to its index in the original string. */
  toOriginal: number[];
}

/**
 * Lowercases and collapses consecutive whitespace into single spaces while preserving
 * an exact character-offset mapping back to the original unnormalized text.
 */
function buildNormalizedMap(source: string): NormalizedTextMap {
  const chars: string[] = [];
  const toOriginal: number[] = [];
  let inWhitespace = false;

  for (let i = 0; i < source.length; i++) {
    const rawChar = source[i];
    if (rawChar === undefined) continue;
    const isWs = /\s/.test(rawChar);
    if (isWs) {
      if (chars.length > 0 && !inWhitespace) {
        chars.push(" ");
        toOriginal.push(i);
        inWhitespace = true;
      }
    } else {
      chars.push(rawChar.toLowerCase());
      toOriginal.push(i);
      inWhitespace = false;
    }
  }

  // Trim trailing single space if present
  if (chars.length > 0 && chars[chars.length - 1] === " ") {
    chars.pop();
    toOriginal.pop();
  }

  return { normalized: chars.join(""), toOriginal };
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Finds a case-insensitive, whitespace-normalized verbatim substring inside `source`
 * and returns exact character offsets in the ORIGINAL `source` string.
 */
export function findVerbatimSpan(
  source: string,
  quote: string,
  spanSource: QuoteSource = "original"
): QuoteSpan | null {
  const cleanQuote = normalizeQuery(quote);
  if (cleanQuote.length < 2 || source.trim().length === 0) return null;

  const { normalized, toOriginal } = buildNormalizedMap(source);
  const idx = normalized.indexOf(cleanQuote);
  if (idx === -1) return null;

  const lastNormIdx = idx + cleanQuote.length - 1;
  const startIndex = toOriginal[idx];
  const endCharStart = toOriginal[lastNormIdx];
  if (startIndex === undefined || endCharStart === undefined) return null;

  return {
    startIndex,
    endIndex: endCharStart + 1,
    source: spanSource,
  };
}

export interface DetectedVagueHit {
  entry: AmbiguityLexiconEntry;
  matchedText: string;
  span: QuoteSpan;
}

/**
 * Scans source text deterministically for vague/ambiguous terms from the Ambiguity Lexicon.
 */
export function detectVagueTerms(
  source: string,
  spanSource: QuoteSource = "original"
): DetectedVagueHit[] {
  const hits: DetectedVagueHit[] = [];
  const seen = new Set<string>();

  for (const entry of AMBIGUITY_LEXICON) {
    const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    const match = regex.exec(source);
    if (match && match[0] && !seen.has(entry.term)) {
      seen.add(entry.term);
      hits.push({
        entry,
        matchedText: match[0],
        span: {
          startIndex: match.index,
          endIndex: match.index + match[0].length,
          source: spanSource,
        },
      });
    }
  }

  return hits;
}

/**
 * Matches either a single verbatim quote or an ellipsis-joined quote ("..." or "…").
 * For multi-segment quotes, EVERY non-empty segment must exist verbatim in `source`;
 * returns the first segment's exact span when all segments match, or null otherwise.
 */
function findVerbatimOrEllipsisSpan(
  source: string,
  quote: string,
  spanSource: QuoteSource = "original"
): QuoteSpan | null {
  const rawSegments = quote.split(/(?:\.{3}|…)+/);
  const segments = rawSegments
    .map((s) => s.trim())
    .filter((s) => normalizeQuery(s).length >= 2);

  if (segments.length === 0) return null;

  let firstSpan: QuoteSpan | null = null;
  for (const segment of segments) {
    const segSpan = findVerbatimSpan(source, segment, spanSource);
    if (!segSpan) return null;
    if (!firstSpan) firstSpan = segSpan;
  }

  return firstSpan;
}

/**
 * Post-processes every AuditItem against source text (and optional follow-up transcript).
 * - Verifies verbatim quotes deterministically with exact highlight offsets.
 * - Flags fabricated/mismatched quotes as `quoteVerified: false` + `Unverified Quote`.
 * - Enforces Zero-Assumption rule: `Missing` items always have summary `"To be confirmed"`.
 * - Attaches deterministic vague-term hits so LLM omissions never slip through.
 */
export function verifyAuditItems(
  items: AuditItem[],
  originalSource: string,
  followUpSource = ""
): { items: AuditItem[]; summary: VerificationSummary } {
  const allVagueHits = detectVagueTerms(originalSource, "original");
  const vagueTermsFound = allVagueHits.map((h) => h.entry.term);

  let totalQuotedItems = 0;
  let verifiedQuotes = 0;
  let unverifiedQuotes = 0;

  const verifiedItems = items.map((item) => {
    // Manual confirmations are explicitly user-verified — preserve provenance and status.
    if (item.provenance === "Confirmed (Manual)") {
      return {
        ...item,
        quoteVerified: true,
      };
    }

    if (item.status === "Missing") {
      return {
        ...item,
        summary: "To be confirmed",
        verbatimQuote: "",
        quoteVerified: false,
        quoteSpan: null,
        provenance: "Not Provided" as const,
      };
    }

    const quote = item.verbatimQuote.trim();
    const isFollowUp = item.provenance === "Confirmed (Follow-Up)";

    if (quote.length === 0) {
      totalQuotedItems += 1;
      unverifiedQuotes += 1;
      return {
        ...item,
        quoteVerified: false,
        quoteSpan: null,
        provenance: "Unverified Quote" as const,
        riskExplanation:
          item.riskExplanation ||
          "No verbatim quote was attached to verify this claim. Confirm directly with the client or source text.",
      };
    }

    totalQuotedItems += 1;
    // Try preferred source first, then cross-check the other transcript.
    let span: QuoteSpan | null = null;
    if (isFollowUp && followUpSource) {
      span =
        findVerbatimOrEllipsisSpan(followUpSource, quote, "followup") ??
        findVerbatimOrEllipsisSpan(originalSource, quote, "original");
    } else {
      span =
        findVerbatimOrEllipsisSpan(originalSource, quote, "original") ??
        (followUpSource ? findVerbatimOrEllipsisSpan(followUpSource, quote, "followup") : null);
    }

    // Extract vague terms actually present inside this item's quote
    const itemVagueHits = detectVagueTerms(quote, span?.source ?? "original").map(
      (h) => h.entry.term
    );

    if (!span) {
      unverifiedQuotes += 1;
      return {
        ...item,
        quoteVerified: false,
        quoteSpan: null,
        provenance: "Unverified Quote" as const,
        detectedVagueTerms: Array.from(new Set([...item.detectedVagueTerms, ...itemVagueHits])),
        riskExplanation:
          item.riskExplanation ||
          `Quote "${quote.slice(0, 60)}" could not be verified verbatim in the source text. Review before treating as confirmed.`,
      };
    }

    verifiedQuotes += 1;
    return {
      ...item,
      quoteVerified: true,
      quoteSpan: span,
      detectedVagueTerms: Array.from(new Set([...item.detectedVagueTerms, ...itemVagueHits])),
      provenance:
        item.status === "Confirmed"
          ? isFollowUp || span.source === "followup"
            ? ("Confirmed (Follow-Up)" as const)
            : ("Confirmed (AI)" as const)
          : ("Needs Clarification" as const),
    };
  });

  return {
    items: verifiedItems,
    summary: {
      totalQuotedItems,
      verifiedQuotes,
      unverifiedQuotes,
      lexiconTermsCaught: vagueTermsFound,
    },
  };
}
