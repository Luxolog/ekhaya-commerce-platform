import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers });
}

type OwnerCheck =
  | { user: { id?: string; app_metadata?: Record<string, unknown> } }
  | { error: string; status: number };

async function verifyOwner(token: string): Promise<OwnerCheck> {
  const authUrl = process.env.SUPABASE_URL?.replace(/\\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!authUrl || !authKey) return { error: "Price Checker owner authentication is not configured.", status: 503 };
  const response = await fetch(new URL("/auth/v1/user", authUrl), {
    headers: { apikey: authKey, Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return { error: "Your owner session is invalid or has expired. Please sign in again.", status: 401 };
  const user = await response.json() as { id?: string; app_metadata?: Record<string, unknown> };
  const meta = user.app_metadata ?? {};
  if (!(meta.role === "owner" || meta.is_owner === true)) return { error: "Owner permission is required.", status: 403 };
  return { user };
}

async function callHub(token: string, method: "GET" | "POST", body?: Record<string, unknown>) {
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\\/+$/, "");
  const hubKey = process.env.HUB_SUPABASE_ANON_KEY;
  if (!hubUrl || !hubKey) return fail("Ekhaya Hub connection is not configured.", 503);
  const response = await fetch(new URL("/functions/v1/owner-portal-dashboard", hubUrl), {
    method,
    headers: {
      apikey: hubKey,
      Authorization: "Bearer " + token,
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? { body: JSON.stringify(body ?? {}) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({ error: "Hub data could not be loaded." }));
  return NextResponse.json(data, { status: response.status, headers });
}

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);
  const checked = await verifyOwner(token);
  if ("error" in checked) return fail(checked.error, checked.status);
  return callHub(token, "GET");
}

export async function POST(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);
  const checked = await verifyOwner(token);
  if ("error" in checked) return fail(checked.error, checked.status);

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return fail("Invalid request body.", 400); }

  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (typeof body.subscriptionId !== "string" || !uuid.test(body.subscriptionId) ||
      typeof body.requestId !== "string" || !uuid.test(body.requestId) ||
      typeof body.nonce !== "string" || !/^[a-f0-9-]{32,128}$/i.test(body.nonce)) {
    return fail("A valid subscription and one-time request identifier are required.", 400);
  }
  if (typeof body.planCode !== "string" || !/^[a-z0-9_-]{2,40}$/i.test(body.planCode)) return fail("Select a valid subscription plan.", 400);
  if (typeof body.status !== "string" || !["pending", "trialing", "active", "past_due", "cancelled", "expired"].includes(body.status)) return fail("Select a valid subscription status.", 400);
  if (typeof body.reason !== "string" || body.reason.trim().length < 10 || body.reason.trim().length > 1000) return fail("Enter a reason of at least 10 characters (maximum 1,000).", 400);

  return callHub(token, "POST", { ...body, reason: body.reason.trim() });
}
