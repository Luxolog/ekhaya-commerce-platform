import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed.";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access Ekhaya Elevate." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) {
    return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  }
  return NextResponse.json({ error: "Unable to process your Elevate profile request." }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const sql = elevateDb();
    const rows = await sql`
      SELECT business_name, business_description, industry, website_url,
             target_customers, target_markets, brand_voice, preferred_languages,
             business_objectives, approved_product_facts, prohibited_claims,
             contact_email, contact_phone, whatsapp_number, social_links,
             brand_positioning, brand_guidelines, marketing_preferences,
             created_at, updated_at
      FROM elevate_business_profiles
      WHERE owner_user_id = ${user.id}
      LIMIT 1
    `;
    return NextResponse.json({ profile: rows[0] ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const body = await request.json();
    const businessName = typeof body.business_name === "string" ? body.business_name.trim().slice(0, 160) : "";
    if (!businessName) {
      return NextResponse.json({ error: "Business name is required." }, { status: 400 });
    }

    const text = (value: unknown, max: number) =>
      typeof value === "string" ? value.trim().slice(0, max) : "";
    const list = (value: unknown) =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 30).map(item => item.trim().slice(0, 100)) : [];
    const object = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value : {};

    const sql = elevateDb();
    const rows = await sql`
      INSERT INTO elevate_business_profiles (
        owner_user_id, business_name, business_description, industry, website_url,
        target_customers, target_markets, brand_voice, preferred_languages,
        business_objectives, approved_product_facts, prohibited_claims,
        contact_email, contact_phone, whatsapp_number, social_links,
        brand_positioning, brand_guidelines, marketing_preferences, updated_at
      ) VALUES (
        ${user.id}, ${businessName}, ${text(body.business_description, 3000)},
        ${text(body.industry, 120)}, ${text(body.website_url, 500)},
        ${text(body.target_customers, 1000)}, ${list(body.target_markets)},
        ${text(body.brand_voice, 1000)}, ${list(body.preferred_languages)},
        ${text(body.business_objectives, 1500)}, ${text(body.approved_product_facts, 4000)},
        ${text(body.prohibited_claims, 3000)}, ${text(body.contact_email, 320)},
        ${text(body.contact_phone, 40)}, ${text(body.whatsapp_number, 40)},
        ${JSON.stringify(object(body.social_links))}::jsonb, ${text(body.brand_positioning, 1500)},
        ${text(body.brand_guidelines, 3000)}, ${JSON.stringify(object(body.marketing_preferences))}::jsonb, NOW()
      )
      ON CONFLICT (owner_user_id) DO UPDATE SET
        business_name = EXCLUDED.business_name,
        business_description = EXCLUDED.business_description,
        industry = EXCLUDED.industry,
        website_url = EXCLUDED.website_url,
        target_customers = EXCLUDED.target_customers,
        target_markets = EXCLUDED.target_markets,
        brand_voice = EXCLUDED.brand_voice,
        preferred_languages = EXCLUDED.preferred_languages,
        business_objectives = EXCLUDED.business_objectives,
        approved_product_facts = EXCLUDED.approved_product_facts,
        prohibited_claims = EXCLUDED.prohibited_claims,
        contact_email = EXCLUDED.contact_email,
        contact_phone = EXCLUDED.contact_phone,
        whatsapp_number = EXCLUDED.whatsapp_number,
        social_links = EXCLUDED.social_links,
        brand_positioning = EXCLUDED.brand_positioning,
        brand_guidelines = EXCLUDED.brand_guidelines,
        marketing_preferences = EXCLUDED.marketing_preferences,
        updated_at = NOW()
      RETURNING business_name, business_description, industry, website_url,
                target_customers, target_markets, brand_voice, preferred_languages,
                business_objectives, approved_product_facts, prohibited_claims,
                contact_email, contact_phone, whatsapp_number, social_links,
                brand_positioning, brand_guidelines, marketing_preferences,
                created_at, updated_at
    `;
    return NextResponse.json({ profile: rows[0] ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}
