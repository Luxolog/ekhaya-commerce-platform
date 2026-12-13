import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
type OwnerAuthConfig = { url: URL; key: string };
function ownerAuthConfig(): OwnerAuthConfig | null {
  const rawUrl = Deno.env.get("OWNER_AUTH_SUPABASE_URL") ?? "https://itxxnhcjjiynrmivexcb.supabase.co";
  const key = Deno.env.get("OWNER_AUTH_SUPABASE_PUBLISHABLE_KEY") ?? "sb_publishable_FnosMonQeHC4jso8Jv5tcA_AU_59M7t";
  if (!rawUrl || !key) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return { url, key };
  } catch { return null; }
}
const uuid = (value: string | null) => !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const localDay = (value: string) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date(value));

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

    const params = new URL(req.url).searchParams;
    const range = params.get("range") ?? "7d";
    const propertyId = params.get("propertyId");
    const scope = params.get("scope") ?? "legacy";
    if (scope !== "all" && scope !== "legacy") return json({ error: "Unsupported analytics scope." }, 400);
    if (propertyId && !uuid(propertyId)) return json({ error: "Invalid analytics property." }, 400);
    const now = new Date();
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const start = new Date(localDate + "T00:00:00+02:00");
    if (range === "7d") start.setTime(start.getTime() - 6 * 86400000);
    else if (range === "30d") start.setTime(start.getTime() - 29 * 86400000);
    else if (range === "mtd") { const [year, month] = localDate.split("-"); start.setTime(new Date(year + "-" + month + "-01T00:00:00+02:00").getTime()); }
    else if (range !== "today") return json({ error: "Unsupported date range." }, 400);

    const db = createClient(hubUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const propertyColumns = "id,public_key,property_kind,display_name,canonical_url,tracking_status,consent_required,created_at";
    const { data: properties, error: propertiesError } = await db.from("analytics_properties")
      .select(propertyColumns).order("created_at", { ascending: false }).limit(200);
    if (propertiesError) throw propertiesError;
    let selectedProperty = null;
    if (propertyId) {
      selectedProperty = (properties ?? []).find(property => property.id === propertyId) ?? null;
      if (!selectedProperty) return json({ error: "Analytics property not found." }, 404);
    }

    let query = db.from("website_analytics_events")
      .select("visitor_id,session_id,event_type,service_key,source,medium,campaign,utm_content,utm_term,referrer_host,page_path,page_title,device_class,country_code,region,city,created_at")
      .gte("created_at", start.toISOString())
      .order("created_at", { ascending: false })
      .limit(10000);
    query = propertyId ? query.eq("property_id", propertyId) : scope === "all" ? query : query.is("property_id", null);
    const { data, error } = await query;
    if (error) throw error;

    const events = data ?? [];
    const pageViews = events.filter(event => event.event_type === "page_view");
    const serviceClicks = events.filter(event => event.event_type === "service_click");
    const visitors = new Set(pageViews.map(event => event.visitor_id));
    const sessions = new Set(pageViews.map(event => event.session_id));
    const visitorSessions = new Map<string, Set<string>>();
    for (const event of pageViews) {
      if (!visitorSessions.has(event.visitor_id)) visitorSessions.set(event.visitor_id, new Set());
      visitorSessions.get(event.visitor_id)!.add(event.session_id);
    }
    const returningVisitors = [...visitorSessions.values()].filter(value => value.size > 1).length;
    const services: Record<string, number> = { ekhaya_hub: 0, ekhaya_pos: 0, price_checker: 0, digital_solutions: 0, other: 0 };
    for (const event of serviceClicks) {
      const key = event.service_key ?? "other";
      services[key] = (services[key] ?? 0) + 1;
    }
    const sources: Record<string, number> = {};
    const campaigns = new Map<string, { source: string; medium: string; campaign: string; visits: number }>();
    const referrers: Record<string, number> = {};
    const countries: Record<string, number> = {};
    const regions: Record<string, number> = {};
    const cities: Record<string, number> = {};
    const pages = new Map<string, { title: string | null; views: number }>();
    const devices: Record<string, number> = { mobile: 0, desktop: 0, tablet: 0, unknown: 0 };
    const daily = new Map<string, number>();
    for (const event of pageViews) {
      const source = event.source || (event.referrer_host ? "referral" : "direct");
      sources[source] = (sources[source] ?? 0) + 1;
      if (event.referrer_host) referrers[event.referrer_host] = (referrers[event.referrer_host] ?? 0) + 1;
      if (event.country_code) countries[event.country_code] = (countries[event.country_code] ?? 0) + 1;
      if (event.region) regions[event.region] = (regions[event.region] ?? 0) + 1;
      if (event.city) cities[event.city] = (cities[event.city] ?? 0) + 1;
      if (event.campaign || event.medium || event.source) {
        const campaignKey = [event.source || "unknown", event.medium || "unspecified", event.campaign || "uncampaign-tagged"].join(" · ");
        const existingCampaign = campaigns.get(campaignKey) ?? { source: event.source || "unknown", medium: event.medium || "unspecified", campaign: event.campaign || "—", visits: 0 };
        existingCampaign.visits += 1;
        campaigns.set(campaignKey, existingCampaign);
      }
      const existing = pages.get(event.page_path) ?? { title: event.page_title ?? null, views: 0 };
      existing.views += 1;
      if (!existing.title && event.page_title) existing.title = event.page_title;
      pages.set(event.page_path, existing);
      const device = event.device_class ?? "unknown";
      devices[device] = (devices[device] ?? 0) + 1;
      const day = localDay(event.created_at);
      daily.set(day, (daily.get(day) ?? 0) + 1);
    }

    return json({
      range, generated_at: now.toISOString(), property: selectedProperty,
      properties: properties ?? [], property_scope: propertyId ?? (scope === "all" ? "all_properties" : "ekhaya_site_legacy"),
      visitors: visitors.size, new_visitors: Math.max(0, visitors.size - returningVisitors),
      returning_visitors: returningVisitors, page_views: pageViews.length, sessions: sessions.size,
      service_clicks: serviceClicks.length, registrations: null, merchant_activations: null, paying_customers: null,
      services, sources, devices,
      geography: {
        countries: Object.entries(countries).sort((a,b) => b[1]-a[1]).slice(0,20).map(([name,visits]) => ({ name, visits })),
        regions: Object.entries(regions).sort((a,b) => b[1]-a[1]).slice(0,20).map(([name,visits]) => ({ name, visits })),
        cities: Object.entries(cities).sort((a,b) => b[1]-a[1]).slice(0,20).map(([name,visits]) => ({ name, visits })),
      },
      campaigns: [...campaigns.values()].sort((a,b) => b.visits-a.visits).slice(0,30),
      referrers: Object.entries(referrers).sort((a,b) => b[1]-a[1]).slice(0,20).map(([host,visits]) => ({ host, visits })),
      top_pages: [...pages.entries()].map(([path, value]) => ({ path, title: value.title, views: value.views })).sort((a,b) => b.views - a.views).slice(0, 10),
      daily_trend: [...daily.entries()].sort((a,b) => a[0].localeCompare(b[0])).map(([date, views]) => ({ date, views })),
      tracking_status: selectedProperty?.tracking_status ?? "legacy_or_unscoped",
      sampled_events: events.length, capped: events.length === 10000,
    });
  } catch (error) {
    console.error("Owner analytics report failed", error);
    return json({ error: "Website analytics could not be loaded." }, 502);
  }
});
