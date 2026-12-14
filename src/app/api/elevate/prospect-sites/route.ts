import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });

async function forward(request: NextRequest, method: "POST" | "PATCH") {
  let user: Awaited<ReturnType<typeof requireElevateUser>>;
  try {
    user = await requireElevateUser(request);
    const accessError = await requireElevateModuleAccess(user.id, "intelligence");
    if (accessError) return accessError;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return fail("Ekhaya Elevate sign-in is required.", 401);
    if (message === "EMAIL_NOT_VERIFIED") return fail("Verify your email address before using Ekhaya Elevate.", 403);
    if (message === "ELEVATE_ACCESS_REQUIRED") return fail("This account is not registered for Ekhaya Elevate.", 403);
    return fail("Elevate access could not be verified.", 503);
  }
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail("Ekhaya Elevate sign-in is required.", 401);
  const url = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.HUB_SUPABASE_ANON_KEY;
  if (!url || !key) return fail("Elevate analytics service is not configured.", 503);
  try {
    const body = await request.json() as Record<string, unknown>;
    const payload = method === "POST"
      ? { website_url: body.website_url, display_name: body.display_name }
      : { property_id: body.property_id };
    const response = await fetch(new URL("/functions/v1/elevate-prospect-sites", url), {
      method,
      headers: { apikey: key, Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return fail(typeof data.error === "string" ? data.error : "Prospect website request failed.", response.status);
    return NextResponse.json(data, { status: response.status, headers });
  } catch {
    return fail("Prospect website request failed.", 502);
  }
}

export async function POST(request: NextRequest) { return forward(request, "POST"); }
export async function PATCH(request: NextRequest) { return forward(request, "PATCH"); }
