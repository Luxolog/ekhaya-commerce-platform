import { NextRequest, NextResponse } from "next/server";
import { resolveTxt } from "node:dns/promises";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { canManageElevateStore } from "@/lib/elevate/store-access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireElevateUser(request);
    const accessError = await requireElevateModuleAccess(user.id, "tracking");
    if (accessError) return accessError;
    const { id } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return NextResponse.json({ error: "Invalid tracking site." }, { status: 400 });
    }

    const sql = elevateDb();
    const rows = await sql`SELECT id,domain,verification_token,store_id,owner_user_id
      FROM elevate_tracking_sites
      WHERE id=${id} AND (owner_user_id=${user.id} OR store_id IS NOT NULL)
      LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "Tracking site not found." }, { status: 404 });

    const site = rows[0] as { id: string; domain: string; verification_token: string; store_id: string | null; owner_user_id: string };
    if (site.store_id) {
      if (!await canManageElevateStore(request, user, site.store_id)) {
        return NextResponse.json({ error: "Only store owners and admins can verify this tracking domain." }, { status: 403 });
      }
    } else if (site.owner_user_id !== user.id) {
      return NextResponse.json({ error: "Tracking site not found." }, { status: 404 });
    }

    let records: string[];
    try {
      records = (await resolveTxt("_ekhaya-verify." + site.domain)).flat();
    } catch {
      return NextResponse.json({ verified: false, error: "DNS TXT record was not found yet." }, { status: 409 });
    }
    if (!records.includes("ekhaya-verification=" + site.verification_token)) {
      return NextResponse.json({ verified: false, error: "DNS TXT record does not match the verification token." }, { status: 409 });
    }

    await sql`UPDATE elevate_tracking_sites SET status='active',updated_at=now() WHERE id=${id}`;
    return NextResponse.json({ verified: true, status: "active" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHORIZED" ? 401
      : message === "STORE_MEMBERSHIP_LOOKUP_FAILED" || message === "AUTH_NOT_CONFIGURED" ? 503 : 500;
    return NextResponse.json({
      error: message === "UNAUTHORIZED" ? "Sign in to verify this site."
        : message === "STORE_MEMBERSHIP_LOOKUP_FAILED" ? "Could not verify store permissions."
        : "Unable to verify the tracking domain.",
    }, { status });
  }
}
