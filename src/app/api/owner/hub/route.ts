import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HubMerchant = {
  id: string;
  name: string;
  email: string | null;
  emailVerified: boolean;
  registeredAt: string;
  accountStatus: string;
  lastActivityAt: string | null;
  plan: string;
  subscriptionStatus: string;
  subscriptionPeriodEnd: string | null;
};

type HubStore = {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  updated_at: string;
  storefront_theme_id: string;
};

type HubSubscription = {
  id: string;
  user_id: string;
  plan_code: string;
  status: string;
  billing_provider: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
};

type HubPlan = { code: string; name: string; monthly_price_zar: number };
type HubAdminAction = { id: string; actor_user_id: string; target_id: string; reason: string; previous_state: Record<string, unknown>; new_state: Record<string, unknown>; outcome: string; created_at: string; completed_at: string | null };

type HubActivity = {
  id: string;
  event_type: string;
  event_category: string;
  actor_type: string;
  merchant_id: string | null;
  store_id: string | null;
  target_type: string;
  description: string;
  outcome: string;
  created_at: string;
};

type HubEnquiry = { store_id: string; status: string; created_at: string };
type HubOrder = { id: string; store_id: string; status: string; payment_status: string; grand_total: number; currency: string; placed_at: string; created_at: string };
type HubDomain = {
  id: string;
  store_id: string;
  domain: string;
  verification_status: string;
  ssl_status: string;
  created_at: string;
};
type ProductCount = { store_id: string; product_count: number };
type MerchantPage = { totalCount: number; page: number; pageSize: number; merchants: HubMerchant[] };

const responseHeaders = { "Cache-Control": "no-store, max-age=0" };

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: responseHeaders });
}

