import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { ELEVATE_MODULES, ELEVATE_SETUP_FEE_ZAR, getElevatePackagePrice } from "@/lib/elevate/subscriptions";
import { createPayFastCheckout } from "@/lib/elevate/payfast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const body = await request.json() as { modules?: unknown; complete?: unknown };
    const requested = Array.isArray(body.modules) ? body.modules.filter((x): x is string => typeof x === "string") : [];
    const validCodes = ELEVATE_MODULES.map((module) => module.code);
    const requestedCodes = [...new Set(requested)];
    const complete = body.complete === true || validCodes.every((code) => requestedCodes.includes(code));
    const moduleCodes = complete ? validCodes : requestedCodes;
    if (!moduleCodes.length || moduleCodes.some((code) => !validCodes.includes(code as typeof validCodes[number]))) {
      return NextResponse.json({ error: "Select at least one valid Elevate module." }, { status: 400 });
    }

    const sql = elevateDb();
    const existing = await sql`SELECT status FROM elevate_subscriptions WHERE owner_user_id = ${user.id} LIMIT 1`;
    if (existing[0]?.status === "active") {
      return NextResponse.json({ error: "You already have an active Elevate subscription. Manage your current plan instead." }, { status: 409 });
    }

    const monthlyAmount = getElevatePackagePrice(moduleCodes, complete);
    const initialAmount = monthlyAmount + ELEVATE_SETUP_FEE_ZAR;
    const paymentId = `ELEVATE-${randomUUID()}`;
    await sql`
      INSERT INTO elevate_payfast_transactions
        (owner_user_id, merchant_payment_id, package_type, module_codes, initial_amount_zar, recurring_amount_zar, status, payer_email)
      VALUES
        (${user.id}, ${paymentId}, ${complete ? "complete" : moduleCodes.length === 1 ? "individual" : "custom"},
         ${JSON.stringify(moduleCodes)}::jsonb, ${initialAmount}, ${monthlyAmount}, 'pending', ${user.email ?? null})
    `;

    const origin = process.env.EKHAYA_PUBLIC_ORIGIN || request.nextUrl.origin;
    const checkout = createPayFastCheckout({
      return_url: `${origin}/elevate/pricing/?payment=return`,
      cancel_url: `${origin}/elevate/pricing/?payment=cancelled`,
      notify_url: `${origin}/api/elevate/payfast/itn`,
      name_first: "Ekhaya",
      name_last: "Elevate Customer",
      ...(user.email ? { email_address: user.email } : {}),
      m_payment_id: paymentId,
      amount: initialAmount.toFixed(2),
      item_name: "Ekhaya Elevate subscription",
      item_description: `Elevate ${moduleCodes.join(", ")} — setup and first month`,
      subscription_type: "1",
      billing_date: (() => { const date = new Date(); date.setMonth(date.getMonth() + 1); return date.toISOString().slice(0, 10); })(),
      recurring_amount: monthlyAmount.toFixed(2),
      frequency: "3",
      cycles: "0",
    });
    return NextResponse.json({ ...checkout, sandbox: true, currency: "ZAR" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Please sign in to subscribe to Ekhaya Elevate." }, { status: 401 });
    if (message === "PAYFAST_SANDBOX_NOT_CONFIGURED") return NextResponse.json({ error: "PayFast Sandbox credentials are not configured on the server yet." }, { status: 503 });
    if (message.includes("database is not configured")) return NextResponse.json({ error: "Elevate billing database is not configured." }, { status: 503 });
    return NextResponse.json({ error: "Unable to start the PayFast Sandbox checkout." }, { status: 500 });
  }
}
