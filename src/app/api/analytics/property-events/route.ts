import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number, extra: Record<string, string> = {}) =>
  NextResponse.json({ error: message }, { status, headers: { ...noStore, ...extra } });
const uuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const clean = (value: unknown, limit: number) =>
  typeof value === "string" ? value.trim().replace(/[<>\u0000-\u001F]/g, "").slice(0, limit) || null : null;

// Vercel's city header may be percent-encoded. Treat malformed encoding as plain text.
function decodeURIComponentSafe(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function validatedOrigin(request: NextRequest): string | null {
  const supplied = request.headers.get("origin");
  if (!supplied) return null;
  try {
    const parsed = new URL(supplied);
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && parsed.hostname === "localhost")) return null;
    return parsed.origin;
  } catch { return null; }
}
const corsHeaders = (origin: string) => ({
  ...noStore,
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "600",
  Vary: "Origin",
});

export function OPTIONS(request: NextRequest) {
  const origin = validatedOrigin(request);
  if (!origin) return fail("A valid HTTPS analytics origin is required.", 403);
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(request: NextRequest) {
  const origin = validatedOrigin(request);
  if (!origin) return fail("A valid HTTPS analytics origin is required.", 403);
  const cors = corsHeaders(origin);
  if (Number(request.headers.get("content-length") || 0) > 4096) return fail("Payload too large.", 413, cors);

  const url = process.env.HUB_SUPABASE_URL?.replace(/\\/+$/, "");
  const key = process.env.HUB_SUPABASE_ANON_KEY;
  if (!url || !key) return fail("Analytics storage is not configured.", 503, cors);

  try {
    const body = await request.json() as Record<string, unknown>;
    if (!uuid(body.property_key) || !uuid(body.event_id) || !uuid(body.visitor_id) || !uuid(body.session_id)) {
      return fail("Invalid identifiers.", 400, cors);
    }
    if (body.event_type !== "page_view" && body.event_type !== "service_click") return fail("Invalid event type.", 400, cors);
    const pagePath = clean(body.page_path, 240);
    if (!pagePath?.startsWith("/") || pagePath.startsWith("//")) return fail("Invalid page path.", 400, cors);

    const response = await fetch(new URL("/rest/v1/rpc/record_property_analytics_event", url), {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_event: {
          ...body,
          origin,
          page_path: pagePath,
          page_title: clean(body.page_title, 200),
          source: clean(body.source, 100),
          medium: clean(body.medium, 100),
          campaign: clean(body.campaign, 120),
          referrer_host: clean(body.referrer_host, 160),
          utm_content: clean(body.utm_content, 120),
          utm_term: clean(body.utm_term, 120),
          // Vercel supplies coarse edge geolocation. The request IP is never read or stored.
          country_code: clean(request.headers.get("x-vercel-ip-country"), 2),
          region: clean(request.headers.get("x-vercel-ip-country-region"), 100),
          city: clean(decodeURIComponentSafe(request.headers.get("x-vercel-ip-city")), 100),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 240);
      if (detail.toLowerCase().includes("analytics property rate limit exceeded")) {
        return fail("Analytics event rate limit exceeded.", 429, cors);
      }
      console.error("Property analytics RPC failed", response.status, detail);
      return fail("Analytics event could not be saved.", 502, cors);
    }
    return NextResponse.json({ ok: true }, { headers: cors });
  } catch {
    return fail("Invalid analytics request.", 400, cors);
  }
}
