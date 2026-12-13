import { createHash } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { getElevateAccessDecision } from "@/lib/elevate/access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest,ctx:{params:Promise<{token:string}>}){const {token}=await ctx.params;if(!/^[a-f0-9]{64}$/i.test(token))return NextResponse.json({error:"Report not found or expired."},{status:404});try{const hash=createHash("sha256").update(token).digest("hex");const sql=elevateDb();const rows=await sql`SELECT owner_user_id,snapshot,expires_at FROM elevate_prospect_share_reports WHERE token_hash=${hash} AND expires_at>now() LIMIT 1`;if(!rows.length)return NextResponse.json({error:"Report not found or expired."},{status:404});const access=await getElevateAccessDecision(String(rows[0].owner_user_id),"prospects");if(!access.allowed)return NextResponse.json({error:"This report is unavailable because its Ekhaya Elevate subscription is inactive."},{status:404});return NextResponse.json({report:rows[0].snapshot,expires_at:rows[0].expires_at},{headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"}});}catch{return NextResponse.json({error:"Report is temporarily unavailable."},{status:503});}}
