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
  const rows = await sql`
    SELECT elevate_reserve_ai_usage(
      ${ownerUserId}, ${requestId}::uuid,
      ${elevatePerMinuteRequestLimit()}, ${elevateMonthlyRequestLimit()}
    ) AS usage_month
  `;
  return { ownerUserId, usageMonth: String(rows[0].usage_month), requestId };
}

export async function releaseElevateAiUsage(
  reservation: ElevateUsageReservation,
  model: string,
  errorCode: string,
  featureCode = "content_generation",
) {
  const sql = elevateDb();
  await sql`
    SELECT elevate_release_ai_usage(
      ${reservation.ownerUserId}, ${reservation.usageMonth}::date,
      ${reservation.requestId}::uuid, ${featureCode}, ${model}, ${errorCode.slice(0, 80)}
    )
  `;
}

export async function saveElevateGeneratedDraft(args: {
  reservation: ElevateUsageReservation;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  channel: string;
  contentType: string;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
}) {
  const sql = elevateDb();
  const rows = await sql`
    SELECT * FROM elevate_save_generated_draft(
      ${args.reservation.ownerUserId},
      ${args.reservation.usageMonth}::date,
      ${args.reservation.requestId}::uuid,
      'content_generation',
      ${args.model},
      ${args.inputTokens},
      ${args.outputTokens},
      ${args.channel},
      ${args.contentType},
      ${args.title},
      ${args.body},
      ${JSON.stringify(args.metadata)}::jsonb
    )
  `;
  if (rows.length !== 1) throw new Error("AI_DRAFT_SAVE_FAILED");
  return rows[0];
}

export async function saveElevateWeeklyPlan(args: {
  reservation: ElevateUsageReservation;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  entries: { title: string; platform: string; body: string; scheduled_for: string }[];
}) {
  const sql = elevateDb();
  return sql`
    SELECT * FROM elevate_save_weekly_plan(
      ${args.reservation.ownerUserId},
      ${args.reservation.usageMonth}::date,
      ${args.reservation.requestId}::uuid,
      'weekly_plan',
      ${args.model},
      ${args.inputTokens},
      ${args.outputTokens},
      ${JSON.stringify(args.entries)}::jsonb
    )
  `;
}


export async function saveElevateMarketReport(args: {
  reservation: ElevateUsageReservation;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  query: string;
  findings: Record<string, unknown>;
}) {
  const sql = elevateDb();
  const rows = await sql`
    SELECT * FROM elevate_save_market_report(
      ${args.reservation.ownerUserId},
      ${args.reservation.usageMonth}::date,
      ${args.reservation.requestId}::uuid,
      'market_intelligence',
      ${args.model},
      ${args.inputTokens},
      ${args.outputTokens},
      ${args.query},
      ${JSON.stringify(args.findings)}::jsonb
    )
  `;
  if (rows.length !== 1) throw new Error("AI_REPORT_SAVE_FAILED");
  return rows[0];
}
