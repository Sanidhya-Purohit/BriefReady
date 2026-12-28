import { NextResponse } from "next/server";
import { runFallbackFollowUp } from "@/lib/core/fallbackParser";
import { ResolveFollowUpRequestSchema } from "@/lib/core/schema";
import { isGeminiConfigured, resolveFollowUpWithGemini } from "@/lib/server/gemini";
import { checkRateLimit, getClientIp } from "@/lib/server/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`followup:${ip}`);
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

  const parsed = ResolveFollowUpRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid follow-up payload.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const { currentAnalysis, followUpText, roundNumber = 1 } = parsed.data;

  if (!isGeminiConfigured()) {
    const fallback = runFallbackFollowUp(
      currentAnalysis,
      followUpText,
      roundNumber,
      "GEMINI_API_KEY not configured — follow-up resolved in Local Deterministic Fallback Mode."
    );
    return NextResponse.json(
      { analysis: fallback.updated, diff: fallback.diff },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const result = await resolveFollowUpWithGemini({
      current: currentAnalysis,
      followUpText,
      roundNumber,
    });
    return NextResponse.json(
      { analysis: result.updated, diff: result.diff },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown AI error";
    console.error("[BriefReady] Gemini follow-up failed, falling back:", detail);

    const fallback = runFallbackFollowUp(
      currentAnalysis,
      followUpText,
      roundNumber,
      "Live AI service temporarily unavailable — follow-up resolved in Local Deterministic Fallback Mode."
    );
    return NextResponse.json(
      { analysis: fallback.updated, diff: fallback.diff },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
