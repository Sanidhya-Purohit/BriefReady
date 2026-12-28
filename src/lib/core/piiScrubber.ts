export interface PiiScrubResult {
  scrubbedText: string;
  redactedCount: number;
  breakdown: {
    emails: number;
    phones: number;
    urls: number;
    handles: number;
  };
}

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const URL_REGEX = /\bhttps?:\/\/[^\s<>)"']+/gi;
// Matches international & domestic phone numbers while avoiding short numbers like "$4,500", "2027", "16:9"
const PHONE_REGEX =
  /(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{3}[\s.-])\d{3,4}[\s.-]?\d{3,4}(?!\w)/g;
// Matches @handles not preceded by word characters (so emails aren't double-counted)
const HANDLE_REGEX = /(?<![\w.])@[a-zA-Z0-9_]{3,30}\b/g;

/**
 * Deterministic client-side PII redactor.
 * Runs strictly in the browser BEFORE any payload leaves for /api/analyze.
 */
export function scrubPii(input: string, maskHandles = false): PiiScrubResult {
  let emails = 0;
  let urls = 0;
  let phones = 0;
  let handles = 0;

  let text = input.replace(EMAIL_REGEX, () => {
    emails += 1;
    return "[CLIENT_EMAIL]";
  });

  text = text.replace(URL_REGEX, () => {
    urls += 1;
    return "[CLIENT_URL]";
  });

  text = text.replace(PHONE_REGEX, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) return match;
    phones += 1;
    return "[CLIENT_PHONE]";
  });

  if (maskHandles) {
    text = text.replace(HANDLE_REGEX, () => {
      handles += 1;
      return "[CLIENT_HANDLE]";
    });
  }

  return {
    scrubbedText: text,
    redactedCount: emails + urls + phones + handles,
    breakdown: { emails, phones, urls, handles },
  };
}
