import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });

  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  if (!/^\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) ||
      Math.abs(Math.floor(Date.now() / 1000) - seconds) > 300 ||
      !/^[0-9a-f-]{36}$/i.test(nonce)) {
    return NextResponse.json({ error: "Invalid or expired integration signature." }, { status: 401 });
  }

  const pathnameAndSearch = request.nextUrl.pathname + request.nextUrl.search;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.GET.${pathnameAndSearch}`)
    .digest("hex");
  if (!/^[a-f0-9]{64}$/i.test(signature) || signature.length !== expected.length ||
      !Buffer.from(signature, "hex").equals(Buffer.from(expected, "hex"))) {
    return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });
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


export async function POST(request: Request) {
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!secret) return NextResponse.json({ error: "Owner integration is not configured." }, { status: 503 });
  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const supplied = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  if (!/^\\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) ||
      Math.abs(Math.floor(Date.now()/1000)-seconds)>300 || !uuid.test(nonce)) {
    return NextResponse.json({ error: "Invalid or expired integration signature." }, { status: 401 });
  }
  const rawBody = await request.text();
  if (rawBody.length > 4000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  const digest = createHash("sha256").update(rawBody).digest("hex");
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}.POST.${request.url.split("?")[0].replace(new URL(request.url).origin,"")}.${digest}`)
    .digest("hex");
  if (!/^[a-f0-9]{64}$/i.test(supplied) ||
      !timingSafeEqual(Buffer.from(expected,"hex"),Buffer.from(supplied,"hex"))) {
    return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });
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
