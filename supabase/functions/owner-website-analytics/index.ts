import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

type OwnerAuthConfig = { url: URL; key: string };
function ownerAuthConfig(): OwnerAuthConfig | null {
  const rawUrl = Deno.env.get("OWNER_AUTH_SUPABASE_URL");
  const key = Deno.env.get("OWNER_AUTH_SUPABASE_PUBLISHABLE_KEY");
  if (!rawUrl || !key) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { url, key };
  } catch { return null; }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const token = (req.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: "Owner sign-in is required." }, 401);
  const authConfig = ownerAuthConfig();
  if (!authConfig) return json({ error: "Owner authentication service is not configured." }, 503);

  const hubUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!hubUrl || !serviceKey) return json({ error: "Hub analytics storage is not configured." }, 503);

  try {
    const auth = await fetch(new URL("/auth/v1/user", authConfig.url), {
      headers: { apikey: authConfig.key, Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return json({ error: "Owner sign-in is invalid or expired." }, 401);
    const user = await auth.json();
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return json({ error: "Owner permission is required." }, 403);

    const range = new URL(req.url).searchParams.get("range") ?? "7d";
    const now = new Date();
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const start = new Date(localDate + "T00:00:00+02:00");
    if (range === "7d") start.setTime(start.getTime() - 6 * 86400000);
    else if (range === "30d") start.setTime(start.getTime() - 29 * 86400000);
    else if (range === "mtd") { const [year, month] = localDate.split("-"); start.setTime(new Date(year + "-" + month + "-01T00:00:00+02:00").getTime()); }
    else if (range !== "today") return json({ error: "Unsupported date range." }, 400);

    const db = createClient(hubUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.from("website_analytics_events")
      .select("visitor_id,session_id,event_type,service_key,source,referrer_host,created_at")
      .gte("created_at", start.toISOString())
      .order("created_at", { ascending: false })
      .limit(10000);
    if (error) throw error;

    const events = data ?? [];
    const pageViews = events.filter(e => e.event_type === "page_view");
    const serviceClicks = events.filter(e => e.event_type === "service_click");
    const visitors = new Set(pageViews.map(e => e.visitor_id));
    const sessions = new Set(pageViews.map(e => e.session_id));
    const visitorSessions = new Map<string, Set<string>>();
    for (const event of pageViews) {
      if (!visitorSessions.has(event.visitor_id)) visitorSessions.set(event.visitor_id, new Set());
      visitorSessions.get(event.visitor_id)!.add(event.session_id);
    }
    const services: Record<string, number> = { ekhaya_hub: 0, ekhaya_pos: 0, price_checker: 0, digital_solutions: 0, other: 0 };
    for (const event of serviceClicks) {
      const key = event.service_key ?? "other";
      services[key] = (services[key] ?? 0) + 1;
    }
    const firstTouch = new Map<string, string>();
    for (const event of [...pageViews].reverse()) {
      if (!firstTouch.has(event.visitor_id)) firstTouch.set(event.visitor_id, event.source || (event.referrer_host ? "referral" : "direct"));
    }
    const sources: Record<string, number> = {};
    for (const source of firstTouch.values()) sources[source] = (sources[source] ?? 0) + 1;

    return json({
      range, generated_at: now.toISOString(), visitors: visitors.size, page_views: pageViews.length,
      returning_visitors: [...visitorSessions.values()].filter(v => v.size > 1).length,
      sessions: sessions.size, service_clicks: serviceClicks.length,
      registrations: null, merchant_activations: null, paying_customers: null,
      services, sources, tracking_status: "active", sampled_events: events.length,
      capped: events.length === 10000,
    });
  } catch (error) {
    console.error("Owner analytics report failed", error);
    return json({ error: "Website analytics could not be loaded." }, 502);
  }
});
