import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to manage your Elevate products." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your product request." }, { status: 500 });
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function facts(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function benefits(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 20).map(item => item.trim().slice(0, 300)).filter(Boolean) : [];
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    const products = await elevateDb()`
      SELECT id, product_name, product_description, category, selling_price,
             verified_specifications, approved_benefits, created_at, updated_at
      FROM elevate_products
      WHERE owner_user_id = ${user.id}
      ORDER BY updated_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ products }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const name = text(body.product_name, 180);
    const description = text(body.product_description, 5000);
    const category = text(body.category, 120);
    const priceRaw = body.selling_price;
    const price = priceRaw === "" || priceRaw === null || priceRaw === undefined ? null : Number(priceRaw);
    if (!name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 999999999)) return NextResponse.json({ error: "Enter a valid non-negative selling price." }, { status: 400 });
    const rows = await elevateDb()`
      INSERT INTO elevate_products (owner_user_id, product_name, product_description, category, selling_price, verified_specifications, approved_benefits)
      VALUES (${user.id}, ${name}, ${description}, ${category}, ${price}, ${JSON.stringify(facts(body.verified_specifications))}::jsonb, ${benefits(body.approved_benefits)})
      RETURNING id, product_name, product_description, category, selling_price, verified_specifications, approved_benefits, created_at, updated_at
    `;
    return NextResponse.json({ product: rows[0] }, { status: 201 });
  } catch (error) { return fail(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const id = typeof body.id === "string" ? body.id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "A valid product ID is required." }, { status: 400 });
    const name = text(body.product_name, 180);
    const description = text(body.product_description, 5000);
    const category = text(body.category, 120);
    const priceRaw = body.selling_price;
    const price = priceRaw === "" || priceRaw === null || priceRaw === undefined ? null : Number(priceRaw);
    if (!name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 999999999)) return NextResponse.json({ error: "Enter a valid non-negative selling price." }, { status: 400 });
    const rows = await elevateDb()`
      UPDATE elevate_products SET product_name = ${name}, product_description = ${description},
        category = ${category}, selling_price = ${price},
        verified_specifications = ${JSON.stringify(facts(body.verified_specifications))}::jsonb,
        approved_benefits = ${benefits(body.approved_benefits)}, updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, product_name, product_description, category, selling_price, verified_specifications, approved_benefits, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Product not found in your account." }, { status: 404 });
    return NextResponse.json({ product: rows[0] });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "A valid product ID is required." }, { status: 400 });
    const rows = await elevateDb()`DELETE FROM elevate_products WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Product not found in your account." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return fail(error); }
}
