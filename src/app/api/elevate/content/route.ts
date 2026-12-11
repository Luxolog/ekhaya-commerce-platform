import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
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
    const user = await requireElevateUser(request);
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
    const user = await requireElevateUser(request);
    const body = await request.json();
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
