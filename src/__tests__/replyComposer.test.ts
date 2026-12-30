import { describe, expect, it } from "vitest";
import { runFallbackAnalysis } from "@/lib/core/fallbackParser";
import { composeClientReply } from "@/lib/core/replyComposer";

describe("composeClientReply title casing", () => {
  it("preserves capitalization of project titles in Email subject and opening line", () => {
    const analysis = {
      ...runFallbackAnalysis("Need a brand refresh"),
      projectTitle: "Coffee Roastery Brand Refresh",
    };

    const reply = composeClientReply(analysis, "email", "warm");
    expect(reply.subject).toContain("Coffee Roastery Brand Refresh");
    expect(reply.body).toContain("Coffee Roastery Brand Refresh");
    expect(reply.subject).not.toContain("coffee Roastery");
    expect(reply.body).not.toContain("coffee Roastery");
  });
});
