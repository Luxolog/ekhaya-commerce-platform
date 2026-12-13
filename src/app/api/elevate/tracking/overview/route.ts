import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { getElevateStoreIds } from "@/lib/elevate/store-access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    const raw = Number(req.nextUrl.searchParams.get("days") || 30);
    const days = Number.isFinite(raw) ? Math.min(90, Math.max(1, Math.floor(raw))) : 30;
    const sql = elevateDb();

    const own = await sql`SELECT id,name,domain,status,store_id
      FROM elevate_tracking_sites WHERE owner_user_id=${user.id} AND store_id IS NULL
      ORDER BY created_at DESC LIMIT 200`;

    const storeIds = await getElevateStoreIds(req, user);
    // Bound the number of merchant stores/sites processed by a single request.
    // The UI reports truncation rather than silently implying this is complete.
    const boundedStoreIds = storeIds.slice(0, 100);
    const shared = boundedStoreIds.length
      ? await sql`SELECT id,name,domain,status,store_id
          FROM elevate_tracking_sites
          WHERE store_id = ANY(${boundedStoreIds}::uuid[])
          ORDER BY created_at DESC LIMIT 500`
      : [];

    const sites = [...own, ...shared].filter((site, index, all) =>
      all.findIndex(candidate => candidate.id === site.id) === index
    ).slice(0, 500);
    const siteIds = sites.map(site => site.id);
    const stats = siteIds.length
      ? await sql`SELECT site_id,
          count(*)::int AS page_views,
          count(DISTINCT visitor_hash)::int AS unique_visitors,
          count(DISTINCT session_hash)::int AS sessions
        FROM elevate_tracking_events
        WHERE site_id = ANY(${siteIds}::uuid[])
          AND occurred_at >= now() - (${days}::text || ' days')::interval
        GROUP BY site_id`
      : [];
    const bySite = new Map(stats.map(row => [row.site_id, row]));
    const rows = sites.map(site => ({
      ...site,
      summary: bySite.get(site.id) || { page_views: 0, unique_visitors: 0, sessions: 0 },
    }));
    const total = rows.reduce((sum, site) => ({
      page_views: sum.page_views + Number(site.summary.page_views || 0),
      unique_visitors: sum.unique_visitors + Number(site.summary.unique_visitors || 0),
      sessions: sum.sessions + Number(site.summary.sessions || 0),
    }), { page_views: 0, unique_visitors: 0, sessions: 0 });

    return NextResponse.json({
      period_days: days,
      summary: total,
      sites: rows,
      truncated: storeIds.length > boundedStoreIds.length || own.length >= 200 || shared.length >= 500,
      unique_visitors_note: "Unique browsers are summed per site; the same browser visiting multiple sites may be counted more than once.",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    const status = message === "UNAUTHORIZED" ? 401
      : message === "AUTH_NOT_CONFIGURED" || message === "STORE_MEMBERSHIP_LOOKUP_FAILED" ? 503 : 500;
    return NextResponse.json({
      error: message === "UNAUTHORIZED" ? "Sign in to view analytics."
        : message === "STORE_MEMBERSHIP_LOOKUP_FAILED" ? "Could not verify store membership. Please try again."
        : "Unable to load analytics overview.",
    }, { status });
  }
}
