import { describe, expect, it } from "vitest";
import { cleanChatTimestamps } from "@/lib/core/chatCleaner";

describe("cleanChatTimestamps", () => {
  it("strips WhatsApp bracket timestamps and email quote markers", () => {
    const raw = `[14/12, 09:41] Maya: Need a logo ASAP
[14/12, 09:42] Maya: Clean and modern
On Tue, Dec 14, 2026 at 9:41 AM Maya wrote:
> Can we launch next month?
Sent from my iPhone`;

    const res = cleanChatTimestamps(raw);
    expect(res.changed).toBe(true);
    expect(res.removedArtifacts).toBeGreaterThanOrEqual(4);
    expect(res.cleanedText).not.toContain("[14/12, 09:41]");
    expect(res.cleanedText).not.toContain("Sent from my iPhone");
    expect(res.cleanedText).toContain("Maya: Need a logo ASAP");
    expect(res.cleanedText).toContain("Can we launch next month?");
  });
});
