import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";
import { releaseElevateAiUsage, reserveElevateAiUsage, saveElevateMarketReport } from "@/lib/elevate/usage";

type ProviderResult = {
  output_text?: unknown;
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  usage?: { input_tokens?: unknown; output_tokens?: unknown };
};

function readProviderText(result: ProviderResult): string {
  if (typeof result.output_text === "string") return result.output_text.trim();
  if (!Array.isArray(result.output)) return "";
  return result.output.flatMap(item =>
    item.type === "message" && Array.isArray(item.content)
      ? item.content.filter(part => part.type === "output_text" && typeof part.text === "string").map(part => part.text as string)
      : []
  ).join("\n").trim();
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "intelligence_insights");
    if (denied) return denied;
    const reports = await elevateDb()`
      SELECT id, report_type, query, findings, sources, evidence_type, created_at
      FROM elevate_marketing_research_reports
      WHERE owner_user_id = ${user.id}
      ORDER BY created_at DESC LIMIT 50
    `;
    return NextResponse.json({ reports }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to view your market research." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to load market research reports." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    if (process.env.ELEVATE_AI_GENERATION_ENABLED !== "true" || !process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "AI market analysis is not enabled for this environment yet." }, { status: 503 });
    }
    let body: { query?: unknown; source_notes?: unknown };
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const query = typeof body.query === "string" ? body.query.trim().slice(0, 1600) : "";
    const sourceNotes = typeof body.source_notes === "string" ? body.source_notes.trim().slice(0, 4000) : "";
    if (query.length < 8) return NextResponse.json({ error: "Enter a more specific market or competitor research question." }, { status: 400 });
    const sql = elevateDb();
    const profiles = await sql`
      SELECT business_name, business_description, industry, target_customers, target_markets,
             brand_voice, business_objectives, brand_positioning, brand_guidelines, marketing_preferences
      FROM elevate_business_profiles
      WHERE owner_user_id = ${user.id} LIMIT 1
    `;
    if (!profiles[0]) return NextResponse.json({ error: "Save your business profile before running market analysis." }, { status: 409 });
    const products = await sql`
      SELECT product_name, product_description, category, selling_price, verified_specifications, approved_benefits
      FROM elevate_products WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 20
    `;
    const model = process.env.OPENAI_MARKETING_MODEL || "gpt-4.1-mini";
    const requestId = randomUUID();
    let reservation;
    try { reservation = await reserveElevateAiUsage(user.id, requestId); }
    catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "AI_QUOTA_EXCEEDED") return NextResponse.json({ error: "Your monthly AI allowance has been used." }, { status: 429 });
      if (code === "AI_RATE_LIMITED") return NextResponse.json({ error: "Please wait a minute before running another analysis." }, { status: 429 });
      throw error;
    }
    const instructions = [
      "You are Ekhaya Elevate's market strategy analyst.",
      "Analyse only the business profile, product facts and user-supplied research notes provided.",
      "Do not claim to have browsed the web or verified current market data. Do not invent competitor names, market sizes, prices, search volumes, trends, statistics or customer behaviour.",
      "Separate user-supplied facts from strategic hypotheses. Label keyword suggestions as ideas, never as measured search-volume data.",
      "Identify opportunities, positioning questions, risks, next research steps and practical marketing experiments.",
      "State clearly what information is missing and what should be independently verified.",
      "Return concise, structured plain text suitable for a saved research report."
    ].join(" ");
    let analysis = "";
    let inputTokens: number | null = null;
    let outputTokens: number | null = null;
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, instructions, input: JSON.stringify({ profile: profiles[0], products, research_question: query, user_supplied_notes: sourceNotes }), max_output_tokens: 1200 }),
        cache: "no-store",
        signal: AbortSignal.timeout(45000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        await releaseElevateAiUsage(reservation, model, `provider_http_${response.status}`, "market_intelligence");
        return NextResponse.json({ error: "The AI provider could not complete the market analysis." }, { status: 502 });
      }
      analysis = readProviderText(result as ProviderResult);
      inputTokens = typeof result.usage?.input_tokens === "number" ? result.usage.input_tokens : null;
      outputTokens = typeof result.usage?.output_tokens === "number" ? result.usage.output_tokens : null;
      if (!analysis) {
        await releaseElevateAiUsage(reservation, model, "empty_provider_response", "market_intelligence");
        return NextResponse.json({ error: "The AI provider returned an empty analysis." }, { status: 502 });
      }
    } catch (error) {
      await releaseElevateAiUsage(reservation, model, "provider_request_failed", "market_intelligence").catch(() => undefined);
      if (error instanceof Error && error.name === "TimeoutError") return NextResponse.json({ error: "The market analysis request timed out." }, { status: 504 });
      throw error;
    }
    const report = await saveElevateMarketReport({
      reservation,
      model,
      inputTokens,
      outputTokens,
      query,
      findings: { analysis, source_notes: sourceNotes, disclaimer: "AI-generated analysis based on supplied information; not independently verified." },
    });
    return NextResponse.json({ report, usage: { input_tokens: inputTokens, output_tokens: outputTokens } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to use market intelligence." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to run market analysis." }, { status: 500 });
  }
}
