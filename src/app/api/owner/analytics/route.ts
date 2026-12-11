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
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const start = new Date(localDate + "T00:00:00+02:00");
    if (range === "7d") start.setTime(start.getTime() - 6 * 24 * 60 * 60 * 1000);
    else if (range === "30d") start.setTime(start.getTime() - 29 * 24 * 60 * 60 * 1000);
    else if (range === "mtd") { const [year, month] = localDate.split("-"); start.setTime(new Date(year + "-" + month + "-01T00:00:00+02:00").getTime()); }
    else if (range !== "today") return error("Unsupported date range.", 400);

    const url = new URL("/rest/v1/website_analytics_events", hubUrl);
    url.searchParams.set("select", "event_id,visitor_id,session_id,event_type,page_path,service_key,source,medium,campaign,referrer_host,created_at");
    url.searchParams.set("created_at", "gte." + start.toISOString());
    url.searchParams.set("order", "created_at.desc");
    url.searchParams.set("limit", "1000");
    const events: Array<Record<string, unknown>> = [];
    const pageSize = 1000;
    for (let offset = 0; offset < 10000; offset += pageSize) {
      const page = await fetch(url, {
        headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey, Range: offset + "-" + (offset + pageSize - 1) },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!page.ok) throw new Error("Analytics query returned HTTP " + page.status);
      const batch = await page.json() as Array<Record<string, unknown>>;
      events.push(...batch);
      if (batch.length < pageSize) break;
    }
    const visitors = new Set<string>();
    const sessions = new Set<string>();
    const pageViews = events.filter(e => e.event_type === "page_view");
    const serviceClicks = events.filter(e => e.event_type === "service_click");
    const visitorSessions = new Map<string, Set<string>>();
    for (const event of pageViews) {
      const visitor = String(event.visitor_id ?? "");
      const session = String(event.session_id ?? "");
      if (visitor && session) {
        visitors.add(visitor);
        sessions.add(session);
        if (!visitorSessions.has(visitor)) visitorSessions.set(visitor, new Set<string>());
        visitorSessions.get(visitor)?.add(session);
      }
    }
    const returning = [...visitorSessions.entries()].filter(([, ids]) => ids.size > 1).length;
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
    return NextResponse.json({
      range,
      generated_at: now.toISOString(),
      visitors: visitors.size,
      page_views: pageViews.length,
      returning_visitors: returning,
      sessions: sessions.size,
      service_clicks: serviceClicks.length,
      registrations: null,
      merchant_activations: null,
      paying_customers: null,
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
