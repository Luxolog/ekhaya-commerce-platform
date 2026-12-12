import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const validWebsite = (value: unknown): URL | null => {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
      host === "127.0.0.1" || host === "::1" || /^10\./.test(host) || /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^169\.254\./.test(host)) return null;
    return url;
  } catch { return null; }
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const token = (req.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: "Owner sign-in is required." }, 401);
  const hubUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authUrl = "https://itxxnhcjjiynrmivexcb.supabase.co";
  const authKey = "sb_publishable_FnosMonQeHC4jso8Jv5tcA_AU_59M7t";
  if (!hubUrl || !serviceKey) return json({ error: "Analytics storage is not configured." }, 503);
  try {
    const auth = await fetch(new URL("/auth/v1/user", authUrl), {
      headers: { apikey: authKey, Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return json({ error: "Owner session is invalid or expired." }, 401);
    const user = await auth.json();
    const meta = user.app_metadata ?? {};
    if (!(meta.role === "owner" || meta.is_owner === true)) return json({ error: "Owner permission is required." }, 403);
    const body = await req.json();
    const website = validWebsite(body.website_url);
    if (!website) return json({ error: "Enter a valid public HTTPS website address." }, 400);
    const name = typeof body.display_name === "string" ? body.display_name.trim().slice(0,160) : website.hostname;
    if (!name) return json({ error: "A business or website name is required." }, 400);
    const db = createClient(hubUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.from("analytics_properties").insert({
      property_kind: "elevate_prospect", display_name: name, canonical_url: website.toString(),
      owner_user_id: user.id, tracking_status: "not_installed", consent_required: true,
    }).select("id,public_key,display_name,canonical_url,tracking_status,created_at").single();
    if (error) throw error;
    return json({ property: data, audit_status: "not_run", notice: "This record does not collect visitor data. A public-site audit and tracking installation require separate steps and owner authorisation." }, 201);
  } catch (error) {
    console.error("Elevate prospect property creation failed:", error);
    return json({ error: "The prospect website could not be added." }, 500);
  }
});
