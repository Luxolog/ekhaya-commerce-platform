import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const platforms = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website"];

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access your content calendar." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your calendar request." }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");
    const rows = await elevateDb()`
      SELECT id, content_draft_id, campaign_id, product_id, platform, title,
             scheduled_for, status, notes, created_at, updated_at
      FROM elevate_content_calendar_entries
      WHERE owner_user_id = ${user.id}
        AND (${from}::timestamptz IS NULL OR scheduled_for >= ${from}::timestamptz)
        AND (${to}::timestamptz IS NULL OR scheduled_for < ${to}::timestamptz)
      ORDER BY scheduled_for ASC
      LIMIT 300
    `;
    return NextResponse.json({ entries: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 240) : "";
    const platform = typeof body.platform === "string" ? body.platform.toLowerCase() : "";
    const scheduledFor = typeof body.scheduled_for === "string" ? body.scheduled_for : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
    const parsedDate = new Date(scheduledFor);
    if (!title) return NextResponse.json({ error: "A calendar title is required." }, { status: 400 });
    if (!platforms.includes(platform)) return NextResponse.json({ error: "Choose a supported platform." }, { status: 400 });
    if (!scheduledFor || Number.isNaN(parsedDate.getTime())) return NextResponse.json({ error: "Choose a valid scheduled date and time." }, { status: 400 });
    const draftId = typeof body.content_draft_id === "string" && uuid.test(body.content_draft_id) ? body.content_draft_id : null;
    if (draftId) {
      const owned = await elevateDb()`SELECT id FROM elevate_content_drafts WHERE id = ${draftId}::uuid AND owner_user_id = ${user.id} LIMIT 1`;
      if (!owned.length) return NextResponse.json({ error: "Selected draft does not belong to your account." }, { status: 403 });
    }
    const rows = await elevateDb()`
      INSERT INTO elevate_content_calendar_entries (owner_user_id, content_draft_id, platform, title, scheduled_for, notes)
      VALUES (${user.id}, ${draftId}::uuid, ${platform}, ${title}, ${parsedDate.toISOString()}, ${notes})
      RETURNING id, content_draft_id, campaign_id, product_id, platform, title, scheduled_for, status, notes, created_at, updated_at
    `;
    return NextResponse.json({ entry: rows[0] }, { status: 201 });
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
    const status = typeof body.status === "string" ? body.status : "";
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid calendar entry ID is required." }, { status: 400 });
    if (!["draft", "pending_approval", "approved", "cancelled"].includes(status)) return NextResponse.json({ error: "Choose a valid calendar status." }, { status: 400 });
    const rows = await elevateDb()`
      UPDATE elevate_content_calendar_entries SET status = ${status}, updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, content_draft_id, campaign_id, product_id, platform, title, scheduled_for, status, notes, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Calendar entry not found in your account." }, { status: 404 });
    return NextResponse.json({ entry: rows[0] });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "marketing_content");
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid calendar entry ID is required." }, { status: 400 });
    const rows = await elevateDb()`DELETE FROM elevate_content_calendar_entries WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Calendar entry not found in your account." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return fail(error); }
}
