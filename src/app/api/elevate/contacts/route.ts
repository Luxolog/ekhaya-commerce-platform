import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const consentValues = ["unknown", "consented", "withdrawn"] as const;

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to manage your Elevate contacts." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your contact request." }, { status: 500 });
}
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const rows = await elevateDb()`
      SELECT id, full_name, email, phone, consent_status, consent_basis, consent_recorded_at,
             opted_out_at, tags, notes, contact_source, created_at, updated_at
      FROM elevate_contacts WHERE owner_user_id = ${user.id}
      ORDER BY updated_at DESC LIMIT 500
    `;
    return NextResponse.json({ contacts: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const name = clean(body.full_name, 180);
    const email = clean(body.email, 320).toLowerCase() || null;
    const phone = clean(body.phone, 40) || null;
    const consent = consentValues.includes(body.consent_status as typeof consentValues[number]) ? body.consent_status as string : "unknown";
    const basis = clean(body.consent_basis, 1000);
    const notes = clean(body.notes, 3000);
    const source = clean(body.contact_source, 100);
    const tags = Array.isArray(body.tags) ? body.tags.filter((x): x is string => typeof x === "string").slice(0, 30).map(x => x.trim().slice(0, 60)).filter(Boolean) : [];
    if (!name && !email && !phone) return NextResponse.json({ error: "Add at least a name, email address or phone number." }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    if (consent === "consented" && !basis) return NextResponse.json({ error: "Record the consent source or basis before marking a contact as consented." }, { status: 400 });
    const rows = await elevateDb()`
      INSERT INTO elevate_contacts (owner_user_id, full_name, email, phone, consent_status, consent_basis, consent_recorded_at, opted_out_at, tags, notes, contact_source)
      VALUES (${user.id}, ${name}, ${email}, ${phone}, ${consent}, ${basis}, CASE WHEN ${consent === "consented"} THEN now() ELSE NULL END,
        CASE WHEN ${consent === "withdrawn"} THEN now() ELSE NULL END, ${tags}, ${notes}, ${source})
      RETURNING id, full_name, email, phone, consent_status, consent_basis, consent_recorded_at, opted_out_at, tags, notes, contact_source, created_at, updated_at
    `;
    return NextResponse.json({ contact: rows[0] }, { status: 201 });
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
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid contact ID is required." }, { status: 400 });
    const name = clean(body.full_name, 180);
    const email = clean(body.email, 320).toLowerCase() || null;
    const phone = clean(body.phone, 40) || null;
    const consent = consentValues.includes(body.consent_status as typeof consentValues[number]) ? body.consent_status as string : "unknown";
    const basis = clean(body.consent_basis, 1000);
    const notes = clean(body.notes, 3000);
    const source = clean(body.contact_source, 100);
    const tags = Array.isArray(body.tags) ? body.tags.filter((x): x is string => typeof x === "string").slice(0, 30).map(x => x.trim().slice(0, 60)).filter(Boolean) : [];
    if (!name && !email && !phone) return NextResponse.json({ error: "Add at least a name, email address or phone number." }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    if (consent === "consented" && !basis) return NextResponse.json({ error: "Record the consent source or basis before marking a contact as consented." }, { status: 400 });
    const rows = await elevateDb()`
      UPDATE elevate_contacts SET full_name = ${name}, email = ${email}, phone = ${phone},
        consent_status = ${consent}, consent_basis = ${basis},
        consent_recorded_at = CASE WHEN ${consent === "consented"} THEN COALESCE(consent_recorded_at, now()) ELSE consent_recorded_at END,
        opted_out_at = CASE WHEN ${consent === "withdrawn"} THEN COALESCE(opted_out_at, now()) WHEN ${consent === "consented"} THEN NULL ELSE opted_out_at END,
        tags = ${tags}, notes = ${notes}, contact_source = ${source}, updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, full_name, email, phone, consent_status, consent_basis, consent_recorded_at, opted_out_at, tags, notes, contact_source, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Contact not found in your account." }, { status: 404 });
    return NextResponse.json({ contact: rows[0] });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid contact ID is required." }, { status: 400 });
    const rows = await elevateDb()`DELETE FROM elevate_contacts WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Contact not found in your account." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return fail(error); }
}
