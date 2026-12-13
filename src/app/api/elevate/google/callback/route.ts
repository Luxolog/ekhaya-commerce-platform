import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { getElevateAccessDecision } from "@/lib/elevate/access";
import { decryptGoogleTokens, encryptGoogleTokens, hashGoogleOAuthState } from "@/lib/elevate/google-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GoogleTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  error?: string;
};

type StoredGoogleTokens = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  token_type?: string;
};

function returnToIntegrations(request: NextRequest, status: string) {
  const url = new URL("/elevate/integrations/", request.url);
  url.searchParams.set("google", status);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) return returnToIntegrations(request, "cancelled");
  if (!code || !state) return returnToIntegrations(request, "invalid_response");

  try {
    const sql = elevateDb();
    const stateHash = await hashGoogleOAuthState(state);
    const states = await sql`
      DELETE FROM elevate_google_oauth_states
      WHERE state_hash = ${stateHash} AND expires_at > now()
      RETURNING owner_user_id, service
    `;
    if (!states.length) return returnToIntegrations(request, "expired_state");

    const ownerUserId = states[0].owner_user_id as string;
    const service = states[0].service as string;
    const access = await getElevateAccessDecision(ownerUserId, "integrations");
    if (!access.allowed) return returnToIntegrations(request, "subscription_inactive");
    const existingRows = await sql`
      SELECT encrypted_tokens, granted_scopes
      FROM elevate_google_connections
      WHERE owner_user_id = ${ownerUserId} AND service = ${service}
      LIMIT 1
    `;
    let existingTokens: StoredGoogleTokens | null = null;
    if (existingRows[0]?.encrypted_tokens) {
      existingTokens = await decryptGoogleTokens<StoredGoogleTokens>(existingRows[0].encrypted_tokens);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || "";
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || "";
    if (!clientId || !clientSecret || !redirectUri) return returnToIntegrations(request, "not_configured");

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    const tokens = await tokenResponse.json() as GoogleTokenResponse;
    if (!tokenResponse.ok || !tokens.access_token) {
      return returnToIntegrations(request, "token_exchange_failed");
    }

    // Google may omit refresh_token when the account has previously granted access.
    // Preserve the already encrypted refresh token instead of breaking reconnection.
    const refreshToken = tokens.refresh_token || existingTokens?.refresh_token;
    if (!refreshToken) return returnToIntegrations(request, "refresh_token_missing");

    const identityResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    });
    const identity = identityResponse.ok
      ? await identityResponse.json() as { email?: string }
      : {};
    const scopes = (tokens.scope || "").split(" ").filter(Boolean);
    const encrypted = await encryptGoogleTokens({
      access_token: tokens.access_token,
      refresh_token: refreshToken,
      expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
      token_type: tokens.token_type || "Bearer",
    });
    await sql`
      INSERT INTO elevate_google_connections
        (owner_user_id, service, google_email, encrypted_tokens, granted_scopes, connected_at, updated_at)
      VALUES
        (${ownerUserId}, ${service}, ${identity.email || null},
         ${encrypted}, ${scopes.length ? scopes : (existingRows[0]?.granted_scopes || [])}, now(), now())
      ON CONFLICT (owner_user_id, service)
      DO UPDATE SET
        google_email = COALESCE(EXCLUDED.google_email, elevate_google_connections.google_email),
        encrypted_tokens = EXCLUDED.encrypted_tokens,
        granted_scopes = EXCLUDED.granted_scopes,
        connected_at = now(),
        updated_at = now()
    `;
    return returnToIntegrations(request, "connected");
  } catch {
    return returnToIntegrations(request, "connection_failed");
  }
}
