import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { elevateDb } from "@/lib/elevate/db";
import { getElevateAccessDecision } from "@/lib/elevate/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    const sql = elevateDb();
    const rows = await sql`
      UPDATE elevate_subscriptions
      SET cancel_at_period_end = false,
          status = 'cancelled',
          updated_at = now()
      WHERE owner_user_id = ${user.id}
        AND status IN ('active', 'past_due')
      RETURNING id, status, current_period_end, cancel_at_period_end
    `;
    if (!rows.length) {
      return NextResponse.json({ error: "No active Elevate subscription was found to cancel." }, { status: 404 });
    }
    const subscription = rows[0];
    const effectiveAt = new Date().toISOString();
    await sql`
      INSERT INTO elevate_subscription_events (subscription_id, owner_user_id, event_type, details)
      VALUES (
        ${subscription.id}::uuid,
        ${user.id},
        ${"subscription_cancelled"},
        ${JSON.stringify({ effectiveAt, previousPeriodEnd: subscription.current_period_end ?? null })}::jsonb
      )
    `;
    const access = await getElevateAccessDecision(user.id);
    return NextResponse.json({
      success: true,
      cancellation: "effective",
      effectiveAt,
      access,
      message: "Your subscription is cancelled immediately. Your business profile is no longer publicly visible and all Elevate services are suspended.",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Please sign in to manage your Elevate subscription." }, { status: 401 });
    if (message.includes("database is not configured")) return NextResponse.json({ error: "Elevate billing is not configured yet." }, { status: 503 });
    return NextResponse.json({ error: "Unable to cancel the Elevate subscription." }, { status: 503 });
  }
}
