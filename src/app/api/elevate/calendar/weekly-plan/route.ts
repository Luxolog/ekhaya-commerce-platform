import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { completeElevateAiUsage, releaseElevateAiUsage, reserveElevateAiUsage } from "@/lib/elevate/usage";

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

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    if (process.env.ELEVATE_AI_GENERATION_ENABLED !== "true" || !process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "AI generation is not enabled for this environment yet." }, { status: 503 });
    }
    let body: { focus?: unknown };
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const focus = typeof body.focus === "string" ? body.focus.trim().slice(0, 1000) : "";
    const sql = elevateDb();
    const profiles = await sql`
      SELECT business_name, business_description, industry, target_customers, brand_voice,
             preferred_languages, business_objectives, approved_product_facts, prohibited_claims,
             brand_positioning, brand_guidelines, marketing_preferences
      FROM elevate_business_profiles WHERE owner_user_id = ${user.id} LIMIT 1
    `;
    if (!profiles[0]) return NextResponse.json({ error: "Save your business profile before planning content." }, { status: 409 });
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
      if (code === "AI_QUOTA_EXCEEDED") return NextResponse.json({ error: "Your monthly AI generation allowance has been used." }, { status: 429 });
      if (code === "AI_RATE_LIMITED") return NextResponse.json({ error: "Please wait a minute before generating another plan." }, { status: 429 });
      throw error;
    }

    const instructions = [
      "You are Ekhaya Elevate, a marketing planner for South African small businesses.",
      "Create exactly seven practical social content ideas for seven consecutive days.",
      "Use only the supplied business profile, saved product facts and focus. Never invent prices, discounts, ingredients, specifications, certifications, testimonials, guarantees, stock, locations or customer results.",
      "If a necessary fact is missing, omit it or use [confirm detail].",
      "Return valid JSON only: an array of exactly seven objects, each with string fields title, platform, and body.",
      "Platform must be one of facebook, instagram, linkedin, tiktok, whatsapp, website.",
      "Each body must be a complete draft, not a publication instruction. Nothing is to be published or sent."
    ].join(" ");
    const input = JSON.stringify({ profile: profiles[0], verified_products: products, campaign_focus: focus });
    let entries: { title: string; platform: string; body: string; scheduled_for: string }[] = [];
    let inputTokens: number | null = null;
    let outputTokens: number | null = null;
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, instructions, input, max_output_tokens: 2200 }),
        cache: "no-store",
        signal: AbortSignal.timeout(60000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        await releaseElevateAiUsage(reservation, model, `provider_http_${response.status}`);
        return NextResponse.json({ error: "The AI provider could not create your weekly plan." }, { status: 502 });
      }
      const output = readProviderText(result as ProviderResult);
      const clean = output.replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
      const parsed = JSON.parse(clean);
      const allowed = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website"];
      if (!Array.isArray(parsed) || parsed.length !== 7 || parsed.some(item =>
        !item || typeof item.title !== "string" || !item.title.trim() ||
        typeof item.body !== "string" || !item.body.trim() ||
        !allowed.includes(String(item.platform).toLowerCase())
      )) throw new Error("INVALID_WEEKLY_PLAN");
      const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const [year, month, day] = localDate.split("-").map(Number);
      entries = parsed.map((item, index) => {
        const date = new Date(Date.UTC(year, month - 1, day + index));
        const dateKey = date.toISOString().slice(0, 10);
        return { title: item.title.trim().slice(0, 240), platform: String(item.platform).toLowerCase(), body: item.body.trim().slice(0, 5000), scheduled_for: dateKey + "T09:00:00+02:00" };
      });
      inputTokens = typeof result.usage?.input_tokens === "number" ? result.usage.input_tokens : null;
      outputTokens = typeof result.usage?.output_tokens === "number" ? result.usage.output_tokens : null;
    } catch (error) {
      const code = error instanceof Error && error.message === "INVALID_WEEKLY_PLAN" ? "invalid_weekly_plan" : "provider_request_failed";
      await releaseElevateAiUsage(reservation, model, code).catch(() => undefined);
      if (error instanceof Error && error.name === "TimeoutError") return NextResponse.json({ error: "The weekly plan request timed out." }, { status: 504 });
      return NextResponse.json({ error: "The AI provider did not return a valid seven-day plan. No calendar entries were created." }, { status: 502 });
    }

    await completeElevateAiUsage(reservation, model, inputTokens, outputTokens);
    const rows = await sql`
      WITH source AS (
        SELECT * FROM jsonb_to_recordset(${JSON.stringify(entries)}::jsonb)
          AS x(title text, platform text, body text, scheduled_for text)
      ),
      drafts AS (
        INSERT INTO elevate_content_drafts (owner_user_id, channel, content_type, title, body, metadata)
        SELECT ${user.id}, platform, 'social_post', title, body,
          jsonb_build_object('source','elevate_weekly_plan','scheduled_for',scheduled_for)
        FROM source
        RETURNING id, channel, title, metadata
      )
      INSERT INTO elevate_content_calendar_entries
        (owner_user_id, content_draft_id, platform, title, scheduled_for, status, notes)
      SELECT ${user.id}, id, channel, title, (metadata->>'scheduled_for')::timestamptz,
        'draft', 'AI-generated weekly plan. Review and approve before use.'
      FROM drafts
      RETURNING id, content_draft_id, platform, title, scheduled_for, status
    `;
    await sql`
      INSERT INTO elevate_analytics_events (owner_user_id, event_type, source, metadata)
      VALUES (${user.id}, 'weekly_plan_generated', 'elevate_ai', ${JSON.stringify({ count: rows.length })}::jsonb)
    `;
    return NextResponse.json({ entries: rows, usage: { input_tokens: inputTokens, output_tokens: outputTokens } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to plan Elevate content." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to create a weekly content plan." }, { status: 500 });
  }
}
