import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { getElevateAccessDecision } from "@/lib/elevate/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Undo a scheduled cancellation while the current paid period is still active.
 * This does not reactivate an expired subscription or collect a payment.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const sql = elevateDb();
    const rows = await sql`
      UPDATE elevate_subscriptions
      SET cancel_at_period_end = false, updated_at = now()
      WHERE owner_user_id = ${user.id}
        AND status = 'active'
        AND cancel_at_period_end = true
        AND current_period_end > now()
        AND billing_provider <> 'payfast_sandbox'
      RETURNING id, status, current_period_end
    `;
    if (!rows.length) {
      return NextResponse.json({
        error: "PayFast Sandbox cancellations are final at the payment provider. When the paid period expires, choose a new Elevate subscription. Other provider cancellations may be reversed before expiry.",
        code: "REACTIVATION_PAYMENT_REQUIRED",
      }, { status: 409 });
    }
    const subscription = rows[0];
    await sql`
      INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, details)
      VALUES (${subscription.id}::uuid, ${user.id}, 'cancellation_reversed',
        ${JSON.stringify({ reversedAt: new Date().toISOString(), currentPeriodEnd: subscription.current_period_end })}::jsonb)
    `;
    return NextResponse.json({
      success: true,
      cancellation: "reversed",
      access: await getElevateAccessDecision(user.id),
      message: "Your scheduled cancellation has been reversed. Your current subscription remains active.",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Please sign in to manage your Elevate subscription." }, { status: 401 });
    if (message.includes("database is not configured")) return NextResponse.json({ error: "Elevate billing is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to reactivate the scheduled Elevate subscription." }, { status: 503 });
  }
}
