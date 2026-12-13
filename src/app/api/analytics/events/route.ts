import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0" };
const allowedOrigins = new Set(["https://ekhayatech.co.za", "https://www.ekhayatech.co.za", "https://hub.ekhayatech.co.za", "https://pos.ekhayatech.co.za", "https://elevate.ekhayatech.co.za", "https://pricechecker.ekhayatech.co.za"]);
const corsHeaders = (origin: string) => ({ ...noStore, "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600", Vary: "Origin" });
const allowedEvents = new Set(["page_view", "service_click"]);
const allowedServices = new Set(["ekhaya_hub", "ekhaya_pos", "price_checker", "digital_solutions", "other"]);

function fail(message: string, status: number, headers: Record<string, string> = noStore) {
  return NextResponse.json({ error: message }, { status, headers });
}
function requestOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  try { const parsed = new URL(origin); return parsed.protocol === "https:" ? parsed.origin : null; }
  catch { return null; }
}
export function OPTIONS(request: NextRequest) {
  const origin = requestOrigin(request);
  if (!origin || !allowedOrigins.has(origin)) return fail("Analytics origin is not allowed.", 403);
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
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
  const origin = requestOrigin(request);
  const host = request.headers.get("host");
  if (request.headers.has("origin") && (!origin || !allowedOrigins.has(origin))) return fail("Origin not allowed.", 403);
  if (origin && host && new URL(origin).host !== host && !allowedOrigins.has(origin)) return fail("Origin not allowed.", 403);
  const responseHeaders = origin && allowedOrigins.has(origin) ? corsHeaders(origin) : noStore;
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return fail("Event payload is too large.", 413, responseHeaders);

  const baseUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const anonKey = process.env.HUB_SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) return fail("Analytics storage is not configured.", 503, responseHeaders);

  try {
    const body = await request.json() as Record<string, unknown>;
    const eventType = clean(body.event_type, 32);
    const visitorId = body.visitor_id;
    const sessionId = body.session_id;
    const eventId = body.event_id;
    if (!eventType || !allowedEvents.has(eventType) || !validUuid(visitorId) || !validUuid(sessionId) || !validUuid(eventId)) {
      return fail("Invalid analytics event.", 400, responseHeaders);
    }
    const serviceValue = clean(body.service_key, 32);
    const service = serviceValue && allowedServices.has(serviceValue) ? serviceValue : null;
    const pagePath = clean(body.page_path, 240);
    if (!pagePath || !pagePath.startsWith("/") || pagePath.startsWith("//")) return fail("Invalid page path.", 400, responseHeaders);

    const response = await fetch(new URL("/rest/v1/rpc/record_website_analytics_event", baseUrl), {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_event: {
          event_id: eventId,
          visitor_id: visitorId,
          session_id: sessionId,
          event_type: eventType,
          page_path: pagePath,
          service_key: eventType === "service_click" ? service : null,
          source: clean(body.source, 100),
          medium: clean(body.medium, 100),
          campaign: clean(body.campaign, 120),
          referrer_host: clean(body.referrer_host, 160),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Analytics event RPC failed:", response.status, detail.slice(0, 300));
      const limited = response.status === 400 && detail.includes("event limit");
      return fail(limited ? "Analytics event limit reached." : "Analytics event could not be saved.", limited ? 429 : 502, responseHeaders);
    }
    return NextResponse.json({ ok: true }, { headers: responseHeaders });
  } catch (error) {
    console.error("Analytics event request failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("Invalid analytics request.", 400, responseHeaders);
  }
}
