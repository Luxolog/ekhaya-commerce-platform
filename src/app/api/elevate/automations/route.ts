import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const triggers = ["new_contact", "campaign_start", "content_approved", "follow_up_due"];
const actions = ["create_task", "prepare_message", "internal_reminder"];

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to manage Elevate automations." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your automation request." }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const rules = await elevateDb()`
      SELECT id, rule_name, trigger_config, action_config, status, last_run_at, next_run_at, execution_count, created_at, updated_at
      FROM elevate_automation_rules WHERE owner_user_id = ${user.id}
      ORDER BY updated_at DESC LIMIT 100
    `;
    return NextResponse.json({ rules }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const name = typeof body.rule_name === "string" ? body.rule_name.trim().slice(0, 180) : "";
    const trigger = typeof body.trigger === "string" ? body.trigger : "";
    const action = typeof body.action === "string" ? body.action : "";
    const detail = typeof body.detail === "string" ? body.detail.trim().slice(0, 1000) : "";
    if (!name || !triggers.includes(trigger) || !actions.includes(action)) return NextResponse.json({ error: "Enter a rule name and choose a supported trigger and action." }, { status: 400 });
    const rows = await elevateDb()`
      INSERT INTO elevate_automation_rules (owner_user_id, rule_name, trigger_config, action_config, status)
      VALUES (${user.id}, ${name}, ${JSON.stringify({ type: trigger })}::jsonb, ${JSON.stringify({ type: action, detail })}::jsonb, 'paused')
      RETURNING id, rule_name, trigger_config, action_config, status, last_run_at, next_run_at, execution_count, created_at, updated_at
    `;
    return NextResponse.json({ rule: rows[0], message: "Automation saved paused. No actions will run." }, { status: 201 });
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
    if (!uuid.test(id) || !["paused", "cancelled"].includes(status)) return NextResponse.json({ error: "Only pause or cancel is currently supported. Live automation execution is not enabled." }, { status: 400 });
    const rows = await elevateDb()`
      UPDATE elevate_automation_rules SET status = ${status}, updated_at = now()
      WHERE id = ${id}::uuid AND owner_user_id = ${user.id}
      RETURNING id, rule_name, trigger_config, action_config, status, last_run_at, next_run_at, execution_count, created_at, updated_at
    `;
    if (!rows.length) return NextResponse.json({ error: "Automation not found in your account." }, { status: 404 });
    return NextResponse.json({ rule: rows[0] });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "campaigns_customers");
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!uuid.test(id)) return NextResponse.json({ error: "A valid automation ID is required." }, { status: 400 });
    const rows = await elevateDb()`DELETE FROM elevate_automation_rules WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Automation not found in your account." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return fail(error); }
}
