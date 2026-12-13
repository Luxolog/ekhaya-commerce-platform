import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { getElevateStoreMemberships } from "@/lib/elevate/store-access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed.";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access Ekhaya Elevate." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) {
    return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  }
  if (message === "STORE_MEMBERSHIP_LOOKUP_FAILED") {
    return NextResponse.json({ error: "Your Ekhaya Hub businesses could not be loaded. Please try again." }, { status: 503 });
  }
  return NextResponse.json({ error: "Unable to process your Elevate profile request." }, { status: 500 });
}

const storeSummary = (store: Awaited<ReturnType<typeof getElevateStoreMemberships>>[number]) => ({
  store_id: store.store_id,
  role: store.role,
  name: store.store_name,
  description: store.store_description,
  slug: store.store_slug,
  logo_url: store.logo_url,
  support_email: store.support_email,
  support_phone: store.support_phone,
});

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const [rows, memberships] = await Promise.all([
      elevateDb()`
        SELECT store_id, business_name, business_description, industry, website_url,
               target_customers, target_markets, brand_voice, preferred_languages,
               business_objectives, approved_product_facts, prohibited_claims,
               contact_email, contact_phone, whatsapp_number, social_links,
               brand_positioning, brand_guidelines, marketing_preferences,
               created_at, updated_at
        FROM elevate_business_profiles
        WHERE owner_user_id = ${user.id}
        LIMIT 1
      `,
      getElevateStoreMemberships(request, user),
    ]);
    return NextResponse.json({
      profile: rows[0] ?? null,
      stores: memberships.map(storeSummary),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    let body: Record<string, unknown>;
    try { body = await request.json() as Record<string, unknown>; }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

    const storeId = typeof body.store_id === "string" ? body.store_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storeId)) {
      return NextResponse.json({ error: "Choose an existing Ekhaya Hub business first." }, { status: 400 });
    }

    const memberships = await getElevateStoreMemberships(request, user);
    const selectedStore = memberships.find(store => store.store_id === storeId);
    if (!selectedStore) return NextResponse.json({ error: "You do not have access to the selected Ekhaya Hub business." }, { status: 403 });
    if (!["owner", "admin", "manager"].includes(selectedStore.role)) {
      return NextResponse.json({ error: "Only a business owner or manager can connect this business to Elevate." }, { status: 403 });
    }
    if (!selectedStore.store_name) {
      return NextResponse.json({ error: "The selected Hub business is missing its business name. Update it in Ekhaya Hub first." }, { status: 409 });
    }

    const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
    const list = (value: unknown) =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 30).map(item => item.trim().slice(0, 100)) : [];
    const object = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value : {};

    const sql = elevateDb();
    const rows = await sql`
      INSERT INTO elevate_business_profiles (
        owner_user_id, store_id, business_name, business_description, industry, website_url,
        target_customers, target_markets, brand_voice, preferred_languages,
        business_objectives, approved_product_facts, prohibited_claims,
        contact_email, contact_phone, whatsapp_number, social_links,
        brand_positioning, brand_guidelines, marketing_preferences, updated_at
      ) VALUES (
        ${user.id}, ${storeId}::uuid, ${selectedStore.store_name},
        ${selectedStore.store_description ?? ""}, ${text(body.industry, 120)},
        ${text(body.website_url, 500)}, ${text(body.target_customers, 1000)},
        ${list(body.target_markets)}, ${text(body.brand_voice, 1000)},
        ${list(body.preferred_languages)}, ${text(body.business_objectives, 1500)},
        ${text(body.approved_product_facts, 4000)}, ${text(body.prohibited_claims, 3000)},
        ${selectedStore.support_email ?? ""}, ${selectedStore.support_phone ?? ""},
        ${text(body.whatsapp_number, 40)}, ${JSON.stringify(object(body.social_links))}::jsonb,
        ${text(body.brand_positioning, 1500)}, ${text(body.brand_guidelines, 3000)},
        ${JSON.stringify(object(body.marketing_preferences))}::jsonb, NOW()
      )
      ON CONFLICT (owner_user_id) DO UPDATE SET
        store_id = EXCLUDED.store_id,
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
      RETURNING store_id, business_name, business_description, industry, website_url,
                target_customers, target_markets, brand_voice, preferred_languages,
                business_objectives, approved_product_facts, prohibited_claims,
                contact_email, contact_phone, whatsapp_number, social_links,
                brand_positioning, brand_guidelines, marketing_preferences,
                created_at, updated_at
    `;
    return NextResponse.json({ profile: rows[0] ?? null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
