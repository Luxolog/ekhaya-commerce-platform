import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function verifyIntegrationSignature(request: NextRequest, method: "GET" | "POST", rawBody = ""): Promise<boolean> {
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!secret) return false;

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  if (!/^\\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) ||
      Math.abs(Math.floor(Date.now() / 1000) - seconds) > 300 || !uuid.test(nonce)) return false;

  const canonical = method === "GET"
    ? `${timestamp}.${nonce}.GET.${request.nextUrl.pathname}${request.nextUrl.search}`
    : `${timestamp}.${nonce}.POST.${request.nextUrl.pathname}.${createHash("sha256").update(rawBody).digest("hex")}`;
  const expected = createHmac("sha256", secret).update(canonical).digest("hex");
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const supplied = Buffer.from(signature, "hex");
  const wanted = Buffer.from(expected, "hex");
  if (supplied.length !== wanted.length || !timingSafeEqual(supplied, wanted)) return false;

  // Nonces are single-use across both GET and POST integration operations.
  // The primary key makes concurrent replay attempts atomic.
  try {
    const sql = elevateDb();
    await sql`DELETE FROM elevate_owner_integration_nonces WHERE created_at < now() - interval '1 day'`;
    const consumed = await sql`INSERT INTO elevate_owner_integration_nonces (nonce) VALUES (${nonce})
      ON CONFLICT DO NOTHING RETURNING nonce`;
    return consumed.length === 1;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  if (!(await verifyIntegrationSignature(request, "GET"))) {
    return NextResponse.json({ error: "Invalid, expired or replayed integration signature." }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const list = request.nextUrl.searchParams.get("list") === "1";

  try {
    const sql = elevateDb();
    if (list) {
      const rows = await sql`
        SELECT id, owner_user_id, name, website_url, email, phone, contact_person,
               industry, location, notes, stage, created_at
        FROM elevate_prospects
        WHERE archived_at IS NULL
        ORDER BY created_at DESC
        LIMIT 100
      `;
      return NextResponse.json({ success: true, prospects: rows }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid prospect ID is required." }, { status: 400 });
    const rows = await sql`
      SELECT id, owner_user_id, name, website_url, email, phone, contact_person,
             industry, location, notes, stage
      FROM elevate_prospects
      WHERE id = ${id} AND archived_at IS NULL
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Prospect not found." }, { status: 404 });
    return NextResponse.json({ success: true, prospect: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to verify the Elevate prospect." }, { status: 503 });
  }
}


export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (rawBody.length > 4000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  if (!(await verifyIntegrationSignature(request, "POST", rawBody))) {
    return NextResponse.json({ error: "Invalid, expired or replayed integration signature." }, { status: 401 });
  }
  let body: { prospectId?: string; ownerUserId?: string; hubStoreId?: string };
  try { body = JSON.parse(rawBody) as typeof body; }
  catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body.prospectId || !uuid.test(body.prospectId) || !body.ownerUserId || !uuid.test(body.ownerUserId) ||
      !body.hubStoreId || !uuid.test(body.hubStoreId)) {
    return NextResponse.json({ error: "Verified prospect, owner and Hub store IDs are required." }, { status: 400 });
  }
  try {
    const sql = elevateDb();
    const rows = await sql`
      UPDATE elevate_prospects
      SET stage = 'converted', updated_at = now()
      WHERE id = ${body.prospectId}
        AND owner_user_id = ${body.ownerUserId}
        AND archived_at IS NULL
      RETURNING id, stage
    `;
    if (!rows.length) return NextResponse.json({ error: "Prospect not found for the verified owner." }, { status: 404 });
    return NextResponse.json({ success: true, prospect: rows[0], hubStoreId: body.hubStoreId });
  } catch {
    return NextResponse.json({ error: "Unable to synchronize the Elevate CRM stage." }, { status: 503 });
  }
}
