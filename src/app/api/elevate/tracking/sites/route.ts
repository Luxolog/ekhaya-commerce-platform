import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function domainOf(input: string): string | null {
  try {
    const url = new URL(input.includes("://") ? input : "https://" + input);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!hostname.includes(".") || isIP(hostname) || hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) return null;
    return hostname;
  } catch {
    return null;
  }
}

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const status = message === "UNAUTHORIZED" ? 401
    : message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured") ? 503 : 500;
  const detail = message === "UNAUTHORIZED" ? "Sign in to manage tracking sites."
    : status === 503 ? "Ekhaya Elevate is not configured." : "Unable to manage tracking sites.";
  return NextResponse.json({ error: detail }, { status });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    const sql = elevateDb();
    const sites = await sql`SELECT id,name,domain,status,store_id,public_key,verification_token,created_at
      FROM elevate_tracking_sites WHERE owner_user_id=${user.id}
      ORDER BY created_at DESC LIMIT 200`;
    return NextResponse.json({ sites, stores: [] }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const name = clean(body.name, 180);
    const domain = domainOf(clean(body.domain, 260));
    if (!name || !domain) {
      return NextResponse.json({ error: "A name and valid public website domain are required." }, { status: 400 });
    }

    const storeId = null;

    const key = randomBytes(24).toString("hex");
    const token = randomBytes(24).toString("hex");
    const sql = elevateDb();
    const rows = await sql`INSERT INTO elevate_tracking_sites
      (owner_user_id,store_id,name,domain,public_key,verification_token)
      VALUES(${user.id},${storeId},${name},${domain},${key},${token})
      RETURNING id,name,domain,status,store_id,verification_token,public_key,created_at`;
    return NextResponse.json({ site: rows[0] }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
    const id = clean(body.id, 64);
    const status = clean(body.status, 24);
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["paused", "active"].includes(status)) {
      return NextResponse.json({ error: "A valid site ID and status are required." }, { status: 400 });
    }

    if (status === "active") {
      return NextResponse.json({ error: "Domain verification is not available yet. Tracking sites must remain inactive until ownership verification is implemented." }, { status: 409 });
    }

    const sql = elevateDb();
    const sites = await sql`SELECT id,store_id FROM elevate_tracking_sites
      WHERE id=${id} AND owner_user_id=${user.id} LIMIT 1`;
    if (!sites.length) return NextResponse.json({ error: "Tracking site not found." }, { status: 404 });


    const rows = status === "active"
      ? await sql`UPDATE elevate_tracking_sites SET status='active',updated_at=now()
          WHERE id=${id} AND status='paused' RETURNING id,status`
      : await sql`UPDATE elevate_tracking_sites SET status='paused',updated_at=now()
          WHERE id=${id} AND status='active' RETURNING id,status`;
    if (!rows.length) {
      return NextResponse.json({ error: "Site cannot change to the requested status. Verify the domain before activating." }, { status: 409 });
    }
    return NextResponse.json({ site: rows[0] });
  } catch (error) {
    return fail(error);
  }
}
