import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
type OwnerAuthConfig = { url: URL; key: string };
function ownerAuthConfig(): OwnerAuthConfig | null {
  const rawUrl = Deno.env.get("OWNER_AUTH_SUPABASE_URL") ?? "https://itxxnhcjjiynrmivexcb.supabase.co";
  const key = Deno.env.get("OWNER_AUTH_SUPABASE_PUBLISHABLE_KEY") ?? "sb_publishable_FnosMonQeHC4jso8Jv5tcA_AU_59M7t";
  if (!rawUrl || !key) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return { url, key };
  } catch { return null; }
}
function publicHttps(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password ||
        host === "localhost" || host.endsWith(".local") || host === "::1" ||
        /^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^169\.254\./.test(host)) return null;
    return url;
  } catch { return null; }
}
async function authenticatedOwner(request: Request) {
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { error: json({ error: "Ekhaya Elevate sign-in is required." }, 401) };
  const authConfig = ownerAuthConfig();
  if (!authConfig) return { error: json({ error: "Elevate authentication is not configured." }, 503) };
  const response = await fetch(new URL("/auth/v1/user", authConfig.url), {
    headers: { apikey: authConfig.key, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { error: json({ error: "Elevate session is invalid or expired." }, 401) };
  const user = await response.json();
  if (!user.email_confirmed_at) return { error: json({ error: "Verify your email address before using Ekhaya Elevate." }, 403) };
  const app = user.app_metadata ?? {};
  const roles = Array.isArray(app.roles) ? app.roles : [];
  if (app.role !== "elevate" && !roles.includes("elevate")) return { error: json({ error: "This account is not registered for Ekhaya Elevate." }, 403) };
  return { user };
}

Deno.serve(async request => {
  if (request.method !== "POST" && request.method !== "PATCH") return json({ error: "Method not allowed." }, 405);
  try {
    const auth = await authenticatedOwner(request);
    if (auth.error) return auth.error;
    const user = auth.user;
    const hubUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!hubUrl || !serviceKey) return json({ error: "Analytics storage is not configured." }, 503);
    const db = createClient(hubUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await request.json() as Record<string, unknown>;

    if (request.method === "PATCH") {
      const propertyId = typeof body.property_id === "string" ? body.property_id : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(propertyId)) {
        return json({ error: "A valid analytics property ID is required." }, 400);
      }
      const { data: property, error } = await db.from("analytics_properties")
        .select("id,owner_user_id,canonical_url,tracking_status,verification_token,verification_expires_at")
        .eq("id", propertyId).eq("owner_user_id", user.id).eq("property_kind", "elevate_prospect").maybeSingle();
      if (error) throw error;
      if (!property) return json({ error: "Prospect analytics property not found for this owner." }, 404);
      if (property.tracking_status !== "not_installed" || !property.verification_token) {
        return json({ error: "This property is already verified or no longer has a verification token." }, 409);
      }
      if (property.verification_expires_at && new Date(property.verification_expires_at).getTime() < Date.now()) {
        return json({ error: "The DNS verification token has expired. Create a new prospect property to restart verification." }, 410);
      }
      const hostname = new URL(property.canonical_url).hostname.toLowerCase();
      let records: unknown[];
      try {
        records = await Deno.resolveDns("_ekhaya-verify." + hostname, "TXT") as unknown[];
      } catch {
        return json({ error: "DNS TXT verification record was not found yet." }, 422);
      }
      const values = records.map(record => Array.isArray(record) ? record.join("") : String(record));
      if (!values.includes(property.verification_token)) {
        return json({ error: "The DNS TXT record does not match the verification token." }, 422);
      }
      const { data: verified, error: updateError } = await db.from("analytics_properties")
        .update({
          tracking_status: "pending_consent",
          verified_at: new Date().toISOString(),
          verification_token: null,
          verification_expires_at: null,
        })
        .eq("id", propertyId).eq("owner_user_id", user.id)
        .select("id,public_key,property_kind,display_name,canonical_url,tracking_status,consent_required,verified_at")
        .single();
      if (updateError) throw updateError;
      return json({ property: verified, verified: true, notice: "Domain ownership verified. Install the script and collect analytics only after visitor consent." });
    }

    const website = publicHttps(body.website_url);
    if (!website) return json({ error: "Enter a valid public HTTPS website address." }, 400);
    const name = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 160) : website.hostname;
    if (!name) return json({ error: "Website name is required." }, 400);
    const verificationToken = crypto.randomUUID();
    const { data: property, error } = await db.from("analytics_properties").insert({
      property_kind: "elevate_prospect",
      display_name: name,
      canonical_url: website.toString(),
      owner_user_id: user.id,
      tracking_status: "not_installed",
      consent_required: true,
      verification_token: verificationToken,
      verification_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    }).select("id,public_key,property_kind,display_name,canonical_url,tracking_status,consent_required,verification_token,verification_expires_at,created_at").single();
    if (error) throw error;
    return json({
      property,
      audit_status: "not_run",
      dns_record: { type: "TXT", name: "_ekhaya-verify." + website.hostname, value: verificationToken },
      notice: "No visitor data is collected from a URL alone. Verify domain ownership before installing the consent-based tracking script.",
    }, 201);
  } catch (error) {
    console.error("Prospect analytics property request failed", error);
    return json({ error: "Prospect analytics property could not be processed." }, 500);
  }
});
