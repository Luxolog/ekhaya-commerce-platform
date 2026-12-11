import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const allowedEvents = new Set(["page_view", "service_click", "registration", "merchant_activation", "purchase"]);
const allowedServices = new Set(["ekhaya_hub", "ekhaya_pos", "price_checker", "digital_solutions", "other"]);

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}
function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.trim().replace(/[<>\u0000-\u001F]/g, "").slice(0, max);
  return result || null;
}
function validUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try { if (new URL(origin).host !== host) return fail("Origin not allowed.", 403); }
    catch { return fail("Invalid request origin.", 403); }
  }
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return fail("Event payload is too large.", 413);

  const baseUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.HUB_SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) return fail("Analytics storage is not configured.", 503);

  try {
    const body = await request.json() as Record<string, unknown>;
    const eventType = clean(body.event_type, 32);
    const visitorId = body.visitor_id;
    const sessionId = body.session_id;
    const eventId = body.event_id;
    if (!eventType || !allowedEvents.has(eventType) || !validUuid(visitorId) || !validUuid(sessionId) || !validUuid(eventId)) {
      return fail("Invalid analytics event.", 400);
    }
    const serviceKeyValue = clean(body.service_key, 32);
    const service = serviceKeyValue && allowedServices.has(serviceKeyValue) ? serviceKeyValue : null;
    const pagePath = clean(body.page_path, 240);
    if (!pagePath || !pagePath.startsWith("/") || pagePath.startsWith("//")) return fail("Invalid page path.", 400);

    const referrer = clean(body.referrer_host, 160);
    const source = clean(body.source, 100);
    const medium = clean(body.medium, 100);
    const campaign = clean(body.campaign, 120);
    const rateUrl = new URL("/rest/v1/website_analytics_events", baseUrl);
    rateUrl.searchParams.set("select", "id");
    rateUrl.searchParams.set("visitor_id", "eq." + visitorId);
    rateUrl.searchParams.set("created_at", "gte." + new Date(Date.now() - 60 * 60 * 1000).toISOString());
    const rateCheck = await fetch(rateUrl, {
      method: "HEAD",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Prefer: "count=exact", Range: "0-0" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!rateCheck.ok) return fail("Analytics rate check is temporarily unavailable.", 503);
    const countHeader = rateCheck.headers.get("content-range") ?? "";
    const recentCount = Number(countHeader.split("/").pop() ?? 0);
    if (Number.isFinite(recentCount) && recentCount >= 200) return fail("Analytics event limit reached.", 429);

    const record = {
      event_id: eventId,
      visitor_id: visitorId,
      session_id: sessionId,
      event_type: eventType,
      page_path: pagePath,
      service_key: eventType === "service_click" ? service : null,
      source,
      medium,
      campaign,
      referrer_host: referrer,
    };
    const response = await fetch(new URL("/rest/v1/website_analytics_events", baseUrl), {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(record),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 409) return NextResponse.json({ ok: true, duplicate: true }, { headers: noStore });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Analytics event insert failed:", response.status, detail.slice(0, 300));
      return fail("Analytics event could not be saved.", 502);
    }
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error("Analytics event request failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("Invalid analytics request.", 400);
  }
}
