import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { requireElevateModuleAccess } from "@/lib/elevate/access";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const stages = new Set(["new_lead","researching","audit_completed","report_sent","contacted","meeting_scheduled","proposal_sent","negotiation","converted","not_interested","lost"]);
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) : "";
const nullable = (value: unknown, max: number) => clean(value,max) || null;

function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "INVALID_JSON") return NextResponse.json({error:"Request body must be valid JSON."},{status:400});
  if (message === "UNAUTHORIZED") return NextResponse.json({error:"Sign in to access Ekhaya Elevate."},{status:401});
  if (message === "AUTH_NOT_CONFIGURED" || message.includes("database is not configured")) return NextResponse.json({error:"Ekhaya Elevate is not configured yet."},{status:503});
  return NextResponse.json({error:"Unable to process this prospect request."},{status:500});
}
async function bodyOf(request: NextRequest) {
  try { return await request.json() as Record<string,unknown>; }
  catch { throw new Error("INVALID_JSON"); }
}
function validDomain(input: string) {
  if (!input) return null;
  try {
    const url = new URL(input.includes("://") ? input : "https://"+input);
    if (!["http:","https:"].includes(url.protocol) || url.username || url.password) return null;
    return url.hostname.toLowerCase().replace(/^www\./,"");
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "campaigns_customers"); if (denied) return denied;
    const sql = elevateDb();
    const stage = request.nextUrl.searchParams.get("stage");
    if (stage && !stages.has(stage)) return NextResponse.json({error:"Invalid pipeline stage."},{status:400});
    const items = stage
      ? await sql`SELECT * FROM elevate_prospects WHERE owner_user_id = ${user.id} AND stage = ${stage} ORDER BY updated_at DESC LIMIT 500`
      : await sql`SELECT * FROM elevate_prospects WHERE owner_user_id = ${user.id} ORDER BY updated_at DESC LIMIT 500`;
    return NextResponse.json({items});
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "campaigns_customers"); if (denied) return denied;
    const body = await bodyOf(request);
    const name = clean(body.name,180);
    if (!name) return NextResponse.json({error:"Prospect name is required."},{status:400});
    const website = nullable(body.website_url,1000);
    const domain = website ? validDomain(website) : null;
    if (website && !domain) return NextResponse.json({error:"Enter a valid public website URL."},{status:400});
    const stage = clean(body.stage,32) || "new_lead";
    if (!stages.has(stage)) return NextResponse.json({error:"Invalid pipeline stage."},{status:400});
    const estimated = body.estimated_value === "" || body.estimated_value == null ? null : Number(body.estimated_value);
    if (estimated !== null && (!Number.isFinite(estimated) || estimated < 0 || estimated > 9999999999.99)) return NextResponse.json({error:"Estimated value must be a valid non-negative amount."},{status:400});
    const followUp = nullable(body.next_follow_up_at,40);
    const followUpDate = followUp ? new Date(followUp) : null;
    if (followUp && (!followUpDate || Number.isNaN(followUpDate.getTime()))) return NextResponse.json({error:"Enter a valid follow-up date."},{status:400});
    const sql = elevateDb();
    const rows = await sql`
      INSERT INTO elevate_prospects (owner_user_id,name,website_url,normalized_domain,email,phone,whatsapp,contact_person,industry,location,stage,lead_source,estimated_value,notes,next_follow_up_at)
      VALUES (${user.id},${name},${website},${domain},${nullable(body.email,254)},${nullable(body.phone,40)},${nullable(body.whatsapp,40)},${nullable(body.contact_person,160)},${nullable(body.industry,120)},${nullable(body.location,180)},${stage},${nullable(body.lead_source,80)},${estimated},${nullable(body.notes,10000)},${followUpDate?.toISOString() ?? null})
      RETURNING *
    `;
    return NextResponse.json({item:rows[0]},{status:201});
  } catch (error) { return failure(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "campaigns_customers"); if (denied) return denied;
    const body = await bodyOf(request);
    const id = clean(body.id,64);
    const name = clean(body.name,180);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !name) return NextResponse.json({error:"A valid prospect ID and name are required."},{status:400});
    const website = nullable(body.website_url,1000);
    const domain = website ? validDomain(website) : null;
    if (website && !domain) return NextResponse.json({error:"Enter a valid public website URL."},{status:400});
    const stage = clean(body.stage,32) || "new_lead";
    if (!stages.has(stage)) return NextResponse.json({error:"Invalid pipeline stage."},{status:400});
    const estimated = body.estimated_value === "" || body.estimated_value == null ? null : Number(body.estimated_value);
    if (estimated !== null && (!Number.isFinite(estimated) || estimated < 0 || estimated > 9999999999.99)) return NextResponse.json({error:"Estimated value must be a valid non-negative amount."},{status:400});
    const followUp = nullable(body.next_follow_up_at,40);
    const followUpDate = followUp ? new Date(followUp) : null;
    if (followUp && (!followUpDate || Number.isNaN(followUpDate.getTime()))) return NextResponse.json({error:"Enter a valid follow-up date."},{status:400});
    const sql = elevateDb();
    const rows = await sql`
      UPDATE elevate_prospects SET name=${name},website_url=${website},normalized_domain=${domain},email=${nullable(body.email,254)},phone=${nullable(body.phone,40)},whatsapp=${nullable(body.whatsapp,40)},contact_person=${nullable(body.contact_person,160)},industry=${nullable(body.industry,120)},location=${nullable(body.location,180)},stage=${stage},lead_source=${nullable(body.lead_source,80)},estimated_value=${estimated},notes=${nullable(body.notes,10000)},next_follow_up_at=${followUpDate?.toISOString() ?? null},updated_at=now()
      WHERE id=${id} AND owner_user_id=${user.id} RETURNING *
    `;
    if (!rows.length) return NextResponse.json({error:"Prospect not found."},{status:404});
    return NextResponse.json({item:rows[0]});
  } catch (error) { return failure(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireElevateUser(request); const denied = await requireElevateModuleAccess(user.id, "campaigns_customers"); if (denied) return denied;
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({error:"A valid prospect ID is required."},{status:400});
    const sql = elevateDb();
    const rows = await sql`DELETE FROM elevate_prospects WHERE id=${id} AND owner_user_id=${user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({error:"Prospect not found."},{status:404});
    return NextResponse.json({ok:true});
  } catch (error) { return failure(error); }
}
