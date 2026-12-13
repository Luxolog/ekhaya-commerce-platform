import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";
import {
  releaseElevateAiUsage,
  saveElevateGeneratedDraft,
  reserveElevateAiUsage,
  type ElevateUsageReservation,
} from "@/lib/elevate/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeTokenCount(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

export async function POST(request: NextRequest) {
  let activeReservation: ElevateUsageReservation | null = null;
  const activeModel = process.env.OPENAI_MARKETING_MODEL || "gpt-4.1-mini";
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "marketing_content"); if (denied) return denied;
    if (process.env.ELEVATE_AI_GENERATION_ENABLED !== "true" || !process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "AI generation is not enabled for this environment yet." }, { status: 503 });
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const brief = typeof body.brief === "string" ? body.brief.trim().slice(0, 1800) : "";
    const channel = typeof body.channel === "string" ? body.channel.trim().slice(0, 40) : "";
    const language = typeof body.language === "string" ? body.language.trim().slice(0, 40) : "English";
    const contentType = typeof body.content_type === "string" ? body.content_type.trim().slice(0, 40) : "social_post";
    const allowedContentTypes = ["social_post", "whatsapp_message", "promotion", "product_description", "ad_copy", "seo_metadata", "email_campaign"];
    if (!allowedContentTypes.includes(contentType)) return NextResponse.json({ error: "Choose a supported content format." }, { status: 400 });
    if (brief.length < 10) return NextResponse.json({ error: "Give the AI a little more detail about what you want to promote." }, { status: 400 });
    const allowed = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website"];
    if (!allowed.includes(channel)) return NextResponse.json({ error: "Choose a supported content channel." }, { status: 400 });

    const sql = elevateDb();
    const profiles = await sql`
      SELECT business_name, business_description, industry, target_customers,
             brand_voice, preferred_languages, business_objectives,
             approved_product_facts, prohibited_claims, brand_positioning,
             brand_guidelines, marketing_preferences
      FROM elevate_business_profiles
      WHERE owner_user_id = ${user.id}
      LIMIT 1
    `;
    const profile = profiles[0];
    if (!profile) return NextResponse.json({ error: "Save your business profile before generating marketing content." }, { status: 409 });

    const products = await sql`
      SELECT product_name, product_description, category, selling_price,
             verified_specifications, approved_benefits
      FROM elevate_products
      WHERE owner_user_id = ${user.id}
      ORDER BY updated_at DESC
      LIMIT 20
    `;

    const model = activeModel;
    const requestId = randomUUID();
    let reservation;
    try {
      reservation = await reserveElevateAiUsage(user.id, requestId);
      activeReservation = reservation;
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "AI_QUOTA_EXCEEDED") {
        return NextResponse.json({ error: "Your monthly AI generation allowance has been used. Please try again next month." }, { status: 429 });
      }
      if (code === "AI_RATE_LIMITED") {
        return NextResponse.json({ error: "You are generating content too quickly. Please wait a minute and try again." }, { status: 429 });
      }
      throw error;
    }

    const instructions = [
      "You are Ekhaya Elevate, a careful marketing copy assistant for South African small businesses.",
      "Write useful, natural marketing copy in the requested language, channel and content format.",
      "Supported formats include social posts, WhatsApp messages, promotions, product descriptions, advertising copy, SEO metadata and email campaign drafts.",
      "Use only facts in the supplied business profile, saved product records and user brief.",
      "Never invent prices, discounts, product specifications, certifications, testimonials, guarantees, stock, locations or customer results.",
      "If a necessary fact is missing, omit it or insert a short [confirm detail] placeholder.",
      "Respect the brand voice and prohibited claims. Do not imply that this draft has been published.",
      "Return only the finished copy. Do not add analysis or claim that external research was performed."
    ].join(" ");

    const input = [
      "BUSINESS PROFILE:",
      JSON.stringify(profile),
      "VERIFIED PRODUCT RECORDS:",
      JSON.stringify(products),
      "",
      `CHANNEL: ${channel}`,
      `LANGUAGE: ${language}`,
      `CONTENT FORMAT: ${contentType}`,
      `CAMPAIGN BRIEF: ${brief}`
    ].join("\n");

    let generated = "";
    let inputTokens: number | null = null;
    let outputTokens: number | null = null;
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, instructions, input, max_output_tokens: 700 }),
        cache: "no-store",
        signal: AbortSignal.timeout(45000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        await releaseElevateAiUsage(reservation, model, `provider_http_${response.status}`);
        activeReservation = null;
        return NextResponse.json({ error: "The AI provider could not complete this request. Please try again later." }, { status: 502 });
      }
      generated = typeof result.output_text === "string"
        ? result.output_text.trim()
        : Array.isArray(result.output)
          ? result.output.flatMap((item: { type?: string; content?: Array<{ type?: string; text?: string }> }) =>
              item.type === "message" && Array.isArray(item.content)
                ? item.content.filter(part => part.type === "output_text" && typeof part.text === "string").map(part => part.text as string)
                : []
            ).join("\n").trim()
          : "";
      inputTokens = safeTokenCount(result.usage?.input_tokens);
      outputTokens = safeTokenCount(result.usage?.output_tokens);
      if (!generated) {
        await releaseElevateAiUsage(reservation, model, "empty_provider_response");
        activeReservation = null;
        return NextResponse.json({ error: "The AI provider returned an empty draft." }, { status: 502 });
      }
    } catch (error) {
      await releaseElevateAiUsage(reservation, model, "provider_request_failed").catch(() => undefined);
      activeReservation = null;
      if (error instanceof Error && error.name === "TimeoutError") {
        return NextResponse.json({ error: "The AI request timed out. Please try again." }, { status: 504 });
      }
      throw error;
    }

    const draft = await saveElevateGeneratedDraft({
      reservation,
      model,
      inputTokens,
      outputTokens,
      channel,
      contentType,
      title: brief.slice(0, 120),
      body: generated,
      metadata: { model, language, content_type: contentType, source: "elevate_ai_generation", input_tokens: inputTokens, output_tokens: outputTokens },
    });
    activeReservation = null;
    return NextResponse.json({ draft, usage: { input_tokens: inputTokens, output_tokens: outputTokens } }, { status: 201 });
  } catch (error) {
    if (activeReservation) {
      await releaseElevateAiUsage(activeReservation, activeModel, "draft_persistence_failed").catch(() => undefined);
      console.error("Elevate AI draft persistence failed; usage reservation released.");
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to generate Elevate content." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: activeReservation ? "Your draft could not be saved. Your AI allowance has been restored; please try again." : "Unable to generate content right now. Please retry, and contact support if the problem continues." }, { status: 500 });
  }
}
