import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

export type ElevateStoreMembership = { store_id: string; role: "owner" | "admin" | "staff"; store_name: string | null };

export async function getElevateStoreMemberships(request: NextRequest, _user: ElevateUser): Promise<ElevateStoreMembership[]> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!token || !url || !key) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const response = await fetch(url + "/rest/v1/store_memberships?select=store_id,role,store:stores(name)", {
    headers: { apikey: key, Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");
  const rows = await response.json() as { store_id?: string; role?: string; store?: { name?: string } | null }[];
  if (!Array.isArray(rows)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  return rows.flatMap(row => {
    if (typeof row.store_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.store_id) ||
      !["owner", "admin", "staff"].includes(row.role || "")) return [];
    return [{ store_id: row.store_id, role: row.role as ElevateStoreMembership["role"], store_name: typeof row.store?.name === "string" ? row.store.name : null }];
  });
}

export async function getElevateStoreIds(request: NextRequest, user: ElevateUser): Promise<string[]> {
  const memberships = await getElevateStoreMemberships(request, user);
  return [...new Set(memberships.map(membership => membership.store_id))];
}

export async function canManageElevateStore(request: NextRequest, user: ElevateUser, storeId: string): Promise<boolean> {
  const memberships = await getElevateStoreMemberships(request, user);
  return memberships.some(membership =>
    membership.store_id === storeId && (membership.role === "owner" || membership.role === "admin")
  );
}
