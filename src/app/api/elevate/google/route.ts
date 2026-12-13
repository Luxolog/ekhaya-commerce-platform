import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";
import { hashGoogleOAuthState } from "@/lib/elevate/google-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GoogleService = "business_profile" | "analytics";
const serviceScopes: Record<GoogleService, string[]> = {
  business_profile: ["https://www.googleapis.com/auth/business.manage"],
  analytics: ["https://www.googleapis.com/auth/analytics.readonly"],
};
const validService = (value: unknown): value is GoogleService =>
  value === "business_profile" || value === "analytics";

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access Ekhaya Elevate." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED") return NextResponse.json({ error: "Ekhaya account authentication is not configured." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process your Google connection." }, { status: 500 });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    const sql = elevateDb();
    const rows = await sql`
      SELECT service, google_email, granted_scopes, connected_at, updated_at
      FROM elevate_google_connections
      WHERE owner_user_id = ${user.id}
      ORDER BY service
    `;
    return NextResponse.json({ connections: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "intelligence_insights"); if (denied) return denied;
    const body = await request.json() as { action?: string; service?: string };
    if (!validService(body.service)) return NextResponse.json({ error: "Choose a supported Google service." }, { status: 400 });
    const sql = elevateDb();

    if (body.action === "disconnect") {
      await sql`DELETE FROM elevate_google_connections WHERE owner_user_id = ${user.id} AND service = ${body.service}`;
      return NextResponse.json({ disconnected: true, service: body.service });
    }
    if (body.action !== "connect") return NextResponse.json({ error: "Unsupported Google connection action." }, { status: 400 });

    const clientId = process.env.GOOGLE_CLIENT_ID || "";
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || "";
    if (!clientId || !redirectUri) {
      return NextResponse.json({ error: "Google OAuth is not configured yet. Please try again later." }, { status: 503 });
    }

    const state = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const stateHash = await hashGoogleOAuthState(state);
    await sql`
      INSERT INTO elevate_google_oauth_states (state_hash, owner_user_id, service, expires_at)
      VALUES (${stateHash}, ${user.id}, ${body.service}, now() + interval '10 minutes')
    `;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: ["openid", "email", "profile", ...serviceScopes[body.service]].join(" "),
      state,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
    });
    return NextResponse.json({ authorization_url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  } catch (error) {
    return errorResponse(error);
  }
}
