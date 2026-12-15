import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { isPayFastSandboxIp, validatePayFastITN, type PayFastFields } from "@/lib/elevate/payfast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const sourceIp = request.headers.get("x-real-ip")?.trim() ?? "";
    if (!sourceIp || !isPayFastSandboxIp(sourceIp)) {
      return new NextResponse("Untrusted PayFast notification source", { status: 403 });
    }
    const form = await request.formData();
    const fields: PayFastFields = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields[key] = value;
    }
    if (!(await validatePayFastITN(fields))) {
      return new NextResponse("Invalid PayFast notification", { status: 400 });
    }
    if (fields.merchant_id !== process.env.PAYFAST_SANDBOX_MERCHANT_ID) {
      return new NextResponse("PayFast merchant did not match", { status: 400 });
    }

    const sql = elevateDb();
    const paymentId = fields.m_payment_id ?? "";
    const paymentStatus = fields.payment_status ?? "";
    const payfastPaymentId = fields.pf_payment_id ?? "";
    const token = fields.token ?? null;
    const amountGross = Number(fields.amount_gross ?? NaN);

    if (paymentId) {
      const transactions = await sql`
        SELECT * FROM elevate_payfast_transactions
        WHERE merchant_payment_id = ${paymentId}
        LIMIT 1
      `;
      const transaction = transactions[0];
      if (transaction) {
        if (String(transaction.status) === "complete") return new NextResponse("OK", { status: 200 });
        if (fields.merchant_id !== process.env.PAYFAST_SANDBOX_MERCHANT_ID ||
            !Number.isFinite(amountGross) ||
            Math.abs(amountGross - Number(transaction.initial_amount_zar)) > 0.01) {
          return new NextResponse("Payment details did not match", { status: 400 });
        }
        if (paymentStatus !== "COMPLETE") {
          await sql`
            UPDATE elevate_payfast_transactions
            SET status = ${paymentStatus === "CANCELLED" ? "cancelled" : "failed"},
                payfast_payment_id = ${payfastPaymentId || null},
                itn_payload = ${JSON.stringify(fields)}::jsonb,
                updated_at = now()
            WHERE id = ${transaction.id}::uuid
          `;
          return new NextResponse("OK", { status: 200 });
        }
        if (!token) return new NextResponse("Missing recurring subscription token", { status: 400 });

        const periodStart = new Date();
        const periodEnd = new Date(periodStart);
        periodEnd.setMonth(periodEnd.getMonth() + 1);
        const subscriptionRows = await sql`
          INSERT INTO elevate_subscriptions
            (owner_user_id, package_type, status, monthly_amount_zar, currency, billing_provider,
             provider_reference, current_period_start, current_period_end, cancel_at_period_end)
          VALUES
            (${transaction.owner_user_id}, ${transaction.package_type}, 'active',
             ${transaction.recurring_amount_zar}, 'ZAR', 'payfast_sandbox',
             ${token}, ${periodStart.toISOString()}, ${periodEnd.toISOString()}, false)
          ON CONFLICT (owner_user_id) DO UPDATE SET
            package_type = EXCLUDED.package_type,
            status = 'active',
            monthly_amount_zar = EXCLUDED.monthly_amount_zar,
            billing_provider = 'payfast_sandbox',
            provider_reference = EXCLUDED.provider_reference,
            current_period_start = EXCLUDED.current_period_start,
            current_period_end = EXCLUDED.current_period_end,
            cancel_at_period_end = false,
            updated_at = now()
          RETURNING id
        `;
        const subscriptionId = subscriptionRows[0].id;
        const moduleCodes = transaction.module_codes as string[];
        await sql`DELETE FROM elevate_subscription_modules WHERE subscription_id = ${subscriptionId}::uuid`;
        for (const moduleCode of ELEVATE_MODULE_PRICE_ROWS(moduleCodes)) {
          await sql`
            INSERT INTO elevate_subscription_modules (subscription_id, module_code, monthly_price_zar)
            VALUES (${subscriptionId}::uuid, ${moduleCode.code}, ${moduleCode.price})
            ON CONFLICT (subscription_id, module_code) DO UPDATE SET monthly_price_zar = EXCLUDED.monthly_price_zar
          `;
        }
        await sql`
          UPDATE elevate_payfast_transactions
          SET status = 'complete', payfast_payment_id = ${payfastPaymentId || null},
              subscription_token = ${token}, itn_payload = ${JSON.stringify(fields)}::jsonb,
              updated_at = now()
          WHERE id = ${transaction.id}::uuid
        `;
        await sql`
          INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, amount_zar, details)
          VALUES (${subscriptionId}::uuid, ${transaction.owner_user_id}, 'payfast_sandbox_subscription_activated',
            ${amountGross}, ${JSON.stringify({ paymentId, payfastPaymentId, token, sandbox: true })}::jsonb)
        `;
        return new NextResponse("OK", { status: 200 });
      }
    }

    if (token && (paymentStatus === "COMPLETE" || paymentStatus === "FAILED" || paymentStatus === "CANCELLED")) {
      const subs = await sql`
        SELECT id, owner_user_id, current_period_end, monthly_amount_zar
        FROM elevate_subscriptions
        WHERE billing_provider = 'payfast_sandbox' AND provider_reference = ${token}
        LIMIT 1
      `;
      if (subs[0]) {
        if (paymentStatus === "COMPLETE" &&
            (!Number.isFinite(amountGross) || Math.abs(amountGross - Number(subs[0].monthly_amount_zar)) > 0.01)) {
          return new NextResponse("Recurring payment amount did not match", { status: 400 });
        }
        const eventType = paymentStatus === "COMPLETE"
          ? "payfast_sandbox_recurring_payment"
          : paymentStatus === "FAILED" ? "payfast_sandbox_recurring_failed" : "payfast_sandbox_recurring_cancelled";
        const inserted = await sql`
          INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, amount_zar, details)
          VALUES (${subs[0].id}::uuid, ${subs[0].owner_user_id}, ${eventType},
            ${Number.isFinite(amountGross) ? amountGross : null},
            ${JSON.stringify({ pf_payment_id: payfastPaymentId, token, sandbox: true })}::jsonb)
          ON CONFLICT DO NOTHING
          RETURNING id
        `;
        if (inserted.length) {
          if (paymentStatus === "COMPLETE") {
            const nextEnd = new Date(Math.max(Date.now(), new Date(String(subs[0].current_period_end ?? Date.now())).getTime()));
            nextEnd.setMonth(nextEnd.getMonth() + 1);
            await sql`
              UPDATE elevate_subscriptions SET status = 'active', current_period_start = now(),
                current_period_end = ${nextEnd.toISOString()}, updated_at = now()
              WHERE id = ${subs[0].id}::uuid
            `;
          } else if (paymentStatus === "FAILED") {
            await sql`UPDATE elevate_subscriptions SET status = 'past_due', updated_at = now() WHERE id = ${subs[0].id}::uuid`;
          } else {
            await sql`UPDATE elevate_subscriptions SET cancel_at_period_end = true, updated_at = now() WHERE id = ${subs[0].id}::uuid`;
          }
        }
      }
    }
    return new NextResponse("OK", { status: 200 });
  } catch {
    return new NextResponse("Unable to process PayFast notification", { status: 500 });
  }
}

function ELEVATE_MODULE_PRICE_ROWS(codes: string[]) {
  const prices: Record<string, number> = {
    marketing_content: 49,
    campaigns_customers: 49,
    intelligence_insights: 49,
  };
  return codes.filter((code) => Object.hasOwn(prices, code)).map((code) => ({ code, price: prices[code] }));
}
