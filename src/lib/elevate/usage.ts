import { elevateDb } from "@/lib/elevate/db";

export type ElevateUsageReservation = {
  ownerUserId: string;
  usageMonth: string;
  requestId: string;
};

function positiveLimit(value: string | undefined, fallback: number, maximum: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

export function elevateMonthlyRequestLimit() {
  return positiveLimit(process.env.ELEVATE_AI_MONTHLY_REQUEST_LIMIT, 30, 5000);
}

export function elevatePerMinuteRequestLimit() {
  return positiveLimit(process.env.ELEVATE_AI_PER_MINUTE_LIMIT, 5, 60);
}

export async function reserveElevateAiUsage(ownerUserId: string, requestId: string): Promise<ElevateUsageReservation> {
  const sql = elevateDb();
  const perMinuteLimit = elevatePerMinuteRequestLimit();
  const monthlyLimit = elevateMonthlyRequestLimit();

  const rate = await sql`
    INSERT INTO elevate_ai_rate_windows (owner_user_id, window_start, request_count)
    VALUES (${ownerUserId}, date_trunc('minute', now()), 1)
    ON CONFLICT (owner_user_id, window_start)
    DO UPDATE SET request_count = elevate_ai_rate_windows.request_count + 1
    WHERE elevate_ai_rate_windows.request_count < ${perMinuteLimit}
    RETURNING owner_user_id
  `;
  if (rate.length === 0) throw new Error("AI_RATE_LIMITED");

  const rows = await sql`
    INSERT INTO elevate_ai_usage_monthly
      (owner_user_id, usage_month, monthly_limit, reserved_requests, used_requests)
    VALUES (${ownerUserId}, date_trunc('month', now())::date, ${monthlyLimit}, 1, 0)
    ON CONFLICT (owner_user_id, usage_month)
    DO UPDATE SET
      reserved_requests = elevate_ai_usage_monthly.reserved_requests + 1,
      monthly_limit = EXCLUDED.monthly_limit,
      updated_at = now()
    WHERE elevate_ai_usage_monthly.used_requests + elevate_ai_usage_monthly.reserved_requests
      < EXCLUDED.monthly_limit
    RETURNING usage_month
  `;
  if (rows.length === 0) throw new Error("AI_QUOTA_EXCEEDED");

  return { ownerUserId, usageMonth: String(rows[0].usage_month), requestId };
}

export async function completeElevateAiUsage(
  reservation: ElevateUsageReservation,
  model: string,
  inputTokens: number | null,
  outputTokens: number | null,
  featureCode = "content_generation",
) {
  const sql = elevateDb();
  await sql`
    UPDATE elevate_ai_usage_monthly
    SET reserved_requests = GREATEST(reserved_requests - 1, 0),
        used_requests = used_requests + 1,
        input_tokens = input_tokens + ${inputTokens ?? 0},
        output_tokens = output_tokens + ${outputTokens ?? 0},
        updated_at = now()
    WHERE owner_user_id = ${reservation.ownerUserId}
      AND usage_month = ${reservation.usageMonth}::date
  `;
  await sql`
    INSERT INTO elevate_ai_usage_events
      (owner_user_id, feature_code, model, input_tokens, output_tokens, status, request_id)
    VALUES (${reservation.ownerUserId}, ${featureCode}, ${model},
      ${inputTokens}, ${outputTokens}, 'completed', ${reservation.requestId}::uuid)
  `;
}

export async function releaseElevateAiUsage(
  reservation: ElevateUsageReservation,
  model: string,
  errorCode: string,
  featureCode = "content_generation",
) {
  const sql = elevateDb();
  await sql`
    UPDATE elevate_ai_usage_monthly
    SET reserved_requests = GREATEST(reserved_requests - 1, 0), updated_at = now()
    WHERE owner_user_id = ${reservation.ownerUserId}
      AND usage_month = ${reservation.usageMonth}::date
  `;
  await sql`
    INSERT INTO elevate_ai_usage_events
      (owner_user_id, feature_code, model, status, request_id, error_code)
    VALUES (${reservation.ownerUserId}, ${featureCode}, ${model},
      'failed', ${reservation.requestId}::uuid, ${errorCode.slice(0, 80)})
    ON CONFLICT (request_id) WHERE request_id IS NOT NULL DO NOTHING
  `;
}
