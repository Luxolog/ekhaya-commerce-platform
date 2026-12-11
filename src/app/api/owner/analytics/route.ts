import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return error("Owner sign-in is required.", 401);
  const authUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.HUB_SUPABASE_SERVICE_ROLE_KEY;
  if (!authUrl || !anonKey || !hubUrl || !serviceKey) return error("Analytics service is not configured.", 503);

  try {
    const auth = await fetch(new URL("/auth/v1/user", authUrl), {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return error("Your owner session is invalid or has expired.", 401);
    const user = await auth.json() as { app_metadata?: Record<string, unknown> };
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return error("Owner permission is required.", 403);

    const range = request.nextUrl.searchParams.get("range") ?? "7d";
    const now = new Date();
    const start = new Date(now);
    if (range === "today") start.setHours(0, 0, 0, 0);
    else if (range === "30d") start.setDate(start.getDate() - 30);
    else if (range === "mtd") start.setDate(1), start.setHours(0, 0, 0, 0);
    else start.setDate(start.getDate() - 7);

    const url = new URL("/rest/v1/website_analytics_events", hubUrl);
    url.searchParams.set("select", "event_id,visitor_id,session_id,event_type,page_path,service_key,source,medium,campaign,referrer_host,created_at");
    url.searchParams.set("created_at", `gte.${start.toISOString()}`);
    url.searchParams.set("order", "created_at.desc");
    url.searchParams.set("limit", "10000");
    const response = await fetch(url, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`Analytics query returned HTTP ${response.status}`);
    const events = await response.json() as Array<Record<string, unknown>>;

    const visitors = new Set<string>();
    const sessions = new Set<string>();
    const pageViews = events.filter(e => e.event_type === "page_view");
    const serviceClicks = events.filter(e => e.event_type === "service_click");
    const returning = new Set<string>();
    const visitorCounts = new Map<string, number>();
    for (const event of pageViews) {
      const visitor = String(event.visitor_id ?? "");
      if (visitor) { visitors.add(visitor); visitorCounts.set(visitor, (visitorCounts.get(visitor) ?? 0) + 1); }
      if (event.session_id) sessions.add(String(event.session_id));
    }
    for (const [id, count] of visitorCounts) if (count > 1) returning.add(id);
    const services: Record<string, number> = { ekhaya_hub: 0, ekhaya_pos: 0, price_checker: 0, digital_solutions: 0, other: 0 };
    for (const event of serviceClicks) {
      const key = String(event.service_key ?? "other");
      services[key] = (services[key] ?? 0) + 1;
    }
    const sources: Record<string, number> = {};
    for (const visitor of visitors) {
      const first = pageViews.find(e => e.visitor_id === visitor);
      const key = String(first?.source || (first?.referrer_host ? "referral" : "direct"));
      sources[key] = (sources[key] ?? 0) + 1;
    }
    const count = (type: string) => events.filter(e => e.event_type === type).length;
    return NextResponse.json({
      range,
      generated_at: now.toISOString(),
      visitors: visitors.size,
      page_views: pageViews.length,
      returning_visitors: returning.size,
      sessions: sessions.size,
      service_clicks: serviceClicks.length,
      registrations: count("registration"),
      merchant_activations: count("merchant_activation"),
      paying_customers: count("purchase"),
      services,
      sources,
      tracking_status: "active",
      sampled_events: events.length,
      capped: events.length === 10000,
    }, { headers });
  } catch (e) {
    console.error("Owner analytics report failed:", e instanceof Error ? e.message : "Unknown error");
    return error("Website analytics could not be loaded.", 502);
  }
}
