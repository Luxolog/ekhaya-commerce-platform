import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });

type AuthUser = {
  id: string;
  created_at?: string;
  email_confirmed_at?: string | null;
  app_metadata?: { role?: string; is_owner?: boolean; roles?: unknown };
};

async function getElevateAuthAccounts(authUrl: string, secret: string) {
  const users: AuthUser[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const response = await fetch(
      new URL(`/auth/v1/admin/users?page=${page}&per_page=1000`, authUrl),
      {
        headers: { apikey: secret, Authorization: "Bearer " + secret },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!response.ok) throw new Error("ELEVATE_AUTH_DIRECTORY_UNAVAILABLE");
    const payload = await response.json() as { users?: AuthUser[] };
    const pageUsers = Array.isArray(payload.users) ? payload.users : [];
    for (const user of pageUsers) {
      const app = user.app_metadata ?? {};
      const roles = Array.isArray(app.roles) ? app.roles : [];
      if (app.role === "elevate" || roles.includes("elevate")) users.push(user);
    }
    if (pageUsers.length < 1000) return { users, truncated: false };
  }
  return { users, truncated: true };
}

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);

  const authUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminKey = process.env.SUPABASE_SECRET_KEY;
  if (!authUrl || !authKey || !adminKey) return fail("Owner authentication is not configured.", 503);

  try {
    const auth = await fetch(new URL("/auth/v1/user", authUrl), {
      headers: { apikey: authKey, Authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return fail("Your owner session is invalid or has expired.", 401);
    const owner = await auth.json() as { email_confirmed_at?: string | null; app_metadata?: { role?: string; is_owner?: boolean; roles?: unknown } };
    const meta = owner.app_metadata ?? {};
    const roles = Array.isArray(meta.roles) ? meta.roles : [];
    if (!owner.email_confirmed_at) return fail("Verify your email address before using owner access.", 403);
    if (!(meta.role === "owner" || meta.is_owner === true || roles.includes("owner"))) return fail("Owner permission is required.", 403);

    const sql = elevateDb();
    const [authAccounts, customers, subscriptions, plans, modules, prospects] = await Promise.all([
      getElevateAuthAccounts(authUrl, adminKey),
      sql`
        SELECT count(*)::int AS business_profiles,
               count(*) FILTER (WHERE created_at >= (date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg'))::int AS new_profiles_today
        FROM elevate_business_profiles
      `,
      sql`
        SELECT count(*)::int AS total,
               count(*) FILTER (WHERE status = 'active')::int AS active,
               count(DISTINCT owner_user_id) FILTER (WHERE status = 'active')::int AS active_customers,
               count(*) FILTER (WHERE status = 'pending')::int AS pending,
               count(*) FILTER (WHERE status = 'past_due')::int AS past_due,
               count(*) FILTER (WHERE status IN ('cancelled','expired'))::int AS inactive,
               COALESCE(sum(monthly_amount_zar) FILTER (WHERE status = 'active'), 0)::numeric AS active_monthly_revenue_zar
        FROM elevate_subscriptions
      `,
      sql`
        SELECT package_type, status, count(*)::int AS subscriptions,
               COALESCE(sum(monthly_amount_zar), 0)::numeric AS monthly_amount_zar
        FROM elevate_subscriptions
        GROUP BY package_type, status
        ORDER BY package_type, status
      `,
      sql`
        SELECT module_code, display_name, monthly_price_zar, included_in_complete, is_available, sort_order
        FROM elevate_module_catalog
        ORDER BY sort_order ASC
      `,
      sql`
        SELECT count(*)::int AS total,
               count(*) FILTER (WHERE stage = 'converted')::int AS converted,
               count(*) FILTER (WHERE stage NOT IN ('converted','not_interested','lost'))::int AS active_pipeline
        FROM elevate_prospects
        WHERE archived_at IS NULL
      `,
    ]);

    const users = authAccounts.users;
    const now = Date.now();
    const saNow = new Date(now + 2 * 60 * 60 * 1000);
    const saTodayStart = Date.UTC(saNow.getUTCFullYear(), saNow.getUTCMonth(), saNow.getUTCDate()) - 2 * 60 * 60 * 1000;
    const saMonthStart = Date.UTC(saNow.getUTCFullYear(), saNow.getUTCMonth(), 1) - 2 * 60 * 60 * 1000;
    const customersByDate = {
      total: users.length,
      verified: users.filter(user => Boolean(user.email_confirmed_at)).length,
      unverified: users.filter(user => !user.email_confirmed_at).length,
      new_today: users.filter(user => user.created_at && new Date(user.created_at).getTime() >= saTodayStart).length,
      new_7d: users.filter(user => user.created_at && new Date(user.created_at).getTime() >= now - 7 * 86400000).length,
      new_month: users.filter(user => user.created_at && new Date(user.created_at).getTime() >= saMonthStart).length,
      business_profiles: Number(customers[0]?.business_profiles ?? 0),
      new_profiles_today: Number(customers[0]?.new_profiles_today ?? 0),
      directory_truncated: authAccounts.truncated,
    };

    return NextResponse.json({
      customers: customersByDate,
      subscriptions: subscriptions[0] ?? {},
      billing: { verified_payments: null, verified_revenue_zar: null, note: "Payment events are not yet connected to Elevate billing." },
      plans,
      modules,
      prospects: prospects[0] ?? {},
      generatedAt: new Date().toISOString(),
    }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "ELEVATE_AUTH_DIRECTORY_UNAVAILABLE") return fail("Unable to read the verified Elevate account directory.", 503);
    console.error("Elevate owner overview failed:", message || "Unknown error");
    return fail("Elevate reporting is not ready. Apply the outstanding Elevate migrations and confirm the dedicated database connection.", 503);
  }
}
