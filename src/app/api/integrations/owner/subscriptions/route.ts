import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function verify(request: NextRequest, method: "GET" | "POST", rawBody = ""): Promise<boolean> {
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!secret) return false;
  const timestamp = request.headers.get("x-ekhaya-timestamp") ?? "";
  const nonce = request.headers.get("x-ekhaya-nonce") ?? "";
  const signature = request.headers.get("x-ekhaya-signature") ?? "";
  const seconds = Number(timestamp);
  if (!/^\d{10}$/.test(timestamp) || !Number.isSafeInteger(seconds) ||
      Math.abs(Math.floor(Date.now() / 1000) - seconds) > 300 ||
      !/^[0-9a-f-]{36}$/i.test(nonce)) return false;
  const canonical = method === "GET"
    ? `${timestamp}.${nonce}.GET.${request.nextUrl.pathname}${request.nextUrl.search}`
    : `${timestamp}.${nonce}.POST.${request.nextUrl.pathname}.${rawBody.length ? (awaitDigest(rawBody)) : ""}`;
  const expected = createHmac("sha256", secret).update(canonical).digest("hex");
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const supplied = Buffer.from(signature, "hex");
  const wanted = Buffer.from(expected, "hex");
  if (supplied.length !== wanted.length || !timingSafeEqual(supplied, wanted)) return false;
  try {
    const sql = elevateDb();
    await sql`DELETE FROM elevate_owner_integration_nonces WHERE created_at < now() - interval '1 day'`;
    const consumed = await sql`INSERT INTO elevate_owner_integration_nonces (nonce) VALUES (${nonce}) ON CONFLICT DO NOTHING RETURNING nonce`;
    return consumed.length === 1;
  } catch {
    return false;
  }
}
function awaitDigest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function GET(request: NextRequest) {
  if (!(await verify(request, "GET"))) return NextResponse.json({ error: "Invalid integration signature." }, { status: 401 });
  try {
    const sql = elevateDb();
    const [customers, summary] = await Promise.all([
      sql`
        SELECT u.id::text AS owner_user_id, u.full_name, u.email, u.email_verified_at,
               u.created_at AS registered_at, b.name AS business_name, b.website_url,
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
        SELECT count(DISTINCT u.id)::int AS registered_customers,
               count(DISTINCT u.id) FILTER (WHERE u.email_verified_at IS NOT NULL)::int AS verified_customers,
               count(DISTINCT u.id) FILTER (WHERE u.email_verified_at IS NULL)::int AS unverified_customers,
               count(DISTINCT s.id) FILTER (WHERE s.status = 'active')::int AS active_subscriptions,
               count(DISTINCT s.id) FILTER (WHERE s.status IN ('past_due','pending'))::int AS attention_subscriptions,
               count(DISTINCT s.id) FILTER (WHERE s.status IN ('cancelled','expired'))::int AS inactive_subscriptions,
               COALESCE(sum(DISTINCT s.monthly_amount_zar) FILTER (WHERE s.status = 'active'), 0)::numeric AS active_monthly_revenue
        FROM users u LEFT JOIN elevate_subscriptions s ON s.owner_user_id = u.id::text
      `
    ]);
    return NextResponse.json({ customers, summary: summary[0] ?? {}, generatedAt: new Date().toISOString() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load Elevate subscription records." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (rawBody.length > 4000 || !(await verify(request, "POST", rawBody))) {
    return NextResponse.json({ error: "Invalid integration signature or request size." }, { status: 401 });
  }
  let body: { ownerUserId?: string; actorUserId?: string; action?: string; reason?: string };
  try { body = JSON.parse(rawBody) as typeof body; }
  catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const target = typeof body.ownerUserId === "string" ? body.ownerUserId.trim() : "";
  const actor = typeof body.actorUserId === "string" ? body.actorUserId.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (!target || !actor || !["suspend", "restore"].includes(String(body.action)) || reason.length < 5) {
    return NextResponse.json({ error: "Customer, owner actor, valid action and reason are required." }, { status: 400 });
  }
  try {
    const sql = elevateDb();
    const suspended = body.action === "suspend";
    await sql`
      INSERT INTO elevate_access_overrides (owner_user_id, is_suspended, reason, updated_by, updated_at)
      VALUES (${target}, ${suspended}, ${reason}, ${actor}, now())
      ON CONFLICT (owner_user_id) DO UPDATE
        SET is_suspended = EXCLUDED.is_suspended, reason = EXCLUDED.reason,
            updated_by = EXCLUDED.updated_by, updated_at = now()
    `;
    await sql`
      INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, details)
      VALUES ((SELECT id FROM elevate_subscriptions WHERE owner_user_id = ${target} LIMIT 1),
              ${target}, ${suspended ? "owner_access_suspended" : "owner_access_restored"},
              ${JSON.stringify({ actorUserId: actor, reason, occurredAt: new Date().toISOString() })}::jsonb)
    `;
    return NextResponse.json({ success: true, action: body.action, ownerUserId: target });
  } catch {
    return NextResponse.json({ error: "Unable to record the owner access action. Check the Elevate owner-override migration." }, { status: 503 });
  }
}
