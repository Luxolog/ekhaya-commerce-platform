import { createHmac, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };
const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });

type OwnerUser = { app_metadata?: Record<string, unknown> };
function endpoint(name: string, fallbackPath: string): URL | null {
  try {
    const publicOrigin = process.env.EKHAYA_PUBLIC_ORIGIN || "https://ekhayatech.co.za";
    const value = process.env[name] || new URL(fallbackPath, publicOrigin).toString();
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url;
  } catch { return null; }
}
async function verifyOwner(token: string): Promise<{ ok: true } | { ok: false; message: string; status: number }> {
  const authUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!authUrl || !authKey) return { ok: false, message: "Owner authentication is not configured.", status: 503 };
  let url: URL;
  try { url = new URL(authUrl); if (url.protocol !== "https:") throw new Error("invalid"); }
  catch { return { ok: false, message: "Owner authentication is misconfigured.", status: 503 }; }
  try {
    const response = await fetch(new URL("/auth/v1/user", url), {
      headers: { apikey: authKey, Authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ok: false, message: "Your owner session is invalid or has expired.", status: 401 };
    const user = await response.json() as OwnerUser;
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return { ok: false, message: "Owner permission is required.", status: 403 };
    return { ok: true };
  } catch { return { ok: false, message: "Owner authentication service is unavailable.", status: 502 }; }
}
async function signedGet(url: URL, secret: string) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomUUID();
  // The public POS mount is /pos, while POS signs its internal Next.js basePath-stripped route.
  const pathname = url.pathname.startsWith("/pos/") ? url.pathname.slice("/pos".length) : url.pathname;
  const signature = createHmac("sha256", secret)
    .update(timestamp + "." + nonce + ".GET." + pathname + url.search)
    .digest("hex");
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-ekhaya-timestamp": timestamp,
      "x-ekhaya-nonce": nonce,
      "x-ekhaya-signature": signature,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("POS source returned HTTP " + response.status + ".");
  if (!data || data.product !== "ekhaya-pos" || data.schemaVersion !== 1) throw new Error("POS source returned an unsupported response.");
  return data as Record<string, unknown>;
}

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail("Owner sign-in is required.", 401);
  const owner = await verifyOwner(token);
  if (!owner.ok) return fail(owner.message, owner.status);

  const summaryUrl = endpoint(
    "EKHAYA_POS_SUMMARY_URL",
    "/pos/api/platform/owner-summary/v1",
  );
  const businessesUrl = endpoint(
    "EKHAYA_POS_BUSINESSES_URL",
    "/pos/api/platform/owner-businesses/v1",
  );
  const activityUrl = endpoint(
    "EKHAYA_POS_ACTIVITY_URL",
    "/pos/api/platform/owner-activity/v1",
  );
  const secret = process.env.EKHAYA_POS_INTEGRATION_SECRET;
  if (!summaryUrl || !businessesUrl || !activityUrl || !secret) {
    return fail("The signed Ekhaya POS reporting connection is not configured.", 503);
  }
  const validPath = (actual: string, apiPath: string) =>
    actual === apiPath || actual === "/pos" + apiPath;
  if (!validPath(summaryUrl.pathname, "/api/platform/owner-summary/v1") ||
      !validPath(businessesUrl.pathname, "/api/platform/owner-businesses/v1") ||
      !validPath(activityUrl.pathname, "/api/platform/owner-activity/v1")) {
    return fail("The Ekhaya POS reporting endpoint paths are invalid.", 503);
  }
  if (new Set([summaryUrl.origin, businessesUrl.origin, activityUrl.origin]).size !== 1) {
    return fail("The Ekhaya POS reporting endpoints must use one trusted origin.", 503);
  }

  const businessesQuery = new URLSearchParams({ page: "1", pageSize: "100" });
  businessesUrl.search = businessesQuery.toString();
  const from = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(Date.now() - 29 * 86400000));
  const activityQuery = new URLSearchParams({ page: "1", pageSize: "100", from });
  activityUrl.search = activityQuery.toString();

  try {
    const [summary, businesses, activity] = await Promise.all([
      signedGet(summaryUrl, secret),
      signedGet(businessesUrl, secret),
      signedGet(activityUrl, secret),
    ]);
    if (!summary.summary || !Array.isArray(businesses.businesses) || !Array.isArray(activity.events)) {
      return fail("Ekhaya POS returned incomplete owner reporting data.", 502);
    }
    return NextResponse.json({
      source: "live",
      generatedAt: summary.generatedAt,
      summary: summary.summary,
      businesses: businesses.businesses,
      businessTotal: businesses.totalCount,
      activity: activity.events,
      activityTotal: activity.totalCount,
    }, { headers });
  } catch (error) {
    console.error("POS owner reporting failed:", error instanceof Error ? error.message : "Unknown error");
    return fail("Live Ekhaya POS reporting is temporarily unavailable.", 502);
  }
}
