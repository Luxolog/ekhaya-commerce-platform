import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    if (process.env.ELEVATE_AI_GENERATION_ENABLED !== "true" || !process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "AI generation is not enabled for this environment yet." }, { status: 503 });
    }

    const body = await request.json();
    const brief = typeof body.brief === "string" ? body.brief.trim().slice(0, 1800) : "";
    const channel = typeof body.channel === "string" ? body.channel.trim().slice(0, 40) : "";
    const language = typeof body.language === "string" ? body.language.trim().slice(0, 40) : "English";
    if (brief.length < 10) return NextResponse.json({ error: "Give the AI a little more detail about what you want to promote." }, { status: 400 });
    const allowed = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website"];
    if (!allowed.includes(channel)) return NextResponse.json({ error: "Choose a supported content channel." }, { status: 400 });

    const sql = elevateDb();
    const profiles = await sql`
      SELECT business_name, business_description, industry, target_customers,
             brand_voice, preferred_languages, business_objectives,
             approved_product_facts, prohibited_claims
      FROM elevate_business_profiles
      WHERE owner_user_id = ${user.id}
      LIMIT 1
    `;
    const profile = profiles[0];
    if (!profile) return NextResponse.json({ error: "Save your business profile before generating marketing content." }, { status: 409 });

    const model = process.env.OPENAI_MARKETING_MODEL || "gpt-4.1-mini";
    const instructions = [
      "You are Ekhaya Elevate, a careful marketing copy assistant for South African small businesses.",
      "Write useful, natural marketing copy in the requested language and channel format.",
      "Use only facts in the supplied business profile and brief. Never invent prices, discounts, product specifications, certifications, testimonials, guarantees, stock, locations or customer results.",
      "If a necessary fact is missing, omit it or insert a short [confirm detail] placeholder.",
      "Respect the brand voice and prohibited claims. Do not imply that this draft has been published.",
      "Return only the finished copy. Do not add analysis or claim that external research was performed."
    ].join(" ");

    const input = [
      "BUSINESS PROFILE:",
      JSON.stringify(profile),
      "",
      `CHANNEL: ${channel}`,
      `LANGUAGE: ${language}`,
      `CAMPAIGN BRIEF: ${brief}`
    ].join("\n");

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, instructions, input, max_output_tokens: 700 }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      return NextResponse.json({ error: "The AI provider could not complete this request. Please try again later." }, { status: 502 });
    }

    const generated = typeof result.output_text === "string"
      ? result.output_text.trim()
      : Array.isArray(result.output)
        ? result.output.flatMap((item: { type?: string; content?: Array<{ type?: string; text?: string }> }) =>
            item.type === "message" && Array.isArray(item.content)
              ? item.content.filter(part => part.type === "output_text" && typeof part.text === "string").map(part => part.text as string)
              : []
          ).join("\\n").trim()
        : "";
    if (!generated) return NextResponse.json({ error: "The AI provider returned an empty draft." }, { status: 502 });

    const usage = result.usage ?? {};
    const rows = await sql`
      INSERT INTO elevate_content_drafts (owner_user_id, channel, content_type, title, body, metadata)
      VALUES (
        ${user.id}, ${channel}, 'social_post', ${brief.slice(0, 120)},
        ${generated},
        ${JSON.stringify({ model, language, source: "elevate_ai_generation", input_tokens: usage.input_tokens ?? null, output_tokens: usage.output_tokens ?? null })}::jsonb
      )
      RETURNING id, channel, content_type, title, body, status, created_at, updated_at
    `;
    await sql`
      INSERT INTO elevate_ai_usage_events (owner_user_id, feature_code, model, input_tokens, output_tokens, status)
      VALUES (${user.id}, 'content_generation', ${model}, ${usage.input_tokens ?? null}, ${usage.output_tokens ?? null}, 'completed')
    `;
    return NextResponse.json({ draft: rows[0], usage: { input_tokens: usage.input_tokens ?? null, output_tokens: usage.output_tokens ?? null } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to generate Elevate content." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to generate content right now." }, { status: 500 });
  }
}
