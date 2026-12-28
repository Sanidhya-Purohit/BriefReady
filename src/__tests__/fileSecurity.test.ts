import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { validateAttachmentMagicBytes } from "@/lib/server/fileSecurity";

describe("fileSecurity magic-byte validation", () => {
  it("accepts a real PNG signature", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const res = validateAttachmentMagicBytes({
      name: "chat.png",
      mimeType: "image/png",
      base64Data: pngHeader.toString("base64"),
    });
    expect(res.valid).toBe(true);
  });

  it("accepts a real PDF signature", () => {
    const pdfHeader = Buffer.from("%PDF-1.7\n1 0 obj", "ascii");
    const res = validateAttachmentMagicBytes({
      name: "brief.pdf",
      mimeType: "application/pdf",
      base64Data: pdfHeader.toString("base64"),
    });
    expect(res.valid).toBe(true);
  });

  it("rejects spoofed MIME type (plain text masquerading as PNG)", () => {
    const fakePng = Buffer.from("not actually a png file", "ascii");
    const res = validateAttachmentMagicBytes({
      name: "evil.png",
      mimeType: "image/png",
      base64Data: fakePng.toString("base64"),
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("signature does not match");
  });
});
