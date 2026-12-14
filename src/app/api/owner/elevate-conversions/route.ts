import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const noStore = { "Cache-Control": "no-store, max-age=0" };

type OwnerUser = { id?: string; email_confirmed_at?: string | null; app_metadata?: { role?: string; is_owner?: boolean; roles?: unknown } };

async function requireOwner(request: NextRequest): Promise<OwnerUser> {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) throw new Error("UNAUTHORIZED");
  const authUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\\/+$/, "");
  const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!authUrl || !authKey) throw new Error("AUTH_NOT_CONFIGURED");
  const response = await fetch(new URL("/auth/v1/user", authUrl), {
    headers: { apikey: authKey, Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("UNAUTHORIZED");
  const user = await response.json() as OwnerUser;
  const app = user.app_metadata ?? {};
  const roles = Array.isArray(app.roles) ? app.roles : [];
  if (!user.email_confirmed_at) throw new Error("EMAIL_NOT_VERIFIED");
  if (!(app.role === "owner" || app.is_owner === true || roles.includes("owner"))) throw new Error("OWNER_ACCESS_REQUIRED");
  return user;
}

function signature(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function signatureMatches(expected: string, supplied: string) {
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;
  const expectedBytes = Buffer.from(expected, "hex");
  const suppliedBytes = Buffer.from(supplied, "hex");
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

function hubEndpoint() {
  const origin = process.env.EKHAYA_HUB_ORIGIN;
  if (!origin) throw new Error("HUB_INTEGRATION_NOT_CONFIGURED");
  return new URL("/api/integrations/elevate/prospects", origin);
}

function hubSecret() {
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!secret) throw new Error("HUB_INTEGRATION_NOT_CONFIGURED");
  return secret;
}

function ownerError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Owner sign-in is required." }, { status: 401, headers: noStore });
  if (message === "EMAIL_NOT_VERIFIED") return NextResponse.json({ error: "Verify your email address before using owner access." }, { status: 403, headers: noStore });
  if (message === "OWNER_ACCESS_REQUIRED") return NextResponse.json({ error: "Owner permission is required." }, { status: 403, headers: noStore });
  if (message === "AUTH_NOT_CONFIGURED" || message === "HUB_INTEGRATION_NOT_CONFIGURED") return NextResponse.json({ error: "The Hub conversion integration is not configured for this environment." }, { status: 503, headers: noStore });
  return NextResponse.json({ error: "The Hub conversion request could not be completed." }, { status: 503, headers: noStore });
}

export async function GET(request: NextRequest) {
  try {
    await requireOwner(request);
    const sql = elevateDb();
    const prospects = await sql`
      SELECT id, owner_user_id, name, email, contact_person, website_url, phone, stage, created_at
      FROM elevate_prospects
      WHERE archived_at IS NULL
      ORDER BY created_at DESC
      LIMIT 100
    `;

    let conversions: Record<string, unknown>[] = [];
    let hubStatusAvailable = false;
    try {
      const endpoint = hubEndpoint();
      endpoint.searchParams.set("list", "1");
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const nonce = randomUUID();
      const signed = signature(hubSecret(), `${timestamp}.${nonce}.GET.${endpoint.pathname}${endpoint.search}`);
      const response = await fetch(endpoint, {
        headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": signed },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      const payload = await response.json().catch(() => ({})) as { success?: boolean; conversions?: Record<string, unknown>[] };
      if (response.ok && payload.success === true) {
        conversions = payload.conversions ?? [];
        hubStatusAvailable = true;
      }
    } catch {
      hubStatusAvailable = false;
    }

    return NextResponse.json({ prospects, conversions, hubStatusAvailable }, { headers: noStore });
  } catch (error) {
    if (error instanceof Error && error.message === "HUB_INTEGRATION_NOT_CONFIGURED") {
      return NextResponse.json({ error: "The Hub conversion integration is not configured for this environment." }, { status: 503, headers: noStore });
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED" || message === "EMAIL_NOT_VERIFIED" || message === "OWNER_ACCESS_REQUIRED" || message === "AUTH_NOT_CONFIGURED") return ownerError(error);
    return NextResponse.json({ error: "Unable to load Elevate prospects or Hub conversion status. Confirm the Elevate migrations and Hub integration settings." }, { status: 503, headers: noStore });
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await requireOwner(request);
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "A same-origin owner request is required." }, { status: 403, headers: noStore });
    }

    let body: { prospectId?: string };
    try { body = await request.json() as { prospectId?: string }; }
    catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: noStore }); }
    const prospectId = typeof body.prospectId === "string" ? body.prospectId.trim() : "";
    if (!uuid.test(prospectId)) return NextResponse.json({ error: "A valid Elevate prospect ID is required." }, { status: 400, headers: noStore });

    const sql = elevateDb();
    const rows = await sql`
      SELECT id, owner_user_id, name, email, contact_person, website_url, phone, notes
      FROM elevate_prospects
      WHERE id = ${prospectId} AND archived_at IS NULL
      LIMIT 1
    `;
    const prospect = rows[0];
    if (!prospect) return NextResponse.json({ error: "Elevate prospect not found." }, { status: 404, headers: noStore });

    const payload = {
      sourceProspectId: prospect.id,
      sourceOwnerUserId: prospect.owner_user_id,
      requestId: randomUUID(),
      merchantName: typeof prospect.contact_person === "string" && prospect.contact_person.trim() ? prospect.contact_person.trim() : prospect.name,
      merchantEmail: prospect.email ?? "",
      businessName: prospect.name,
      businessWebsite: prospect.website_url ?? null,
      businessPhone: prospect.phone ?? null,
      businessDescription: typeof prospect.notes === "string" ? prospect.notes.slice(0, 2000) : null,
      ownerPortalActorUserId: owner.id ?? null,
    };
    const rawBody = JSON.stringify(payload);
    const endpoint = hubEndpoint();
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const digest = createHash("sha256").update(rawBody).digest("hex");
    const signed = signature(hubSecret(), `${timestamp}.${nonce}.POST.${endpoint.pathname}.${digest}`);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-ekhaya-timestamp": timestamp,
        "x-ekhaya-nonce": nonce,
        "x-ekhaya-signature": signed,
      },
      body: rawBody,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json().catch(() => ({})) as {
      success?: boolean; error?: string;
      conversion?: { id?: string; status?: string; provisioned_store_id?: string | null };
    };
    if (!response.ok || result.success !== true) {
      return NextResponse.json({ error: result.error ?? "Hub did not accept the conversion request." }, { status: response.status >= 400 && response.status < 500 ? response.status : 502, headers: noStore });
    }

    let crmSync = "not_required";
    if (result.conversion?.status === "provisioned" && result.conversion.provisioned_store_id) {
      const updated = await sql`
        UPDATE elevate_prospects
        SET stage = 'converted', updated_at = now()
        WHERE id = ${prospect.id} AND owner_user_id = ${prospect.owner_user_id} AND archived_at IS NULL
        RETURNING id
      `;
      crmSync = updated.length ? "synced" : "pending_retry";
    }
    return NextResponse.json({ success: true, conversion: result.conversion, crmSync }, { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED" || message === "EMAIL_NOT_VERIFIED" || message === "OWNER_ACCESS_REQUIRED" || message === "AUTH_NOT_CONFIGURED" || message === "HUB_INTEGRATION_NOT_CONFIGURED") return ownerError(error);
    return NextResponse.json({ error: "Hub prospect conversion could not be completed. No conversion should be assumed." }, { status: 503, headers: noStore });
  }
}
