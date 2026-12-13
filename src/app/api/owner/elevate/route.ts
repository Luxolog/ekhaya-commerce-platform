import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);

  const authUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!authUrl || !authKey) return fail("Owner authentication is not configured.", 503);

  try {
    const auth = await fetch(new URL("/auth/v1/user", authUrl), {
      headers: { apikey: authKey, Authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return fail("Your owner session is invalid or has expired.", 401);
    const user = await auth.json() as { app_metadata?: Record<string, unknown> };
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return fail("Owner permission is required.", 403);

    const sql = elevateDb();
    const [prospects, subscriptions, plans, modules] = await Promise.all([
      sql\`
        SELECT
          count(*) FILTER (WHERE archived_at IS NULL)::int AS total,
          count(*) FILTER (WHERE archived_at IS NULL AND created_at >= (date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg'))::int AS new_today,
          count(*) FILTER (WHERE archived_at IS NULL AND created_at >= now() - interval '7 days')::int AS new_7d,
          count(*) FILTER (WHERE archived_at IS NULL AND created_at >= (date_trunc('month', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg'))::int AS new_month,
          count(*) FILTER (WHERE archived_at IS NULL AND stage = 'converted')::int AS converted
        FROM elevate_prospects
      \`,
      sql\`
        SELECT
          count(*)::int AS total,
          count(*) FILTER (WHERE status = 'active')::int AS active,
          count(*) FILTER (WHERE status = 'pending')::int AS pending,
          count(*) FILTER (WHERE status = 'past_due')::int AS past_due,
          count(*) FILTER (WHERE status IN ('cancelled','expired'))::int AS inactive,
          COALESCE(sum(monthly_amount_zar) FILTER (WHERE status = 'active'), 0)::numeric AS active_monthly_revenue_zar
        FROM elevate_subscriptions
      \`,
      sql\`
        SELECT package_type, status, count(*)::int AS subscriptions,
               COALESCE(sum(monthly_amount_zar), 0)::numeric AS monthly_amount_zar
        FROM elevate_subscriptions
        GROUP BY package_type, status
        ORDER BY package_type, status
      \`,
      sql\`
        SELECT c.module_code, c.display_name, c.monthly_price_zar,
               count(DISTINCT s.id) FILTER (WHERE s.status = 'active')::int AS active_subscriptions
        FROM elevate_module_catalog c
        LEFT JOIN elevate_subscription_modules sm ON sm.module_code = c.module_code
        LEFT JOIN elevate_subscriptions s ON s.id = sm.subscription_id
        WHERE c.is_available = true
        GROUP BY c.module_code, c.display_name, c.monthly_price_zar, c.sort_order
        ORDER BY c.sort_order
      \`,
    ]);

    return NextResponse.json({
      prospects: prospects[0] ?? {},
      subscriptions: subscriptions[0] ?? {},
      plans,
      modules,
      generatedAt: new Date().toISOString(),
    }, { headers });
  } catch (error) {
    console.error("Elevate owner overview failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("Elevate subscription reporting is not ready. Confirm the dedicated Elevate migrations and database connection.", 503);
  }
}
