export interface ChatCleanResult {
  cleanedText: string;
  removedArtifacts: number;
  changed: boolean;
}

/**
 * Cleans common WhatsApp, Slack, Discord, and forwarded email header noise
 * while preserving the client's exact wording so verbatim quotes stay reliable.
 */
export function cleanChatTimestamps(raw: string): ChatCleanResult {
  let removed = 0;

  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const cleanedLines: string[] = [];

  for (const originalLine of lines) {
    let line = originalLine;

    // WhatsApp bracket format: [14/12, 09:41] Maya: message
    const waBracket = line.match(
      /^\s*\[\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?,?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\]\s*/
    );
    if (waBracket) {
      line = line.slice(waBracket[0].length);
      removed += 1;
    }

    // WhatsApp dash format: 14/12/2026, 09:41 - Maya: message
    const waDash = line.match(
      /^\s*\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?:\s*(?:AM|PM|am|pm))?\s*[-–]\s*/
    );
    if (waDash) {
      line = line.slice(waDash[0].length);
      removed += 1;
    }

    // Slack inline timestamp: "Alex  2:22 PM" or "[2:22 PM]"
    const slackInline = line.match(
      /^\s*\[?\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)\]?\s*/
    );
    if (slackInline && slackInline[0].trim().length > 0) {
      line = line.slice(slackInline[0].length);
      removed += 1;
    }

    // Strip trailing Slack "  2:22 PM" standalone line
    if (/^\s*(?:Yesterday|Today|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+at\s+\d{1,2}:\d{2}\s*(?:AM|PM)?\s*$/i.test(line)) {
      removed += 1;
      continue;
    }

    // Drop email forwarding separators like "On Tue, Dec 14, 2026 at 9:41 AM ... wrote:"
    if (/^\s*On\s+[A-Z][a-z]{2},?\s+.+\s+wrote:\s*$/i.test(line)) {
      removed += 1;
      continue;
    }

    // Drop leading quoted-reply angle bracket marker
    if (/^\s*>{1,3}\s?/.test(line)) {
      line = line.replace(/^\s*>{1,3}\s?/, "");
      removed += 1;
    }

    // Drop boilerplate email signatures separator
    if (/^\s*Sent from my (?:iPhone|iPad|Android|Galaxy|Pixel).*$/i.test(line)) {
      removed += 1;
      continue;
    }

    cleanedLines.push(line.trimEnd());
  }

  // Collapse 3+ blank lines to max 1 blank line
  const cleanedText = cleanedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    cleanedText,
    removedArtifacts: removed,
    changed: cleanedText !== raw.trim(),
  };
}
