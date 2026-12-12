import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers: noStore });
const uuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().replace(/[<>\u0000-\u001F]/g, "").slice(0, max) || null : null;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") return fail("Secure origin required.", 403);
    } catch { return fail("Invalid request origin.", 403); }
  }
  if (Number(request.headers.get("content-length") || 0) > 4096) return fail("Event payload is too large.", 413);
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const anonKey = process.env.HUB_SUPABASE_ANON_KEY;
  if (!hubUrl || !anonKey) return fail("Analytics storage is not configured.", 503);
  try {
    const body = await request.json() as Record<string, unknown>;
    if (!uuid(body.property_key) || !uuid(body.event_id) || !uuid(body.visitor_id) || !uuid(body.session_id)) return fail("Invalid analytics identifiers.", 400);
    if (body.event_type !== "page_view" && body.event_type !== "service_click") return fail("Invalid event type.", 400);
    const pagePath = clean(body.page_path, 240);
    if (!pagePath?.startsWith("/") || pagePath.startsWith("//")) return fail("Invalid page path.", 400);
    const response = await fetch(new URL("/rest/v1/rpc/record_property_analytics_event", hubUrl), {
      method: "POST",
      headers: { apikey: anonKey, Authorization: "Bearer " + anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_event: {
        property_key: body.property_key, event_id: body.event_id, visitor_id: body.visitor_id,
        session_id: body.session_id, event_type: body.event_type, page_path: pagePath,
        service_key: clean(body.service_key, 32), page_title: clean(body.page_title, 200),
        device_class: body.device_class, source: clean(body.source, 100), medium: clean(body.medium, 100),
        campaign: clean(body.campaign, 120), referrer_host: clean(body.referrer_host, 160),
      }}),
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Property analytics RPC failed:", response.status, detail.slice(0, 240));
      return fail("Analytics event could not be saved.", 502);
    }
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    console.error("Property analytics request failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("Invalid analytics request.", 400);
  }
}
