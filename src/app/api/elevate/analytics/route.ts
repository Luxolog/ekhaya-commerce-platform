import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const denied = await requireElevateModuleAccess(user.id, "intelligence_insights");
    if (denied) return denied;
    const sql = elevateDb();
    const [events, content, products, campaigns, contacts, usage] = await Promise.all([
      sql`SELECT event_type, COUNT(*)::int AS total FROM elevate_analytics_events WHERE owner_user_id = ${user.id} AND occurred_at >= now() - interval '30 days' GROUP BY event_type ORDER BY total DESC`,
      sql`SELECT status, COUNT(*)::int AS total FROM elevate_content_drafts WHERE owner_user_id = ${user.id} GROUP BY status`,
      sql`SELECT COUNT(*)::int AS total FROM elevate_products WHERE owner_user_id = ${user.id}`,
      sql`SELECT status, COUNT(*)::int AS total FROM elevate_campaigns WHERE owner_user_id = ${user.id} GROUP BY status`,
      sql`SELECT consent_status, COUNT(*)::int AS total FROM elevate_contacts WHERE owner_user_id = ${user.id} GROUP BY consent_status`,
      sql`SELECT used_requests, reserved_requests, monthly_limit, input_tokens, output_tokens FROM elevate_ai_usage_monthly WHERE owner_user_id = ${user.id} AND usage_month = date_trunc('month', now())::date LIMIT 1`,
    ]);
    const sum = (rows: Array<Record<string, unknown>>) => rows.reduce((n, row) => n + Number(row.total ?? 0), 0);
    return NextResponse.json({
      period: "Last 30 days",
      events,
      totals: {
        contentDrafts: sum(content),
        products: Number(products[0]?.total || 0),
        campaigns: sum(campaigns),
        contacts: sum(contacts),
        consentedContacts: Number(contacts.find(x => x.consent_status === "consented")?.total || 0),
        optedOutContacts: Number(contacts.find(x => x.consent_status === "withdrawn")?.total || 0),
      },
      contentStatuses: content,
      campaignStatuses: campaigns,
      aiUsage: usage[0] ?? { used_requests: 0, reserved_requests: 0, monthly_limit: Number(process.env.ELEVATE_AI_MONTHLY_REQUEST_LIMIT || 30), input_tokens: 0, output_tokens: 0 },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to view Elevate analytics." }, { status: 401 });
    if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to load Elevate analytics." }, { status: 500 });
  }
}
