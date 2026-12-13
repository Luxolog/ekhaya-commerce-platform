import { NextRequest,NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";
import { auditWebsitePerformance } from "@/lib/elevate/website-performance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access Ekhaya Elevate." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: message || "Performance analysis failed." }, { status: message.includes("not configured") ? 503 : 422 });
}

type PerformanceRow = { id: string; website_audit_id: string; website_url: string; result: Record<string, unknown>; created_at: string };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  try {
    const user = await requireElevateUser(req); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    const id = req.nextUrl.searchParams.get("auditId");
    if (!id || !uuid.test(id)) return NextResponse.json({ error: "Select a valid saved website audit." }, { status: 400 });
    const rows = await elevateDb()`SELECT id,website_audit_id,website_url,result,created_at
      FROM elevate_website_performance WHERE owner_user_id=${user.id} AND website_audit_id=${id}
      ORDER BY created_at DESC LIMIT 20`;
    return NextResponse.json({
      providerConfigured: !!process.env.GOOGLE_PAGESPEED_API_KEY?.trim(),
      reports: (rows as unknown as PerformanceRow[]).map(row => ({
        id: row.id, auditId: row.website_audit_id, websiteUrl: row.website_url,
        result: row.result, createdAt: row.created_at,
      })),
    });
  } catch (error) { return fail(error); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireElevateUser(req); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    let body: unknown;
    try { body = await req.json(); }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const id = body && typeof body === "object" && "auditId" in body ? (body as { auditId: unknown }).auditId : "";
    if (typeof id !== "string" || !uuid.test(id)) return NextResponse.json({ error: "Select a valid saved website audit." }, { status: 400 });

    const sql = elevateDb();
    const audits = await sql`SELECT id,website_url,final_url FROM elevate_website_audits
      WHERE id=${id} AND owner_user_id=${user.id} LIMIT 1`;
    if (!audits.length) return NextResponse.json({ error: "Website audit not found." }, { status: 404 });

    const audit = audits[0] as { website_url: string; final_url: string };
    const normalizeDomain = (value: string) => {
      const host = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
      return host;
    };
    const requestedDomain = normalizeDomain(audit.website_url);
    const finalDomain = normalizeDomain(audit.final_url || audit.website_url);
    if (requestedDomain !== finalDomain) {
      return NextResponse.json({
        error: "This website redirects to a different domain. Verify the destination domain in Elevate Tracking before running PageSpeed.",
      }, { status: 403 });
    }
    // Google PageSpeed fetches the submitted URL from Google's infrastructure.
    // Require DNS TXT ownership verification before sending a prospect URL to
    // this remote crawler. A normal public audit remains available without it.
    const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
    const hubKey = process.env.HUB_SUPABASE_SERVICE_ROLE_KEY;
    if (!hubUrl || !hubKey) {
      return NextResponse.json({ error: "Hub domain verification service is not configured." }, { status: 503 });
    }
    const verificationResponse = await fetch(new URL("/rest/v1/rpc/is_elevate_prospect_domain_verified", hubUrl), {
      method: "POST",
      headers: { apikey: hubKey, Authorization: "Bearer " + hubKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_owner_user_id: user.id, p_domain: finalDomain }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!verificationResponse.ok) {
      return NextResponse.json({ error: "Domain verification could not be checked." }, { status: 503 });
    }
    const domainVerified = await verificationResponse.json();
    if (domainVerified !== true) {
      return NextResponse.json({
        error: "Verify domain ownership in the Elevate prospect workspace before running Google PageSpeed. Public website audits remain available without domain verification.",
      }, { status: 403 });
    }

    // Atomic hourly quota: concurrent requests cannot all pass a count-then-call check.
    const quota = await sql`INSERT INTO elevate_performance_limits(owner_user_id,window_start,request_count)
      VALUES(${user.id},date_trunc('hour',now()),1)
      ON CONFLICT(owner_user_id,window_start)
      DO UPDATE SET request_count=elevate_performance_limits.request_count+1
      WHERE elevate_performance_limits.request_count < 3
      RETURNING request_count,window_start`;
    if (!quota.length) return NextResponse.json({ error: "Performance scan limit reached: maximum 3 per account per hour." }, { status: 429 });
    const reservedWindow = quota[0].window_start;

    try {
      const result = await auditWebsitePerformance(String(audits[0].final_url || audits[0].website_url));
      const saved = await sql`INSERT INTO elevate_website_performance(website_audit_id,owner_user_id,website_url,result)
        VALUES(${id},${user.id},${result.websiteUrl},${JSON.stringify(result)}::jsonb)
        RETURNING id,created_at`;
      return NextResponse.json({
        report: { id: saved[0].id, auditId: id, websiteUrl: result.websiteUrl, result, createdAt: saved[0].created_at },
      }, { status: 201 });
    } catch (error) {
      // Return the reserved quota slot when the provider/audit fails.
      await sql`UPDATE elevate_performance_limits SET request_count=GREATEST(request_count-1,0)
        WHERE owner_user_id=${user.id} AND window_start=${reservedWindow}`;
      throw error;
    }
  } catch (error) { return fail(error); }
}
