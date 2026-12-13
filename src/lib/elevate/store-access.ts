import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

export type ElevateStoreMembership = {
  store_id: string;
  role: "owner" | "admin" | "staff";
  store_name: string | null;
  store_description: string | null;
  store_slug: string | null;
  logo_url: string | null;
  support_email: string | null;
  support_phone: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Hub's canonical schema uses public.store_memberships (not store_members).
 * Ownership is represented by a membership with role='owner'; stores does
 * not contain owner_user_id. Keep this query aligned with the Hub schema.
 */
export async function getElevateStoreMemberships(
  request: NextRequest,
  user: ElevateUser,
): Promise<ElevateStoreMembership[]> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!token || !url || !key || !UUID.test(user.id)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const response = await fetch(
    url + "/rest/v1/store_memberships?select=store_id,role,store:stores(name,slug,status)&user_id=eq." +
      encodeURIComponent(user.id) + "&store.status=neq.archived",
    {
      headers: { apikey: key, Authorization: "Bearer " + token, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const rows = await response.json() as {
    store_id?: string;
    role?: string;
    store?: { name?: string; slug?: string; status?: string } | null;
  }[];
  if (!Array.isArray(rows)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const byStore = new Map<string, ElevateStoreMembership>();
  for (const row of rows) {
    if (!row.store_id || !UUID.test(row.store_id) ||
      !["owner", "admin", "staff"].includes(row.role || "") ||
      !row.store || row.store.status === "archived") continue;
    byStore.set(row.store_id, {
      store_id: row.store_id,
      role: row.role as ElevateStoreMembership["role"],
      store_name: typeof row.store.name === "string" ? row.store.name : null,
      store_description: null,
      store_slug: typeof row.store.slug === "string" ? row.store.slug : null,
      logo_url: null,
      support_email: null,
      support_phone: null,
    });
  }
  return [...byStore.values()];
}

export async function getElevateStoreIds(request: NextRequest, user: ElevateUser): Promise<string[]> {
  const memberships = await getElevateStoreMemberships(request, user);
  return [...new Set(memberships.map(membership => membership.store_id))];
}

export async function canManageElevateStore(request: NextRequest, user: ElevateUser, storeId: string): Promise<boolean> {
  const memberships = await getElevateStoreMemberships(request, user);
  return memberships.some(membership =>
    membership.store_id === storeId && ["owner", "admin"].includes(membership.role)
  );
}
