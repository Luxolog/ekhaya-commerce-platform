import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireOwner(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!token) return { error: NextResponse.json({ error: "Sign in with the owner account." }, { status: 401 }) };
  if (!base || !anon) return { error: NextResponse.json({ error: "Owner authentication is not configured." }, { status: 503 }) };
  const response = await fetch(`${base}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return { error: NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 }) };
  const user = await response.json() as { id?: string; app_metadata?: Record<string, unknown> };
  const app = user.app_metadata ?? {};
  if (!user.id || !(app.role === "owner" || app.is_owner === true)) {
    return { error: NextResponse.json({ error: "Owner permission required." }, { status: 403 }) };
  }
  return { userId: user.id };
}

export async function GET(request: NextRequest) {
  try {
    const owner = await requireOwner(request);
    if (owner.error) return owner.error;
    const sql = elevateDb();
    const [customers, summary] = await Promise.all([
      sql`
        SELECT u.id::text AS owner_user_id, u.full_name, u.email, u.email_verified_at,
               u.created_at AS registered_at, u.last_login_at,
               b.name AS business_name, b.website_url,
               s.id AS subscription_id, s.package_type, s.status AS subscription_status,
               s.monthly_amount_zar, s.current_period_start, s.current_period_end,
               s.cancel_at_period_end, s.legacy_plan_code,
               COALESCE(array_agg(DISTINCT sm.module_code) FILTER (WHERE sm.module_code IS NOT NULL), ARRAY[]::varchar[]) AS modules,
               COALESCE(o.is_suspended, false) AS owner_suspended,
               o.reason AS suspension_reason
        FROM users u
        LEFT JOIN business_memberships bm ON bm.user_id = u.id
        LEFT JOIN businesses b ON b.id = bm.business_id
        LEFT JOIN elevate_subscriptions s ON s.owner_user_id = u.id::text
        LEFT JOIN elevate_subscription_modules sm ON sm.subscription_id = s.id
        LEFT JOIN elevate_access_overrides o ON o.owner_user_id = u.id::text
        GROUP BY u.id, b.id, s.id, o.owner_user_id
        ORDER BY u.created_at DESC
        LIMIT 1000
      `,
      sql`
        SELECT
          count(DISTINCT u.id)::int AS registered_customers,
          count(DISTINCT u.id) FILTER (WHERE u.email_verified_at IS NOT NULL)::int AS verified_customers,
          count(DISTINCT u.id) FILTER (WHERE u.email_verified_at IS NULL)::int AS unverified_customers,
          count(DISTINCT s.id) FILTER (WHERE s.status = 'active')::int AS active_subscriptions,
          count(DISTINCT s.id) FILTER (WHERE s.status IN ('past_due','pending'))::int AS attention_subscriptions,
          count(DISTINCT s.id) FILTER (WHERE s.status IN ('cancelled','expired'))::int AS inactive_subscriptions,
          COALESCE(sum(s.monthly_amount_zar) FILTER (WHERE s.status = 'active'), 0)::numeric AS active_monthly_revenue
        FROM users u
        LEFT JOIN elevate_subscriptions s ON s.owner_user_id = u.id::text
      `
    ]);
    return NextResponse.json({ customers, summary: summary[0] ?? {}, generatedAt: new Date().toISOString() }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load Elevate owner records." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await requireOwner(request);
    if (owner.error) return owner.error;
    const body = await request.json().catch(() => null) as { ownerUserId?: string; action?: string; reason?: string } | null;
    const target = typeof body?.ownerUserId === "string" ? body.ownerUserId.trim() : "";
    const action = body?.action;
    const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";
    if (!target || !["suspend", "restore"].includes(String(action)) || reason.length < 5) {
      return NextResponse.json({ error: "Select a customer, action and reason of at least five characters." }, { status: 400 });
    }
    const sql = elevateDb();
    if (action === "suspend") {
      await sql`
        INSERT INTO elevate_access_overrides (owner_user_id, is_suspended, reason, updated_by, updated_at)
        VALUES (${target}, true, ${reason}, ${owner.userId}, now())
        ON CONFLICT (owner_user_id) DO UPDATE
          SET is_suspended = true, reason = EXCLUDED.reason,
              updated_by = EXCLUDED.updated_by, updated_at = now()
      `;
    } else {
      await sql`
        INSERT INTO elevate_access_overrides (owner_user_id, is_suspended, reason, updated_by, updated_at)
        VALUES (${target}, false, ${reason}, ${owner.userId}, now())
        ON CONFLICT (owner_user_id) DO UPDATE
          SET is_suspended = false, reason = EXCLUDED.reason,
              updated_by = EXCLUDED.updated_by, updated_at = now()
      `;
    }
    await sql`
      INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, details)
      VALUES (
        (SELECT id FROM elevate_subscriptions WHERE owner_user_id = ${target} LIMIT 1),
        ${target},
        ${action === "suspend" ? "owner_access_suspended" : "owner_access_restored"},
        ${JSON.stringify({ actorUserId: owner.userId, reason, occurredAt: new Date().toISOString() })}::jsonb
      )
    `;
    return NextResponse.json({ ok: true, action, ownerUserId: target });
  } catch {
    return NextResponse.json({ error: "Unable to update Elevate access. Confirm the owner override migration is installed." }, { status: 503 });
  }
}
