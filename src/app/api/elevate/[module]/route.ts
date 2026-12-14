import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess, requireElevateSubscriptionAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";
import { elevateMonthlyRequestLimit, elevatePerMinuteRequestLimit } from "@/lib/elevate/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ module: string }> };
const modules = new Set(["products", "campaigns", "contacts", "calendar", "automations", "intelligence", "analytics", "usage"]);
const text = (value: unknown, max = 2000) => typeof value === "string" ? value.trim().slice(0, max) : "";
const jsonValue = (value: unknown, fallback: unknown) => value && typeof value === "object" ? value : fallback;
const numberValue = (value: unknown) => value === "" || value == null ? null : typeof value === "number" ? (Number.isFinite(value) ? value : NaN) : typeof value === "string" && value.trim() ? Number(value) : NaN;
const validDateOrNull = (value: unknown) => { if (value === "" || value == null) return null; if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return undefined; return new Date(value).toISOString(); };

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Sign in to access Ekhaya Elevate." }, { status: 401 });
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({ error: "Ekhaya Elevate is not configured yet." }, { status: 503 });
  return NextResponse.json({ error: "Unable to process this Elevate request." }, { status: 500 });
}

async function readBody(request: NextRequest) {
  try { return await request.json() as Record<string, unknown>; }
  catch { throw new Error("INVALID_JSON"); }
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const user = await requireElevateUser(request);
    const { module } = await context.params;
    if (!modules.has(module)) return NextResponse.json({ error: "Unknown Elevate module." }, { status: 404 });
    const denied = module === "usage"
      ? await requireElevateSubscriptionAccess(user.id)
      : await requireElevateModuleAccess(user.id, module);
    if (denied) return denied;
    const sql = elevateDb();

    if (module === "products") {
      const items = await sql`SELECT * FROM elevate_products WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 100`;
      return NextResponse.json({ items });
    }
    if (module === "campaigns") {
      const items = await sql`SELECT * FROM elevate_campaigns WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 100`;
      return NextResponse.json({ items });
    }
    if (module === "contacts") {
      const items = await sql`SELECT * FROM elevate_contacts WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 200`;
      return NextResponse.json({ items });
    }
    if (module === "calendar") {
      const items = await sql`SELECT * FROM elevate_content_calendar_entries WHERE owner_user_id = ${user.id} ORDER BY scheduled_for ASC LIMIT 200`;
      return NextResponse.json({ items });
    }
    if (module === "automations") {
      const [items, runs] = await Promise.all([
        sql`SELECT * FROM elevate_automation_rules WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 100`,
        sql`SELECT * FROM elevate_automation_runs WHERE owner_user_id = ${user.id} ORDER BY created_at DESC LIMIT 100`
      ]);
      return NextResponse.json({ items, runs });
    }
    if (module === "intelligence") {
      const items = await sql`SELECT * FROM elevate_marketing_research_reports WHERE owner_user_id = ${user.id} ORDER BY created_at DESC LIMIT 100`;
      return NextResponse.json({ items });
    }
    if (module === "usage") {
      const rows = await sql`
        SELECT usage_month, monthly_limit, reserved_requests, used_requests, input_tokens, output_tokens
        FROM elevate_ai_usage_monthly
        WHERE owner_user_id = ${user.id} AND usage_month = date_trunc('month', now())::date
        LIMIT 1
      `;
      return NextResponse.json({ usage: { ...(rows[0] ?? {
        usage_month: null, monthly_limit: elevateMonthlyRequestLimit(), reserved_requests: 0,
        used_requests: 0, input_tokens: 0, output_tokens: 0
      }), per_minute_limit: elevatePerMinuteRequestLimit() } });
    }

    const [drafts, campaigns, calendar, contacts, automations, generated, approved, dailyActivity] = await Promise.all([
      sql`SELECT COUNT(*)::int AS count FROM elevate_content_drafts WHERE owner_user_id = ${user.id}`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_campaigns WHERE owner_user_id = ${user.id}`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_content_calendar_entries WHERE owner_user_id = ${user.id}`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_contacts WHERE owner_user_id = ${user.id}`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_automation_rules WHERE owner_user_id = ${user.id}`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_analytics_events WHERE owner_user_id = ${user.id} AND event_type = 'content_generated'`,
      sql`SELECT COUNT(*)::int AS count FROM elevate_content_drafts WHERE owner_user_id = ${user.id} AND status = 'approved'`,
      sql`SELECT to_char(date_trunc('day', occurred_at), 'YYYY-MM-DD') AS day, event_type, COUNT(*)::int AS count
          FROM elevate_analytics_events WHERE owner_user_id = ${user.id} AND occurred_at >= now() - interval '7 days'
          GROUP BY 1, 2 ORDER BY 1, 2`
    ]);
    return NextResponse.json({ analytics: {
      content_drafts: drafts[0]?.count ?? 0, campaigns: campaigns[0]?.count ?? 0,
      calendar_entries: calendar[0]?.count ?? 0, contacts: contacts[0]?.count ?? 0,
      automations: automations[0]?.count ?? 0, content_generated: generated[0]?.count ?? 0,
      content_approved: approved[0]?.count ?? 0, daily_activity: dailyActivity,
      measurement_note: "These are Ekhaya first-party recorded counts, not external social-platform reach or engagement."
    } });
  } catch (error) { return fail(error); }
}

export async function POST(request: NextRequest, context: Context) {
  try {
    const user = await requireElevateUser(request);
    const { module } = await context.params;
    if (!modules.has(module) || ["analytics", "usage"].includes(module)) return NextResponse.json({ error: "This module does not accept new records." }, { status: 405 });
    const denied = await requireElevateModuleAccess(user.id, module);
    if (denied) return denied;
    const body = await readBody(request);
    const sql = elevateDb();

    if (module === "products") {
      const name = text(body.product_name, 180);
      const price = numberValue(body.selling_price);
      if (!name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });
      if (Number.isNaN(price) || (price !== null && price < 0)) return NextResponse.json({ error: "Enter a valid non-negative selling price." }, { status: 400 });
      const rows = await sql`
        INSERT INTO elevate_products (owner_user_id, product_name, product_description, category, selling_price, verified_specifications, approved_benefits)
        VALUES (${user.id}, ${name}, ${text(body.product_description, 4000)}, ${text(body.category, 120)},
          ${price}, ${JSON.stringify(jsonValue(body.verified_specifications, {}))}::jsonb,
          ${Array.isArray(body.approved_benefits) ? body.approved_benefits.filter((v): v is string => typeof v === "string").slice(0, 30) : []})
        RETURNING *
      `;
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }
    if (module === "campaigns") {
      const name = text(body.campaign_name, 180);
      if (!name) return NextResponse.json({ error: "Campaign name is required." }, { status: 400 });
      const productId = text(body.product_id, 80) || null;
      if (productId) {
        const owned = await sql`SELECT id FROM elevate_products WHERE id = ${productId}::uuid AND owner_user_id = ${user.id}`;
        if (!owned.length) return NextResponse.json({ error: "Selected product was not found in your account." }, { status: 400 });
      }
      const status = ["draft", "planned", "active", "paused", "completed"].includes(text(body.status)) ? text(body.status) : "draft";
      const budget = numberValue(body.budget_zar);
      const startsAt = validDateOrNull(body.starts_at);
      const endsAt = validDateOrNull(body.ends_at);
      if (Number.isNaN(budget) || startsAt === undefined || endsAt === undefined) return NextResponse.json({ error: "Enter a valid campaign budget and start/end dates." }, { status: 400 });
      if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) return NextResponse.json({ error: "Campaign end date cannot be before its start date." }, { status: 400 });
      const rows = await sql`
        INSERT INTO elevate_campaigns (owner_user_id, campaign_name, objective, channel, status, budget_zar, starts_at, ends_at, target_audience, product_id, performance_metrics)
        VALUES (${user.id}, ${name}, ${text(body.objective, 2000)}, ${text(body.channel, 40)}, ${status},
          ${budget}, ${startsAt}, ${endsAt},
          ${text(body.target_audience, 1000)}, ${productId}::uuid,
          ${JSON.stringify(jsonValue(body.performance_metrics, {}))}::jsonb)
        RETURNING *
      `;
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }
    if (module === "contacts") {
      const fullName = text(body.full_name, 180);
      const email = text(body.email, 320);
      const phone = text(body.phone, 40);
      if (!fullName || (!email && !phone)) return NextResponse.json({ error: "Enter the contact name and at least an email address or phone number." }, { status: 400 });
      const consent = ["unknown", "consented", "withdrawn"].includes(text(body.consent_status)) ? text(body.consent_status) : "unknown";
      if (consent === "consented" && !text(body.consent_basis, 500)) return NextResponse.json({ error: "Record the consent basis before marking this contact as consented." }, { status: 400 });
      const rows = await sql`
        INSERT INTO elevate_contacts (owner_user_id, full_name, email, phone, consent_status, consent_basis, consent_recorded_at, opted_out_at, tags, notes, contact_source)
        VALUES (${user.id}, ${fullName}, ${email || null}, ${phone || null},
          ${consent}, ${text(body.consent_basis, 500)}, ${consent === "consented" ? new Date().toISOString() : null},
          ${consent === "withdrawn" ? new Date().toISOString() : null},
          ${Array.isArray(body.tags) ? body.tags.filter((v): v is string => typeof v === "string").slice(0, 30) : []},
          ${text(body.notes, 2000)}, ${text(body.contact_source, 100)})
        RETURNING *
      `;
      await sql`INSERT INTO elevate_audit_log (owner_user_id, actor_user_id, action, resource, resource_id)
        VALUES (${user.id}, ${user.id}, 'contact_created', 'contact', ${rows[0].id}::uuid)`;
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }
    if (module === "calendar") {
      const platform = text(body.platform, 40);
      const scheduled = text(body.scheduled_for, 60);
      if (!platform || !scheduled || Number.isNaN(Date.parse(scheduled))) return NextResponse.json({ error: "A platform and valid scheduled date are required." }, { status: 400 });
      const status = ["draft", "pending_approval", "approved", "cancelled"].includes(text(body.status)) ? text(body.status) : "draft";
      const draftId = text(body.content_draft_id, 80) || null;
      const campaignId = text(body.campaign_id, 80) || null;
      const productId = text(body.product_id, 80) || null;
      if (draftId && !(await sql`SELECT id FROM elevate_content_drafts WHERE id = ${draftId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected draft was not found in your account." }, { status: 400 });
      if (campaignId && !(await sql`SELECT id FROM elevate_campaigns WHERE id = ${campaignId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected campaign was not found in your account." }, { status: 400 });
      if (productId && !(await sql`SELECT id FROM elevate_products WHERE id = ${productId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected product was not found in your account." }, { status: 400 });
      const rows = await sql`
        INSERT INTO elevate_content_calendar_entries (owner_user_id, content_draft_id, campaign_id, product_id, platform, title, scheduled_for, status, notes)
        VALUES (${user.id}, ${draftId}::uuid, ${campaignId}::uuid, ${productId}::uuid, ${platform},
          ${text(body.title, 240)}, ${scheduled}::timestamptz, ${status}, ${text(body.notes, 2000)})
        RETURNING *
      `;
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }
    if (module === "automations") {
      const name = text(body.rule_name, 180);
      if (!name) return NextResponse.json({ error: "Automation name is required." }, { status: 400 });
      const requestedStatus = text(body.status);
      if (requestedStatus && !["paused", "cancelled"].includes(requestedStatus)) return NextResponse.json({ error: "Automations must remain paused until an approved execution workflow is available." }, { status: 400 });
      const rows = await sql`
        INSERT INTO elevate_automation_rules (owner_user_id, rule_name, trigger_config, action_config, status)
        VALUES (${user.id}, ${name}, ${JSON.stringify(jsonValue(body.trigger_config, {}))}::jsonb,
          ${JSON.stringify(jsonValue(body.action_config, {}))}::jsonb, 'paused')
        RETURNING *
      `;
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }
    const query = text(body.query, 2000);
    if (!query) return NextResponse.json({ error: "Enter a research question or market topic." }, { status: 400 });
    const suppliedFindings = jsonValue(body.findings, {}) as Record<string, unknown>;
    const findings = Object.keys(suppliedFindings).length === 0 && text(body.source_notes, 4000)
      ? { notes: text(body.source_notes, 4000) } : suppliedFindings;
    const rows = await sql`
      INSERT INTO elevate_marketing_research_reports (owner_user_id, report_type, query, findings, sources, evidence_type)
      VALUES (${user.id}, ${text(body.report_type, 60) || "market_research"}, ${query},
        ${JSON.stringify(findings)}::jsonb,
        ${JSON.stringify(Array.isArray(body.sources) ? body.sources : [])}::jsonb, 'user_supplied')
      RETURNING *
    `;
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_JSON") return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    return fail(error);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const user = await requireElevateUser(request);
    const { module } = await context.params;
    if (!modules.has(module)) return NextResponse.json({ error: "Unknown Elevate module." }, { status: 404 });
    const denied = module === "usage"
      ? await requireElevateSubscriptionAccess(user.id)
      : await requireElevateModuleAccess(user.id, module);
    if (denied) return denied;
    const body = await readBody(request);
    const id = text(body.id, 80);
    if (!id) return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
    const sql = elevateDb();
    let rows: Record<string, unknown>[] = [];

    if (module === "products") {
      const price = "selling_price" in body ? numberValue(body.selling_price) : undefined;
      if (price !== undefined && (Number.isNaN(price) || (price !== null && price < 0))) return NextResponse.json({ error: "Enter a valid non-negative selling price." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_products SET
          product_name = CASE WHEN ${"product_name" in body} THEN ${text(body.product_name, 180)} ELSE product_name END,
          product_description = CASE WHEN ${"product_description" in body} THEN ${text(body.product_description, 4000)} ELSE product_description END,
          category = CASE WHEN ${"category" in body} THEN ${text(body.category, 120)} ELSE category END,
          selling_price = CASE WHEN ${price !== undefined} THEN ${price ?? null} ELSE selling_price END,
          verified_specifications = CASE WHEN ${"verified_specifications" in body} THEN ${JSON.stringify(jsonValue(body.verified_specifications, {}))}::jsonb ELSE verified_specifications END,
          approved_benefits = CASE WHEN ${"approved_benefits" in body} AND jsonb_typeof(${JSON.stringify(body.approved_benefits ?? null)}::jsonb) = 'array' THEN ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(body.approved_benefits ?? [])}::jsonb)) ELSE approved_benefits END,
          updated_at = now()
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else if (module === "campaigns") {
      const productId = "product_id" in body ? (text(body.product_id, 80) || null) : undefined;
      const budget = "budget_zar" in body ? numberValue(body.budget_zar) : undefined;
      const startsAt = "starts_at" in body ? validDateOrNull(body.starts_at) : undefined;
      const endsAt = "ends_at" in body ? validDateOrNull(body.ends_at) : undefined;
      if (budget !== undefined && (Number.isNaN(budget) || (budget !== null && budget < 0)) || startsAt === undefined && "starts_at" in body || endsAt === undefined && "ends_at" in body) return NextResponse.json({ error: "Enter a valid non-negative campaign budget and valid start/end dates." }, { status: 400 });
      if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) return NextResponse.json({ error: "Campaign end date cannot be before its start date." }, { status: 400 });
      if (productId && !(await sql`SELECT id FROM elevate_products WHERE id = ${productId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected product was not found in your account." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_campaigns SET
          campaign_name = CASE WHEN ${"campaign_name" in body} THEN ${text(body.campaign_name, 180)} ELSE campaign_name END,
          objective = CASE WHEN ${"objective" in body} THEN ${text(body.objective, 2000)} ELSE objective END,
          target_audience = CASE WHEN ${"target_audience" in body} THEN ${text(body.target_audience, 1000)} ELSE target_audience END,
          channel = CASE WHEN ${"channel" in body} THEN ${text(body.channel, 40)} ELSE channel END,
          status = CASE WHEN ${"status" in body} AND ${["draft","planned","active","paused","completed"].includes(text(body.status))} THEN ${text(body.status)} ELSE status END,
          budget_zar = CASE WHEN ${budget !== undefined} THEN ${budget ?? null} ELSE budget_zar END,
          starts_at = CASE WHEN ${startsAt !== undefined} THEN ${startsAt}::timestamptz ELSE starts_at END,
          ends_at = CASE WHEN ${endsAt !== undefined} THEN ${endsAt}::timestamptz ELSE ends_at END,
          product_id = CASE WHEN ${productId !== undefined} THEN ${productId}::uuid ELSE product_id END,
          performance_metrics = CASE WHEN ${"performance_metrics" in body} THEN ${JSON.stringify(jsonValue(body.performance_metrics, {}))}::jsonb ELSE performance_metrics END,
          updated_at = now()
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else if (module === "contacts") {
      const consent = text(body.consent_status);
      const updatedName = "full_name" in body ? text(body.full_name, 180) : null;
      const updatedEmail = "email" in body ? (text(body.email, 320) || null) : undefined;
      const updatedPhone = "phone" in body ? (text(body.phone, 40) || null) : undefined;
      if (updatedName !== null && !updatedName) return NextResponse.json({ error: "Contact name cannot be empty." }, { status: 400 });
      if (updatedEmail !== undefined || updatedPhone !== undefined) {
        const existing = await sql`SELECT email, phone FROM elevate_contacts WHERE id = ${id}::uuid AND owner_user_id = ${user.id} LIMIT 1`;
        if (!existing.length) return NextResponse.json({ error: "Contact not found in your account." }, { status: 404 });
        const effectiveEmail = updatedEmail !== undefined ? updatedEmail : existing[0].email;
        const effectivePhone = updatedPhone !== undefined ? updatedPhone : existing[0].phone;
        if (!effectiveEmail && !effectivePhone) return NextResponse.json({ error: "A contact must have an email address or phone number." }, { status: 400 });
      }
      if (consent && !["unknown","consented","withdrawn"].includes(consent)) return NextResponse.json({ error: "Invalid consent status." }, { status: 400 });
      if (consent === "consented" && !text(body.consent_basis, 500)) return NextResponse.json({ error: "Record the consent basis before marking this contact as consented." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_contacts SET
          full_name = CASE WHEN ${updatedName !== null} THEN ${updatedName ?? ""} ELSE full_name END,
          email = CASE WHEN ${updatedEmail !== undefined} THEN ${updatedEmail ?? null} ELSE email END,
          phone = CASE WHEN ${updatedPhone !== undefined} THEN ${updatedPhone ?? null} ELSE phone END,
          consent_status = CASE WHEN ${"consent_status" in body} THEN ${consent} ELSE consent_status END,
          consent_basis = CASE WHEN ${"consent_basis" in body} THEN ${text(body.consent_basis, 500)} ELSE consent_basis END,
          consent_recorded_at = CASE WHEN ${consent === "consented"} THEN now() ELSE consent_recorded_at END,
          opted_out_at = CASE WHEN ${consent === "consented"} THEN NULL WHEN ${consent === "withdrawn"} THEN now() ELSE opted_out_at END,
          tags = CASE WHEN ${"tags" in body} THEN ${Array.isArray(body.tags) ? body.tags.filter((v): v is string => typeof v === "string").slice(0, 30) : []} ELSE tags END,
          contact_source = CASE WHEN ${"contact_source" in body} THEN ${text(body.contact_source, 100)} ELSE contact_source END,
          notes = CASE WHEN ${"notes" in body} THEN ${text(body.notes, 2000)} ELSE notes END,
          updated_at = now()
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else if (module === "calendar") {
      const status = text(body.status);
      if (status && !["draft","pending_approval","approved","cancelled"].includes(status)) return NextResponse.json({ error: "Invalid calendar status." }, { status: 400 });
      const scheduledFor = "scheduled_for" in body ? validDateOrNull(body.scheduled_for) : undefined;
      if ("scheduled_for" in body && scheduledFor === undefined) return NextResponse.json({ error: "Enter a valid scheduled date." }, { status: 400 });
      const draftId = "content_draft_id" in body ? (text(body.content_draft_id, 80) || null) : undefined;
      const campaignId = "campaign_id" in body ? (text(body.campaign_id, 80) || null) : undefined;
      const productId = "product_id" in body ? (text(body.product_id, 80) || null) : undefined;
      if (draftId && !(await sql`SELECT id FROM elevate_content_drafts WHERE id = ${draftId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected draft was not found in your account." }, { status: 400 });
      if (campaignId && !(await sql`SELECT id FROM elevate_campaigns WHERE id = ${campaignId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected campaign was not found in your account." }, { status: 400 });
      if (productId && !(await sql`SELECT id FROM elevate_products WHERE id = ${productId}::uuid AND owner_user_id = ${user.id}`).length) return NextResponse.json({ error: "Selected product was not found in your account." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_content_calendar_entries SET
          title = CASE WHEN ${"title" in body} THEN ${text(body.title, 240)} ELSE title END,
          platform = CASE WHEN ${"platform" in body} THEN ${text(body.platform, 40)} ELSE platform END,
          scheduled_for = CASE WHEN ${scheduledFor !== undefined} THEN ${scheduledFor}::timestamptz ELSE scheduled_for END,
          content_draft_id = CASE WHEN ${draftId !== undefined} THEN ${draftId}::uuid ELSE content_draft_id END,
          campaign_id = CASE WHEN ${campaignId !== undefined} THEN ${campaignId}::uuid ELSE campaign_id END,
          product_id = CASE WHEN ${productId !== undefined} THEN ${productId}::uuid ELSE product_id END,
          status = CASE WHEN ${"status" in body} THEN ${status} ELSE status END,
          notes = CASE WHEN ${"notes" in body} THEN ${text(body.notes, 2000)} ELSE notes END,
          updated_at = now()
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else if (module === "automations") {
      const status = text(body.status);
      if (status && !["paused","cancelled"].includes(status)) return NextResponse.json({ error: "Automation execution is not enabled. Rules can only remain paused or be cancelled." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_automation_rules SET
          rule_name = CASE WHEN ${"rule_name" in body} THEN ${text(body.rule_name, 180)} ELSE rule_name END,
          trigger_config = CASE WHEN ${"trigger_config" in body} THEN ${JSON.stringify(jsonValue(body.trigger_config, {}))}::jsonb ELSE trigger_config END,
          action_config = CASE WHEN ${"action_config" in body} THEN ${JSON.stringify(jsonValue(body.action_config, {}))}::jsonb ELSE action_config END,
          status = CASE WHEN ${"status" in body} THEN ${status} ELSE status END,
          updated_at = now()
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else if (module === "intelligence") {
      const query = text(body.query, 2000);
      if ("query" in body && !query) return NextResponse.json({ error: "Research question cannot be empty." }, { status: 400 });
      rows = await sql`
        UPDATE elevate_marketing_research_reports SET
          query = CASE WHEN ${"query" in body} THEN ${query} ELSE query END,
          report_type = CASE WHEN ${"report_type" in body} THEN ${text(body.report_type, 60)} ELSE report_type END,
          findings = CASE WHEN ${"source_notes" in body} THEN jsonb_set(findings, '{notes}', to_jsonb(${text(body.source_notes, 4000)}::text), true) WHEN ${"findings" in body} THEN ${JSON.stringify(jsonValue(body.findings, {}))}::jsonb ELSE findings END,
          sources = CASE WHEN ${"sources" in body} THEN ${JSON.stringify(Array.isArray(body.sources) ? body.sources : [])}::jsonb ELSE sources END
        WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING *
      `;
    } else {
      return NextResponse.json({ error: "This module does not support editing." }, { status: 405 });
    }
    if (!rows.length) return NextResponse.json({ error: "Record not found in your account." }, { status: 404 });
    if (module === "contacts") {
      const action = "consent_status" in body ? "contact_consent_updated" : "contact_updated";
      await sql`INSERT INTO elevate_audit_log (owner_user_id, actor_user_id, action, resource, resource_id)
        VALUES (${user.id}, ${user.id}, ${action}, 'contact', ${id}::uuid)`;
    }
    return NextResponse.json({ item: rows[0] });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_JSON") return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const user = await requireElevateUser(request);
    const { module } = await context.params;
    if (!modules.has(module)) return NextResponse.json({ error: "Unknown Elevate module." }, { status: 404 });
    const denied = module === "usage"
      ? await requireElevateSubscriptionAccess(user.id)
      : await requireElevateModuleAccess(user.id, module);
    if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
    const sql = elevateDb();
    let rows: Record<string, unknown>[] = [];
    if (module === "products") rows = await sql`DELETE FROM elevate_products WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else if (module === "campaigns") rows = await sql`DELETE FROM elevate_campaigns WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else if (module === "contacts") rows = await sql`DELETE FROM elevate_contacts WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else if (module === "calendar") rows = await sql`DELETE FROM elevate_content_calendar_entries WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else if (module === "automations") rows = await sql`DELETE FROM elevate_automation_rules WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else if (module === "intelligence") rows = await sql`DELETE FROM elevate_marketing_research_reports WHERE id = ${id}::uuid AND owner_user_id = ${user.id} RETURNING id`;
    else return NextResponse.json({ error: "This module does not support deletion." }, { status: 405 });
    if (!rows.length) return NextResponse.json({ error: "Record not found in your account." }, { status: 404 });
    if (module === "contacts") {
      await sql`INSERT INTO elevate_audit_log (owner_user_id, actor_user_id, action, resource, resource_id)
        VALUES (${user.id}, ${user.id}, 'contact_deleted', 'contact', ${id}::uuid)`;
    }
    return NextResponse.json({ deleted: true });
  } catch (error) { return fail(error); }
}
