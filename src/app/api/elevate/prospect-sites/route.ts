import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });

export async function POST(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const hubKey = process.env.HUB_SUPABASE_ANON_KEY;
  if (!hubUrl || !hubKey) return fail("Elevate analytics service is not configured.", 503);
  try {
    const body = await request.json() as Record<string, unknown>;
    const response = await fetch(new URL("/functions/v1/elevate-prospect-sites", hubUrl), {
      method: "POST",
      headers: { apikey: hubKey, Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ website_url: body.website_url, display_name: body.display_name }),
      cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return fail(typeof result.error === "string" ? result.error : "Prospect website could not be added.", response.status);
    return NextResponse.json(result, { status: 201, headers });
  } catch {
    return fail("Prospect website could not be added.", 502);
  }
}
