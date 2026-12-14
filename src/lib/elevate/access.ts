import { NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

const FEATURE_MODULE: Record<string, string> = {
  marketing_content: "marketing_content",
  campaigns_customers: "campaigns_customers",
  intelligence_insights: "intelligence_insights",
  products: "marketing_content",
  content: "marketing_content",
  calendar: "marketing_content",
  campaigns: "campaigns_customers",
  contacts: "campaigns_customers",
  automations: "campaigns_customers",
  intelligence: "intelligence_insights",
  analytics: "intelligence_insights",
  integrations: "intelligence_insights",
  "website-intelligence": "intelligence_insights",
  "competitor-intelligence": "intelligence_insights",
  tracking: "intelligence_insights",
  prospects: "campaigns_customers",
};

export type ElevateAccessDecision = {
  allowed: boolean;
  reason: "active" | "legacy" | "cancelled" | "expired" | "past_due" | "module_not_included" | "owner_suspended" | "subscription_required";
  subscriptionStatus: string | null;
  publicBusinessVisible: boolean;
};

/**
 * Subscription access is independent of Hub and Price Checker.
 * A scheduled cancellation retains access until the paid period ends.
 * Legacy access must be represented by an explicit active `legacy` subscription row.
 * A missing subscription row is not proof of a historical billing commitment and must deny access.
 */
export async function getElevateAccessDecision(ownerUserId: string, feature?: string): Promise<ElevateAccessDecision> {
  const sql = elevateDb();
  const overrides = await sql`SELECT is_suspended FROM elevate_access_overrides WHERE owner_user_id = ${ownerUserId} LIMIT 1`;
  if (overrides[0]?.is_suspended === true) {
    return { allowed: false, reason: "owner_suspended", subscriptionStatus: null, publicBusinessVisible: false };
  }
  const rows = await sql`
    SELECT s.package_type, s.status, s.current_period_end, s.cancel_at_period_end,
           COALESCE(array_agg(sm.module_code) FILTER (WHERE sm.module_code IS NOT NULL), ARRAY[]::varchar[]) AS modules
    FROM elevate_subscriptions s
    LEFT JOIN elevate_subscription_modules sm ON sm.subscription_id = s.id
    WHERE s.owner_user_id = ${ownerUserId}
    GROUP BY s.id
    LIMIT 1
  `;

  const subscription = rows[0];
  if (!subscription) {
    return { allowed: false, reason: "subscription_required", subscriptionStatus: null, publicBusinessVisible: false };
  }

  const status = String(subscription.status ?? "pending");
  const periodEnd = subscription.current_period_end ? new Date(String(subscription.current_period_end)) : null;
  const now = Date.now();

  if (status === "cancelled" || status === "expired") {
    return { allowed: false, reason: status === "expired" ? "expired" : "cancelled", subscriptionStatus: status, publicBusinessVisible: true };
  }

  if (status === "past_due") {
    const graceDays = Number.isInteger(Number(process.env.ELEVATE_PAYMENT_GRACE_DAYS))
      ? Math.max(0, Math.min(30, Number(process.env.ELEVATE_PAYMENT_GRACE_DAYS)))
      : 7;
    const graceEnd = periodEnd && Number.isFinite(periodEnd.getTime())
      ? periodEnd.getTime() + graceDays * 86400000
      : 0;
    const inGrace = graceEnd > now;
    return { allowed: inGrace, reason: inGrace ? "past_due" : "expired", subscriptionStatus: status, publicBusinessVisible: true };
  }

  if (status !== "active") {
    return { allowed: false, reason: "expired", subscriptionStatus: status, publicBusinessVisible: true };
  }

  // A cancellation scheduled for period end does not remove paid access early.
  // An active record whose paid period has elapsed must no longer grant access.
  if (periodEnd && Number.isFinite(periodEnd.getTime()) && periodEnd.getTime() <= now) {
    return { allowed: false, reason: "expired", subscriptionStatus: status, publicBusinessVisible: true };
  }

  if (feature) {
    const requiredModule = FEATURE_MODULE[feature];
    if (requiredModule && !["complete", "legacy"].includes(String(subscription.package_type)) &&
        !(subscription.modules as string[]).includes(requiredModule)) {
      return { allowed: false, reason: "module_not_included", subscriptionStatus: status, publicBusinessVisible: true };
    }
  }

  return { allowed: true, reason: "active", subscriptionStatus: status, publicBusinessVisible: true };
}

export async function requireElevateModuleAccess(ownerUserId: string, feature: string) {
  const decision = await getElevateAccessDecision(ownerUserId, feature);
  if (decision.allowed) return null;
  const message = decision.reason === "module_not_included"
    ? "This feature is not included in your current Elevate subscription."
    : decision.reason === "owner_suspended"
      ? "Ekhaya Elevate access has been suspended by the platform owner."
      : "Your Ekhaya Elevate subscription is not active. Reactivate your subscription to continue.";
  return NextResponse.json({
    error: message,
    code: decision.reason === "module_not_included" ? "MODULE_NOT_INCLUDED" : decision.reason === "owner_suspended" ? "OWNER_SUSPENDED" : "SUBSCRIPTION_INACTIVE",
    subscriptionStatus: decision.subscriptionStatus,
    reactivationRequired: decision.reason !== "module_not_included" && decision.reason !== "owner_suspended",
  }, { status: decision.reason === "module_not_included" ? 403 : 402 });
}

export async function requireElevateSubscriptionAccess(ownerUserId: string) {
  const decision = await getElevateAccessDecision(ownerUserId);
  if (decision.allowed) return null;
  return NextResponse.json({
    error: decision.reason === "owner_suspended" ? "Ekhaya Elevate access has been suspended by the platform owner." : "Your Ekhaya Elevate subscription is not active. Reactivate your subscription to continue.",
    code: decision.reason === "owner_suspended" ? "OWNER_SUSPENDED" : "SUBSCRIPTION_INACTIVE",
    subscriptionStatus: decision.subscriptionStatus,
    reactivationRequired: decision.reason !== "owner_suspended",
  }, { status: 402 });
}
