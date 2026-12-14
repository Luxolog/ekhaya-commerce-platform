import { NextRequest,NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { hashToken } from "@/lib/elevate/auth";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const b=await request.json() as {token?:string}; const token=typeof b.token==="string"?b.token:"";
  if(!token) return NextResponse.json({error:"Verification link is invalid or expired."},{status:400});
  const sql=elevateDb();
  const rows=await sql`UPDATE elevate_email_tokens SET consumed_at=now() WHERE token_hash=${hashToken(token)} AND purpose='verify_email' AND consumed_at IS NULL AND expires_at>now() RETURNING user_id`;
  if(!rows.length) return NextResponse.json({error:"Verification link is invalid or expired."},{status:400});
  await sql`UPDATE elevate_users SET status='active',email_verified_at=now(),updated_at=now() WHERE id=${rows[0].user_id}`;
  return NextResponse.json({verified:true});
 }catch{return NextResponse.json({error:"Unable to verify this Elevate account."},{status:503});}
}