async function hubGet<T>(baseUrl: string, serviceKey: string, table: string, query: Record<string, string>): Promise<T> {
  const url = new URL(`/rest/v1/${table}`, baseUrl);
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  const response = await fetch(url, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Hub data source ${table} returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

async function hubRpc<T>(baseUrl: string, serviceKey: string, functionName: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(new URL(`/rest/v1/rpc/${functionName}`, baseUrl), {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(failure?.message ?? `Hub owner function ${functionName} returned HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return jsonError("Owner sign-in is required.", 401);

  const priceCheckerUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const hubServiceKey = process.env.HUB_SUPABASE_SERVICE_ROLE_KEY;

  if (!priceCheckerUrl || !publicKey) {
    return jsonError("Price Checker owner authentication is not configured.", 503);
  }

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", priceCheckerUrl), {
      headers: { apikey: publicKey, Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!authResponse.ok) return jsonError("Your owner session is invalid or has expired. Please sign in again.", 401);

    const user = await authResponse.json() as { app_metadata?: Record<string, unknown> };
    const appMetadata = user.app_metadata ?? {};
    const isOwner = appMetadata.role === "owner" || appMetadata.is_owner === true;
    if (!isOwner) return jsonError("Owner permission is required to view Ekhaya Hub data.", 403);

    if (!hubUrl || !hubServiceKey) {
      return jsonError("The secure Ekhaya Hub data connection has not been configured yet.", 503);
    }

    const [operationalSummary, merchantPage, stores, productCounts, subscriptions, orders, enquiries, activity, domains, plans, subscriptionActions] = await Promise.all([
      hubRpc<Record<string, unknown>>(hubUrl, hubServiceKey, "owner_portal_operational_summary", {}),
      hubRpc<MerchantPage>(hubUrl, hubServiceKey, "owner_portal_merchant_page", {
        p_page: 1,
        p_page_size: 100,
        p_search: null,
        p_status: null,
        p_plan: null,
        p_merchant_id: null,
      }),
      hubGet<HubStore[]>(hubUrl, hubServiceKey, "stores", {
        select: "id,owner_user_id,name,slug,status,created_at,updated_at,storefront_theme_id",
        order: "created_at.desc",
        limit: "1000",
      }),
      hubGet<ProductCount[]>(hubUrl, hubServiceKey, "owner_portal_store_product_counts", {
        select: "store_id,product_count",
        limit: "1000",
      }),
      hubGet<HubSubscription[]>(hubUrl, hubServiceKey, "store_subscriptions", {
        select: "id,user_id,plan_code,status,billing_provider,current_period_start,current_period_end,cancel_at_period_end,created_at",
        order: "created_at.desc",
        limit: "1000",
      }),
      hubGet<HubOrder[]>(hubUrl, hubServiceKey, "orders", {
        select: "id,store_id,status,payment_status,grand_total,currency,placed_at,created_at",
        order: "placed_at.desc",
        limit: "1000",
      }),
      hubGet<HubEnquiry[]>(hubUrl, hubServiceKey, "store_enquiries", {
        select: "store_id,status,created_at",
        order: "created_at.desc",
        limit: "1000",
      }),
      hubGet<HubActivity[]>(hubUrl, hubServiceKey, "owner_portal_activity_events", {
        select: "id,event_type,event_category,actor_type,merchant_id,store_id,target_type,description,outcome,created_at",
        order: "created_at.desc",
        limit: "100",
      }),
      hubGet<HubDomain[]>(hubUrl, hubServiceKey, "store_domains", {
        select: "id,store_id,domain,verification_status,ssl_status,created_at",
        order: "created_at.desc",
        limit: "100",
      }),
      hubGet<HubPlan[]>(hubUrl, hubServiceKey, "plans", {
        select: "code,name,monthly_price_zar",
        is_active: "eq.true",
        order: "monthly_price_zar.asc",
      }),
      hubGet<HubAdminAction[]>(hubUrl, hubServiceKey, "owner_portal_admin_actions", {
        select: "id,actor_user_id,target_id,reason,previous_state,new_state,outcome,created_at,completed_at",
        action: "eq.subscription.change",
        order: "created_at.desc",
        limit: "100",
      }),
    ]);

    const merchants = merchantPage.merchants ?? [];
    const merchantById = new Map(merchants.map((merchant) => [merchant.id, merchant]));
    const productCountByStore = new Map(productCounts.map((item) => [item.store_id, Number(item.product_count) || 0]));
    const storesWithOwners = stores.map((store) => ({
      id: store.id,
      name: store.name,
      slug: store.slug,
      status: store.status,
      theme: store.storefront_theme_id,
      createdAt: store.created_at,
      updatedAt: store.updated_at,
      merchantId: store.owner_user_id,
      merchantName: merchantById.get(store.owner_user_id)?.name ?? "Merchant account",
      productCount: productCountByStore.get(store.id) ?? 0,
    }));
    const subscriptionRows = subscriptions.map((subscription) => ({
      id: subscription.id,
      merchantId: subscription.user_id,
      merchantName: merchantById.get(subscription.user_id)?.name ?? "Merchant account",
      plan: subscription.plan_code,
      status: subscription.status,
      billingProvider: subscription.billing_provider,
      currentPeriodStart: subscription.current_period_start,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      createdAt: subscription.created_at,
    }));
    const paidOrders = orders.filter((order) => order.payment_status === "paid" && order.currency === "ZAR");
    const orderSummary = {
      total: orders.length,
      paid: orders.filter((order) => order.payment_status === "paid").length,
      pending: orders.filter((order) => order.payment_status === "pending").length,
      failed: orders.filter((order) => order.payment_status === "failed").length,
      confirmedRevenueZar: paidOrders.reduce((sum, order) => sum + (Number(order.grand_total) || 0), 0),
    };
    const enquiryCounts = enquiries.reduce<Record<string, number>>((counts, enquiry) => {
      counts[enquiry.status] = (counts[enquiry.status] ?? 0) + 1;
      return counts;
    }, {});
    const domainsWithStores = domains.map((domain) => ({
      id: domain.id,
      storeId: domain.store_id,
      storeName: stores.find((store) => store.id === domain.store_id)?.name ?? "Store",
      domain: domain.domain,
      verificationStatus: domain.verification_status,
      sslStatus: domain.ssl_status,
      createdAt: domain.created_at,
    }));
    const summaryRecord = operationalSummary as {
      merchantCounts?: Record<string, number>;
      subscriptionPayments?: Record<string, number>;
    };

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      merchantTotal: merchantPage.totalCount ?? merchants.length,
      merchants,
      plans,
      subscriptionActions,
      merchantCounts: summaryRecord.merchantCounts ?? {},
      subscriptionPayments: summaryRecord.subscriptionPayments ?? {},
      stores: storesWithOwners,
      subscriptions: subscriptionRows,
      orders: orderSummary,
      products: {
        total: productCounts.reduce((sum, item) => sum + (Number(item.product_count) || 0), 0),
        storesWithProducts: productCounts.filter((item) => Number(item.product_count) > 0).length,
      },
      enquiries: {
        total: enquiries.length,
        byStatus: enquiryCounts,
      },
      domains: domainsWithStores,
      activity: activity.map((event) => ({
        ...event,
        merchantName: event.merchant_id ? merchantById.get(event.merchant_id)?.name ?? "Merchant account" : "System",
        storeName: event.store_id ? stores.find((store) => store.id === event.store_id)?.name ?? "Store" : null,
      })),
    }, { headers: responseHeaders });
  } catch (error) {
    console.error("Ekhaya Hub owner dashboard read failed:", error instanceof Error ? error.message : "Unknown error");
    return jsonError("Ekhaya Hub data could not be loaded. Existing Price Checker owner data is unaffected.", 502);
  }
}


export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return jsonError("Owner sign-in is required.", 401);

  const priceCheckerUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hubUrl = process.env.HUB_SUPABASE_URL?.replace(/\/+$/, "");
  const hubServiceKey = process.env.HUB_SUPABASE_SERVICE_ROLE_KEY;
  if (!priceCheckerUrl || !publicKey) return jsonError("Price Checker owner authentication is not configured.", 503);
  if (!hubUrl || !hubServiceKey) return jsonError("The secure Ekhaya Hub data connection has not been configured yet.", 503);

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", priceCheckerUrl), {
      headers: { apikey: publicKey, Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!authResponse.ok) return jsonError("Your owner session is invalid or has expired. Please sign in again.", 401);
    const user = await authResponse.json() as { id?: string; app_metadata?: Record<string, unknown> };
    const appMetadata = user.app_metadata ?? {};
    if (!(appMetadata.role === "owner" || appMetadata.is_owner === true)) {
      return jsonError("Owner permission is required to change subscriptions.", 403);
    }
    if (!user.id) return jsonError("The signed-in owner identity could not be verified.", 401);

    const body = await request.json() as Record<string, unknown>;
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const subscriptionId = typeof body.subscriptionId === "string" ? body.subscriptionId : "";
    const requestId = typeof body.requestId === "string" ? body.requestId : "";
    const nonce = typeof body.nonce === "string" ? body.nonce : "";
    const planCode = typeof body.planCode === "string" ? body.planCode.trim().toLowerCase() : "";
    const status = typeof body.status === "string" ? body.status : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    const cancelAtPeriodEnd = body.cancelAtPeriodEnd === true;
    if (!uuidPattern.test(subscriptionId) || !uuidPattern.test(requestId) || !/^[a-f0-9-]{32,128}$/i.test(nonce)) {
      return jsonError("A valid subscription and one-time request identifier are required.", 400);
    }
    if (!/^[a-z0-9_-]{2,40}$/.test(planCode)) return jsonError("Select a valid subscription plan.", 400);
    if (!["pending", "trialing", "active", "past_due", "cancelled", "expired"].includes(status)) {
      return jsonError("Select a valid subscription status.", 400);
    }
    if (reason.length < 10 || reason.length > 1000) return jsonError("Enter a reason of at least 10 characters (maximum 1,000).", 400);

    const result = await hubRpc<Record<string, unknown>>(hubUrl, hubServiceKey, "owner_portal_change_subscription", {
      p_actor_user_id: user.id,
      p_request_id: requestId,
      p_nonce: nonce,
      p_subscription_id: subscriptionId,
      p_plan_code: planCode,
      p_status: status,
      p_cancel_at_period_end: cancelAtPeriodEnd,
      p_reason: reason,
    });
    return NextResponse.json({ success: true, result }, { headers: responseHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Subscription change failed.";
    console.error("Ekhaya Hub owner subscription change failed:", message);
    const safeMessage = message.includes("already has another active paid subscription")
      ? "This merchant already has another active paid subscription. Resolve the other subscription before changing this one."
      : message.includes("Selected subscription plan is unavailable")
        ? "The selected plan is not active or is unavailable."
        : message.includes("reason of at least 10 characters")
          ? "Enter a reason of at least 10 characters."
          : "The subscription could not be changed. No subscription change was applied.";
    return jsonError(safeMessage, 400);
  }
}
