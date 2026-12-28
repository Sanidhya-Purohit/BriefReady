import "server-only";
import { MAX_FILE_BYTES, type AnalyzeAttachment } from "@/lib/core/schema";

export interface MagicByteValidationResult {
  valid: boolean;
  error?: string;
  byteLength?: number;
}

/**
 * Verifies decoded base64 file bytes against real magic-byte signatures
 * so spoofed MIME types or malicious disguised files are rejected server-side.
 */
export function validateAttachmentMagicBytes(
  attachment: AnalyzeAttachment
): MagicByteValidationResult {
  // Strip any accidental data URL prefix defensively
  const rawBase64 = attachment.base64Data.includes(",")
    ? (attachment.base64Data.split(",")[1] ?? "")
    : attachment.base64Data;

  if (!/^[A-Za-z0-9+/=\s]+$/.test(rawBase64)) {
    return { valid: false, error: "Attachment contains invalid base64 data." };
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(rawBase64.replace(/\s/g, ""), "base64");
  } catch {
    return { valid: false, error: "Could not decode attachment payload." };
  }

  if (buffer.byteLength === 0) {
    return { valid: false, error: "Attachment file is empty." };
  }

  if (buffer.byteLength > MAX_FILE_BYTES) {
    return {
      valid: false,
      error: `Attachment exceeds maximum allowed size of ${Math.round(MAX_FILE_BYTES / (1024 * 1024))}MB.`,
    };
  }

  const matchesPng =
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  const matchesJpeg =
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const matchesWebp =
    buffer.byteLength >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  const matchesPdf =
    buffer.byteLength >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";

  const ok =
    (attachment.mimeType === "image/png" && matchesPng) ||
    (attachment.mimeType === "image/jpeg" && matchesJpeg) ||
    (attachment.mimeType === "image/webp" && matchesWebp) ||
    (attachment.mimeType === "application/pdf" && matchesPdf);

  if (!ok) {
    return {
      valid: false,
      error: `File signature does not match declared type (${attachment.mimeType}). Upload a valid PNG, JPG, WEBP, or PDF.`,
    };
  }

  return { valid: true, byteLength: buffer.byteLength };
}

/**
 * Strips any accidental data URL prefix before sending inlineData to Gemini.
 */
export function extractCleanBase64(base64Data: string): string {
  const raw = base64Data.includes(",") ? (base64Data.split(",")[1] ?? "") : base64Data;
  return raw.replace(/\s/g, "");
}
