import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

export type ElevateStoreMembership = {
  store_id: string;
  role: "owner" | "admin" | "manager" | "staff";
  store_name: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getElevateStoreMemberships(
  request: NextRequest,
  user: ElevateUser,
): Promise<ElevateStoreMembership[]> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!token || !url || !key || !UUID.test(user.id)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const headers = {
    apikey: key,
    Authorization: "Bearer " + token,
    Accept: "application/json",
  };
  const [membershipResponse, ownerStoreResponse] = await Promise.all([
    fetch(url + "/rest/v1/store_members?select=store_id,role,store:stores(name)&user_id=eq." + encodeURIComponent(user.id), {
      headers, cache: "no-store", signal: AbortSignal.timeout(8000),
    }),
    fetch(url + "/rest/v1/stores?select=id,name&owner_user_id=eq." + encodeURIComponent(user.id) + "&status=neq.archived", {
      headers, cache: "no-store", signal: AbortSignal.timeout(8000),
    }),
  ]);
  if (!membershipResponse.ok || !ownerStoreResponse.ok) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const memberships = await membershipResponse.json() as {
    store_id?: string;
    role?: string;
    store?: { name?: string } | null;
  }[];
  const ownedStores = await ownerStoreResponse.json() as { id?: string; name?: string }[];
  if (!Array.isArray(memberships) || !Array.isArray(ownedStores)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const byStore = new Map<string, ElevateStoreMembership>();
  for (const row of memberships) {
    if (!row.store_id || !UUID.test(row.store_id) ||
      !["owner", "admin", "manager", "staff"].includes(row.role || "")) continue;
    byStore.set(row.store_id, {
      store_id: row.store_id,
      role: row.role as ElevateStoreMembership["role"],
      store_name: typeof row.store?.name === "string" ? row.store.name : null,
    });
  }
  for (const store of ownedStores) {
    if (!store.id || !UUID.test(store.id)) continue;
    byStore.set(store.id, { store_id: store.id, role: "owner", store_name: typeof store.name === "string" ? store.name : null });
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
    membership.store_id === storeId && ["owner", "admin", "manager"].includes(membership.role)
  );
}
