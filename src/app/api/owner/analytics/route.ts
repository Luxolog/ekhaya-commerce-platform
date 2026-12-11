import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0" };

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function GET(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return error("Owner sign-in is required.", 401);
  const authUrl = process.env.SUPABASE_URL?.replace(/\\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\\/+$/, "");
  const hubKey = process.env.HUB_SUPABASE_ANON_KEY;
  if (!authUrl || !authKey || !hubUrl || !hubKey) return error("Analytics service is not configured.", 503);

  try {
    const auth = await fetch(new URL("/auth/v1/user", authUrl), {
      headers: { apikey: authKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return error("Your owner session is invalid or has expired.", 401);
    const user = await auth.json() as { app_metadata?: Record<string, unknown> };
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return error("Owner permission is required.", 403);

    const range = request.nextUrl.searchParams.get("range") ?? "7d";
    const now = new Date();
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const start = new Date(localDate + "T00:00:00+02:00");
    if (range === "7d") start.setTime(start.getTime() - 6 * 24 * 60 * 60 * 1000);
    else if (range === "30d") start.setTime(start.getTime() - 29 * 24 * 60 * 60 * 1000);
    else if (range === "mtd") { const [year, month] = localDate.split("-"); start.setTime(new Date(year + "-" + month + "-01T00:00:00+02:00").getTime()); }
    else if (range !== "today") return error("Unsupported date range.", 400);

    const response = await fetch(new URL("/rest/v1/rpc/get_website_analytics_report", hubUrl), {
      method: "POST",
      headers: {
        apikey: hubKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_since: start.toISOString() }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Owner analytics RPC failed:", response.status, detail.slice(0, 300));
      return error("Website analytics could not be loaded.", 502);
    }
    const report = await response.json() as Record<string, unknown>;
    return NextResponse.json({
      ...report,
      range,
      generated_at: now.toISOString(),
    }, { headers });
  } catch (e) {
    console.error("Owner analytics report failed:", e instanceof Error ? e.message : "Unknown error");
    return error("Website analytics could not be loaded.", 502);
  }
}
