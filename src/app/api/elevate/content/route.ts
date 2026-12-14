import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access your Elevate content." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your content request." }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "marketing_content"); if (denied) return denied;
    const sql = elevateDb();
    const drafts = await sql`
      SELECT id, channel, content_type, title, body, status, scheduled_at, created_at, updated_at
      FROM elevate_content_drafts
      WHERE owner_user_id = ${user.id}
      ORDER BY updated_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ drafts });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "marketing_content"); if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const channel = typeof body.channel === "string" ? body.channel.trim().slice(0, 40) : "";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 240) : "";
    const content = typeof body.body === "string" ? body.body.trim().slice(0, 12000) : "";
    if (!channel || !content) return NextResponse.json({ error: "Choose a channel and enter content." }, { status: 400 });
    const allowed = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website", "other"];
    if (!allowed.includes(channel)) return NextResponse.json({ error: "Unsupported content channel." }, { status: 400 });
    const sql = elevateDb();
    const rows = await sql`
      INSERT INTO elevate_content_drafts (owner_user_id, channel, content_type, title, body)
      VALUES (${user.id}, ${channel}, 'social_post', ${title}, ${content})
      RETURNING id, channel, content_type, title, body, status, created_at, updated_at
    `;
    return NextResponse.json({ draft: rows[0] }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "marketing_content"); if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Draft ID is required." }, { status: 400 });
    const status = typeof body.status === "string" ? body.status : null;
    if (status && !["draft", "approved", "archived"].includes(status)) {
      return NextResponse.json({ error: "Invalid draft status." }, { status: 400 });
    }
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 240) : null;
    const content = typeof body.body === "string" ? body.body.trim().slice(0, 12000) : null;
    if (content !== null && !content) return NextResponse.json({ error: "Draft content cannot be empty." }, { status: 400 });
    const sql = elevateDb();
    const rows = await sql`
      UPDATE elevate_content_drafts SET
        title = CASE WHEN ${title !== null} THEN ${title ?? ""} ELSE title END,
        body = CASE WHEN ${content !== null} THEN ${content ?? ""} ELSE body END,
        status = CASE WHEN ${status !== null} THEN ${status ?? "draft"} ELSE status END,
        approved_at = CASE WHEN ${status === "approved"} THEN now() WHEN ${status === "draft"} THEN NULL ELSE approved_at END,
        updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, channel, content_type, title, body, status, scheduled_at, approved_at, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Draft not found in your account." }, { status: 404 });
    if (status === "approved") {
      await sql`
        INSERT INTO elevate_analytics_events (owner_user_id, event_type, source, metadata)
        VALUES (${user.id}, 'content_approved', 'elevate_workspace', ${JSON.stringify({ draft_id: id })}::jsonb)
      `;
    }
    return NextResponse.json({ draft: rows[0] });
  } catch (error) {
    return failure(error);
  }
}
