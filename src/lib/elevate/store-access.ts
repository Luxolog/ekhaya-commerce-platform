import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";

export type ElevateStoreMembership = {
  store_id: string;
  role: "owner" | "admin" | "manager" | "staff";
  store_name: string | null;
  store_description: string | null;
  store_slug: string | null;
  logo_url: string | null;
  support_email: string | null;
  support_phone: string | null;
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
    fetch(url + "/rest/v1/store_members?select=store_id,role,store:stores(name,description,slug,logo_url,support_email,support_phone)&user_id=eq." + encodeURIComponent(user.id), {
      headers, cache: "no-store", signal: AbortSignal.timeout(8000),
    }),
    fetch(url + "/rest/v1/stores?select=id,name,description,slug,logo_url,support_email,support_phone&owner_user_id=eq." + encodeURIComponent(user.id) + "&status=neq.archived", {
      headers, cache: "no-store", signal: AbortSignal.timeout(8000),
    }),
  ]);
  if (!membershipResponse.ok || !ownerStoreResponse.ok) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const memberships = await membershipResponse.json() as {
    store_id?: string;
    role?: string;
    store?: { name?: string; description?: string | null; slug?: string; logo_url?: string | null; support_email?: string | null; support_phone?: string | null } | null;
  }[];
  const ownedStores = await ownerStoreResponse.json() as { id?: string; name?: string; description?: string | null; slug?: string; logo_url?: string | null; support_email?: string | null; support_phone?: string | null }[];
  if (!Array.isArray(memberships) || !Array.isArray(ownedStores)) throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");

  const byStore = new Map<string, ElevateStoreMembership>();
  for (const row of memberships) {
    if (!row.store_id || !UUID.test(row.store_id) ||
      !["owner", "admin", "manager", "staff"].includes(row.role || "")) continue;
    byStore.set(row.store_id, {
      store_id: row.store_id,
      role: row.role as ElevateStoreMembership["role"],
      store_name: typeof row.store?.name === "string" ? row.store.name : null,
      store_description: typeof row.store?.description === "string" ? row.store.description : null,
      store_slug: typeof row.store?.slug === "string" ? row.store.slug : null,
      logo_url: typeof row.store?.logo_url === "string" ? row.store.logo_url : null,
      support_email: typeof row.store?.support_email === "string" ? row.store.support_email : null,
      support_phone: typeof row.store?.support_phone === "string" ? row.store.support_phone : null,
    });
  }
  for (const store of ownedStores) {
    if (!store.id || !UUID.test(store.id)) continue;
    byStore.set(store.id, { store_id: store.id, role: "owner", store_name: typeof store.name === "string" ? store.name : null, store_description: typeof store.description === "string" ? store.description : null, store_slug: typeof store.slug === "string" ? store.slug : null, logo_url: typeof store.logo_url === "string" ? store.logo_url : null, support_email: typeof store.support_email === "string" ? store.support_email : null, support_phone: typeof store.support_phone === "string" ? store.support_phone : null });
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
