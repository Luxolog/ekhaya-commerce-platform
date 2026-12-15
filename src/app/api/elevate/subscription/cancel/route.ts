import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { getElevateAccessDecision } from "@/lib/elevate/access";
import { cancelPayFastSandboxSubscription } from "@/lib/elevate/payfast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Schedule cancellation at the end of the already-paid billing period. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const sql = elevateDb();
    const existing = await sql`
      SELECT id, status, current_period_end, cancel_at_period_end, billing_provider, provider_reference
      FROM elevate_subscriptions
      WHERE owner_user_id = ${user.id}
        AND status IN ('active', 'past_due')
        AND current_period_end > now()
      LIMIT 1
    `;
    if (!existing.length || existing[0].cancel_at_period_end) {
      return NextResponse.json({ error: "No cancellable Elevate subscription with a future paid period was found." }, { status: 404 });
    }
    const current = existing[0];
    if (current.billing_provider === "payfast_sandbox") {
      if (!current.provider_reference) {
        return NextResponse.json({ error: "The PayFast subscription token is missing; cancellation was not changed." }, { status: 409 });
      }
      await cancelPayFastSandboxSubscription(String(current.provider_reference));
    }
    const rows = await sql`
      UPDATE elevate_subscriptions
      SET cancel_at_period_end = true,
          updated_at = now()
      WHERE id = ${current.id}::uuid
        AND owner_user_id = ${user.id}
        AND cancel_at_period_end = false
      RETURNING id, status, current_period_end, cancel_at_period_end
    `;
    if (!rows.length) {
      return NextResponse.json({ error: "The subscription changed while cancellation was being processed. Refresh and try again." }, { status: 409 });
    }
    const subscription = rows[0];
    const scheduledAt = subscription.current_period_end
      ? new Date(String(subscription.current_period_end)).toISOString()
      : null;
    await sql`
      INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, details)
      VALUES (
        ${subscription.id}::uuid,
        ${user.id},
        'subscription_cancellation_scheduled',
        ${JSON.stringify({ scheduledAt, statusAtRequest: subscription.status })}::jsonb
      )
    `;
    const access = await getElevateAccessDecision(user.id);
    return NextResponse.json({
      success: true,
      cancellation: "scheduled",
      effectiveAt: scheduledAt,
      access,
      message: "Your cancellation is scheduled for the end of the paid period. Your Elevate access remains active until then.",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Please sign in to manage your Elevate subscription." }, { status: 401 });
    if (message.includes("database is not configured")) return NextResponse.json({ error: "Elevate billing is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to schedule the Elevate cancellation." }, { status: 503 });
  }
}
