import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SUPABASE_URL = "https://itxxnhcjjiynrmivexcb.supabase.co";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const VERCEL_TOKEN = process.env.VERCEL_ANALYTICS_TOKEN ?? "";
const VERCEL_PROJECT_ID = "prj_3uM8bUcc7EMtirwBU7JjXU0mkT7j";
const VERCEL_TEAM_ID = "team_qv75Y71xEv7r4xjPQ2NohHtQ";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Owner sign-in is required." }, { status: 401 });
  }
  if (!SUPABASE_KEY) {
    return NextResponse.json({ error: "Owner analytics authentication is not configured." }, { status: 503 });
  }

  // Reuse the existing owner-only Supabase action as the authorization gate.
  const ownerCheck = await fetch(`${SUPABASE_URL}/functions/v1/marketplace-search`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: authorization,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action: "owner_partner_analytics" }),
    cache: "no-store",
  });
  if (!ownerCheck.ok) {
    return NextResponse.json({ error: "This account does not have Ekhaya owner permissions." }, { status: ownerCheck.status === 401 ? 401 : 403 });
  }

  if (!VERCEL_TOKEN) {
    return NextResponse.json({ configured: false, error: "Website analytics connection is awaiting its Vercel access token." }, { status: 503 });
  }

  const until = new Date();
  const since = new Date(until.getTime() - 7 * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    projectId: VERCEL_PROJECT_ID,
    teamId: VERCEL_TEAM_ID,
    since: since.toISOString(),
    until: until.toISOString(),
  });
  const headers = { Authorization: `Bearer ${VERCEL_TOKEN}` };

  const [countResponse, dailyResponse, pagesResponse, referrersResponse] = await Promise.all([
    fetch(`https://api.vercel.com/v1/query/web-analytics/visits/count?${params}`, { headers, cache: "no-store" }),
    fetch(`https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${new URLSearchParams({ ...Object.fromEntries(params), by: "day", limit: "7" })}`, { headers, cache: "no-store" }),
    fetch(`https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${new URLSearchParams({ ...Object.fromEntries(params), by: "requestPath", limit: "5" })}`, { headers, cache: "no-store" }),
    fetch(`https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${new URLSearchParams({ ...Object.fromEntries(params), by: "referrerHostname", limit: "5" })}`, { headers, cache: "no-store" }),
  ]);

  if (![countResponse, dailyResponse, pagesResponse, referrersResponse].every((response) => response.ok)) {
    return NextResponse.json({ error: "Vercel Analytics could not return the website traffic report." }, { status: 502 });
  }

  const [counts, daily, pages, referrers] = await Promise.all([
    countResponse.json(), dailyResponse.json(), pagesResponse.json(), referrersResponse.json(),
  ]);
  return NextResponse.json({
    configured: true,
    period: { since: since.toISOString(), until: until.toISOString() },
    totals: counts.data,
    daily: daily.data,
    topPages: pages.data,
    topReferrers: referrers.data,
    generatedAt: new Date().toISOString(),
  }, { headers: { "Cache-Control": "private, no-store" } });
}
