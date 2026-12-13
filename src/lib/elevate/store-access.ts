import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

export async function getElevateStoreIds(request: NextRequest, _user: ElevateUser): Promise<string[]> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  // This helper is used to authorise access to merchant-owned resources.
  // Missing credentials must never silently turn a membership lookup into
  // an empty successful result.
  if (!token || !url || !key) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const response = await fetch(url + "/rest/v1/store_memberships?select=store_id", {
    headers: { apikey: key, Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");
  const rows = await response.json() as { store_id?: string }[];
  if (!Array.isArray(rows)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");
  return [...new Set(rows.map(x => x.store_id).filter((x): x is string =>
    typeof x === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x)
  ))];
}
