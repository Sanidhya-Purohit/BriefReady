import { NextResponse } from "next/server";
import { runFallbackAnalysis } from "@/lib/core/fallbackParser";
import { AnalyzeRequestSchema } from "@/lib/core/schema";
import { validateAttachmentMagicBytes } from "@/lib/server/fileSecurity";
import { analyzeWithGemini, isGeminiConfigured } from "@/lib/server/gemini";
import { checkRateLimit, getClientIp } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`analyze:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${limit.retryAfterSeconds}s.` },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const { text, preferredDomain, attachment } = parsed.data;
  if (text.trim().length === 0 && !attachment) {
    return NextResponse.json(
      { error: "Provide a client request message or attach a PNG/JPG/WEBP/PDF file." },
      { status: 400 }
    );
  }

  if (attachment) {
    const check = validateAttachmentMagicBytes(attachment);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
  }

  if (!isGeminiConfigured()) {
    if (attachment && text.trim().length === 0) {
      return NextResponse.json(
        {
          error:
            "Image/PDF OCR requires GEMINI_API_KEY on the server. Paste text or upload a .txt/.md/.docx file for Local Fallback Mode.",
        },
        { status: 422 }
      );
    }
    const fallback = runFallbackAnalysis(
      text,
      preferredDomain,
      "GEMINI_API_KEY not configured — running in Local Deterministic Fallback Mode."
    );
    return NextResponse.json(fallback, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const result = await analyzeWithGemini({ text, preferredDomain, attachment });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown AI error";
    console.error("[BriefReady] Gemini analyze failed, falling back:", detail);

    if (attachment && text.trim().length === 0) {
      return NextResponse.json(
        {
          error:
            "Live multimodal analysis failed temporarily. Please retry or paste the text directly.",
        },
        { status: 502 }
      );
    }

    const fallback = runFallbackAnalysis(
      text,
      preferredDomain,
      "Live AI service temporarily unavailable — showing Local Deterministic Fallback results."
    );
    return NextResponse.json(fallback, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
