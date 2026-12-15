import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i;
const statuses = ["draft", "planned", "active", "paused", "completed"];
const channels = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website", "email", "other"];

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to manage your campaigns." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your campaign request." }, { status: 500 });
}
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
function dateOrNull(value: unknown) { if (typeof value !== "string" || !value.trim()) return null; const date = new Date(value); return Number.isNaN(date.getTime()) ? undefined : date.toISOString(); }

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const rows = await elevateDb()`
      SELECT c.id, c.campaign_name, c.objective, c.channel, c.status, c.budget_zar,
             c.starts_at, c.ends_at, c.target_audience, c.product_id, c.content_draft_id,
             c.asset_urls, c.performance_metrics, c.created_at, c.updated_at,
             p.product_name
      FROM elevate_campaigns c
      LEFT JOIN elevate_products p ON p.id = c.product_id AND p.owner_user_id = c.owner_user_id
      WHERE c.owner_user_id = ${user.id}
      ORDER BY c.updated_at DESC LIMIT 200
    `;
    return NextResponse.json({ campaigns: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const name = clean(body.campaign_name, 180);
    const objective = clean(body.objective, 3000);
    const channel = clean(body.channel, 40).toLowerCase();
    const audience = clean(body.target_audience, 1000);
    const budget = body.budget_zar === "" || body.budget_zar === null || body.budget_zar === undefined ? null : Number(body.budget_zar);
    const start = dateOrNull(body.starts_at);
    const end = dateOrNull(body.ends_at);
    const productId = typeof body.product_id === "string" && uuid.test(body.product_id) ? body.product_id : null;
    if (!name || !objective) return NextResponse.json({ error: "Campaign name and objective are required." }, { status: 400 });
    if (!channels.includes(channel)) return NextResponse.json({ error: "Choose a supported campaign channel." }, { status: 400 });
    if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 999999999)) return NextResponse.json({ error: "Enter a valid non-negative budget." }, { status: 400 });
    if (start === undefined || end === undefined) return NextResponse.json({ error: "Enter valid campaign dates." }, { status: 400 });
    if (start && end && new Date(end) < new Date(start)) return NextResponse.json({ error: "Campaign end date must be after its start date." }, { status: 400 });
    if (productId) { const owned = await elevateDb()`SELECT id FROM elevate_products WHERE id = ${productId}::uuid AND owner_user_id = ${user.id} LIMIT 1`; if (!owned.length) return NextResponse.json({ error: "Selected product does not belong to your account." }, { status: 403 }); }
    const rows = await elevateDb()`
      INSERT INTO elevate_campaigns (owner_user_id, campaign_name, objective, channel, target_audience, budget_zar, starts_at, ends_at, product_id)
      VALUES (${user.id}, ${name}, ${objective}, ${channel}, ${audience}, ${budget}, ${start}::timestamptz, ${end}::timestamptz, ${productId}::uuid)
      RETURNING id, campaign_name, objective, channel, status, budget_zar, starts_at, ends_at, target_audience, product_id, created_at, updated_at
    `;
    return NextResponse.json({ campaign: rows[0] }, { status: 201 });
  } catch (error) { return fail(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const id = typeof body.id === "string" ? body.id : "";
    const status = typeof body.status === "string" ? body.status : "";
    if (!uuid.test(id) || !statuses.includes(status)) return NextResponse.json({ error: "A valid campaign and status are required." }, { status: 400 });
    const rows = await elevateDb()`
      UPDATE elevate_campaigns SET status = ${status}, updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, campaign_name, objective, channel, status, budget_zar, starts_at, ends_at, target_audience, product_id, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Campaign not found in your account." }, { status: 404 });
    return NextResponse.json({ campaign: rows[0] });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid campaign ID is required." }, { status: 400 });
    const rows = await elevateDb()`DELETE FROM elevate_campaigns WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Campaign not found in your account." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return fail(error); }
}
