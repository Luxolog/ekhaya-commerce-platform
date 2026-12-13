import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const OWNER_AUTH_URL = "https://itxxnhcjjiynrmivexcb.supabase.co";
const OWNER_AUTH_PUBLISHABLE_KEY = "sb_publishable_FnosMonQeHC4jso8Jv5tcA_AU_59M7t";
type OwnerAuthConfig = { url: URL; key: string };
function ownerAuthConfig(): OwnerAuthConfig | null {
  const rawUrl = Deno.env.get("OWNER_AUTH_SUPABASE_URL") ?? OWNER_AUTH_URL;
  const key = Deno.env.get("OWNER_AUTH_SUPABASE_PUBLISHABLE_KEY") ?? OWNER_AUTH_PUBLISHABLE_KEY;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { url, key };
  } catch { return null; }
}

async function owner(req: Request, config: OwnerAuthConfig) {
  const token = (req.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  const response = await fetch(new URL("/auth/v1/user", config.url), {
    headers: { apikey: config.key, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const user = await response.json();
  const meta = user.app_metadata ?? {};
  if (!(meta.role === "owner" || meta.is_owner === true)) return null;
  return user;
}

Deno.serve(async (req: Request) => {
  const authConfig = ownerAuthConfig();
  if (!authConfig) return json({ error: "Owner authentication service is not configured." }, 503);
  const user = await owner(req, authConfig);
  if (!user) return json({ error: "Owner sign-in is required." }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ error: "Hub owner data connection is not configured." }, 503);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    if (req.method === "POST") {
      const body = await req.json();
      const { data, error } = await db.rpc("owner_portal_change_subscription", {
        p_actor_user_id: user.id,
        p_request_id: body.requestId,
        p_nonce: body.nonce,
        p_subscription_id: body.subscriptionId,
        p_plan_code: body.planCode,
        p_status: body.status,
        p_cancel_at_period_end: body.cancelAtPeriodEnd === true,
        p_reason: body.reason,
      });
      if (error) return json({ error: error.message }, 400);
      return json({ success: true, result: data });
    }
    if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);

    const tasks = await Promise.all([
      db.rpc("owner_portal_operational_summary"),
      db.rpc("owner_portal_merchant_page", { p_page: 1, p_page_size: 100, p_search: null, p_status: null, p_plan: null, p_merchant_id: null }),
      db.from("stores").select("id,owner_user_id,name,slug,status,created_at,updated_at,storefront_theme_id").order("created_at", { ascending: false }).limit(1000),
      db.from("owner_portal_store_product_counts").select("store_id,product_count").limit(1000),
      db.from("store_subscriptions").select("id,user_id,plan_code,status,billing_provider,current_period_start,current_period_end,cancel_at_period_end,created_at").order("created_at", { ascending: false }).limit(1000),
      db.from("orders").select("id,store_id,status,payment_status,grand_total,currency,placed_at,created_at").order("placed_at", { ascending: false }).limit(1000),
      db.from("store_enquiries").select("store_id,status,created_at").order("created_at", { ascending: false }).limit(1000),
      db.from("owner_portal_activity_events").select("id,event_type,event_category,actor_type,merchant_id,store_id,target_type,description,outcome,created_at").order("created_at", { ascending: false }).limit(100),
      db.from("store_domains").select("id,store_id,domain,verification_status,ssl_status,created_at").order("created_at", { ascending: false }).limit(100),
      db.from("plans").select("code,name,monthly_price_zar").eq("is_active", true).order("monthly_price_zar", { ascending: true }),
      db.from("owner_portal_admin_actions").select("id,actor_user_id,target_id,reason,previous_state,new_state,outcome,created_at,completed_at").eq("action", "subscription.change").order("created_at", { ascending: false }).limit(100),
    ]);
    for (const task of tasks) if (task.error) throw task.error;
    const [summary, merchantPage, storesResult, productsResult, subscriptionsResult, ordersResult, enquiriesResult, activityResult, domainsResult, plansResult, actionsResult] = tasks;
    const merchants = (merchantPage.data?.merchants ?? []) as Array<{ id: string; name?: string | null; email?: string | null; status?: string | null; plan_code?: string | null }>;
    const stores = storesResult.data ?? [];
    const products = productsResult.data ?? [];
    const subscriptions = subscriptionsResult.data ?? [];
    const orders = ordersResult.data ?? [];
    const enquiries = enquiriesResult.data ?? [];
    const domains = domainsResult.data ?? [];
    const activity = activityResult.data ?? [];
    const merchantById = new Map(merchants.map((m) => [m.id, m]));
    const productByStore = new Map(products.map((p) => [p.store_id, Number(p.product_count) || 0]));
    const paidOrders = orders.filter((o) => o.payment_status === "paid" && o.currency === "ZAR");
    const enquiryCounts: Record<string, number> = {};
    for (const e of enquiries) enquiryCounts[e.status] = (enquiryCounts[e.status] ?? 0) + 1;

    return json({
      generatedAt: new Date().toISOString(),
      merchantTotal: merchantPage.data?.totalCount ?? merchants.length,
      merchants,
      plans: plansResult.data ?? [],
      subscriptionActions: actionsResult.data ?? [],
      merchantCounts: summary.data?.merchantCounts ?? {},
      subscriptionPayments: summary.data?.subscriptionPayments ?? {},
      stores: stores.map((s) => ({
        id: s.id, name: s.name, slug: s.slug, status: s.status, theme: s.storefront_theme_id,
        createdAt: s.created_at, updatedAt: s.updated_at, merchantId: s.owner_user_id,
        merchantName: merchantById.get(s.owner_user_id)?.name ?? "Merchant account",
        productCount: productByStore.get(s.id) ?? 0,
      })),
      subscriptions: subscriptions.map((s) => ({
        id: s.id, merchantId: s.user_id, merchantName: merchantById.get(s.user_id)?.name ?? "Merchant account",
        plan: s.plan_code, status: s.status, billingProvider: s.billing_provider,
        currentPeriodStart: s.current_period_start, currentPeriodEnd: s.current_period_end,
        cancelAtPeriodEnd: s.cancel_at_period_end, createdAt: s.created_at,
      })),
      orders: {
        total: orders.length, paid: orders.filter((o) => o.payment_status === "paid").length,
        pending: orders.filter((o) => o.payment_status === "pending").length,
        failed: orders.filter((o) => o.payment_status === "failed").length,
        confirmedRevenueZar: paidOrders.reduce((sum: number, o) => sum + (Number(o.grand_total) || 0), 0),
      },
      products: { total: products.reduce((sum: number, p) => sum + (Number(p.product_count) || 0), 0), storesWithProducts: products.filter((p) => Number(p.product_count) > 0).length },
      enquiries: { total: enquiries.length, byStatus: enquiryCounts },
      domains: domains.map((d) => ({ id: d.id, storeId: d.store_id, storeName: stores.find((s) => s.id === d.store_id)?.name ?? "Store", domain: d.domain, verificationStatus: d.verification_status, sslStatus: d.ssl_status, createdAt: d.created_at })),
      activity: activity.map((e) => ({ ...e, merchantName: e.merchant_id ? merchantById.get(e.merchant_id)?.name ?? "Merchant account" : "System", storeName: e.store_id ? stores.find((s) => s.id === e.store_id)?.name ?? "Store" : null })),
    });
  } catch (error) {
    console.error("Hub owner portal data error", error);
    return json({ error: "Hub owner data could not be loaded." }, 502);
  }
});
