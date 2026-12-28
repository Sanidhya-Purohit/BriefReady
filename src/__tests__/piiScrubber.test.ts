import { describe, expect, it } from "vitest";
import { scrubPii } from "@/lib/core/piiScrubber";

describe("piiScrubber", () => {
  it("redacts emails, URLs, and phone numbers locally and returns accurate counts", () => {
    const input =
      "Email alex@studio.example or visit https://studio.example/brief or call +1 555-234-8910. Budget is $4,500 by 2027.";
    const res = scrubPii(input);
    expect(res.scrubbedText).toContain("[CLIENT_EMAIL]");
    expect(res.scrubbedText).toContain("[CLIENT_URL]");
    expect(res.scrubbedText).toContain("[CLIENT_PHONE]");
    // Must not falsely redact budgets or years
    expect(res.scrubbedText).toContain("$4,500");
    expect(res.scrubbedText).toContain("2027");
    expect(res.redactedCount).toBe(3);
  });

  it("optionally masks @handles without double-counting email addresses", () => {
    const input = "Ping @maya_studio or mail maya@coffee.co";
    const res = scrubPii(input, true);
    expect(res.scrubbedText).toContain("[CLIENT_HANDLE]");
    expect(res.scrubbedText).toContain("[CLIENT_EMAIL]");
    expect(res.breakdown.handles).toBe(1);
    expect(res.breakdown.emails).toBe(1);
  });
});
