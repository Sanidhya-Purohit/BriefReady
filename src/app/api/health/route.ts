import { NextResponse } from "next/server";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isGeminiConfigured();
  return NextResponse.json(
    {
      status: "ok",
      mode: configured ? "gemini" : "fallback",
      model: configured ? getConfiguredGeminiModel() : "local-deterministic-v1",
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
