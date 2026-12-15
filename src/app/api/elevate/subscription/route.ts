import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR, ELEVATE_SETUP_FEE_ZAR } from "@/lib/elevate/subscriptions";
import { getElevateAccessDecision } from "@/lib/elevate/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const sql = elevateDb();
    const [modules, subscriptions] = await Promise.all([
      sql`SELECT module_code, display_name, short_description, monthly_price_zar, included_in_complete, is_available, sort_order
          FROM elevate_module_catalog WHERE is_available = true ORDER BY sort_order ASC`,
      sql`SELECT s.id, s.package_type, s.status, s.monthly_amount_zar, s.current_period_start,
                 s.current_period_end, s.cancel_at_period_end, s.legacy_plan_code,
                 COALESCE(array_agg(sm.module_code) FILTER (WHERE sm.module_code IS NOT NULL), ARRAY[]::varchar[]) AS modules
          FROM elevate_subscriptions s
          LEFT JOIN elevate_subscription_modules sm ON sm.subscription_id = s.id
          WHERE s.owner_user_id = ${user.id}
          GROUP BY s.id
          LIMIT 1`
    ]);
    const access = await getElevateAccessDecision(user.id);
    return NextResponse.json({
      currency: "ZAR",
      completeMonthlyPrice: ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR,
      setupFee: ELEVATE_SETUP_FEE_ZAR,
      modules,
      subscription: subscriptions[0] ?? null,
      access,
      checkoutAvailable: Boolean(process.env.PAYFAST_SANDBOX_MERCHANT_ID && process.env.PAYFAST_SANDBOX_MERCHANT_KEY && process.env.PAYFAST_SANDBOX_PASSPHRASE),\n      paymentProvider: "PayFast Sandbox",\n      sandboxOnly: true,
      message: "You can review the available modules and prices. PayFast Sandbox checkout is available when sandbox credentials are configured."
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Please sign in to view your Elevate subscription." }, { status: 401 });
    if (message.includes("database is not configured")) return NextResponse.json({ error: "Elevate billing is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to load Elevate subscription information." }, { status: 503 });
  }
}
