import { NextRequest,NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { createOpaqueToken,hashPassword,hashToken } from "@/lib/elevate/auth";
import { sendElevateEmail } from "@/lib/elevate/email";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const b=await request.json() as Record<string,unknown>;
  const email=typeof b.email==="string"?b.email.trim().toLowerCase():"";
  const password=typeof b.password==="string"?b.password:"";
  const name=typeof b.full_name==="string"?b.full_name.trim().slice(0,160):"";
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||!name) return NextResponse.json({error:"Enter your name, a valid email and a password of at least 12 characters."},{status:400});
  const sql=elevateDb();
  const existing=await sql`SELECT id FROM elevate_users WHERE email_normalized=${email} LIMIT 1`;
  if(existing.length) return NextResponse.json({message:"If registration is available for this address, a verification email will be sent."});
  const users=await sql`INSERT INTO elevate_users(email,email_normalized,full_name,password_hash) VALUES(${email},${email},${name},${hashPassword(password)}) RETURNING id`;
  const token=createOpaqueToken();
  await sql`INSERT INTO elevate_email_tokens(user_id,token_hash,purpose,expires_at) VALUES(${users[0].id},${hashToken(token)},'verify_email',now()+interval '24 hours')`;
  await sendElevateEmail(email,"verify",token);
  return NextResponse.json({message:"Registration received. Check your inbox to verify your Ekhaya Elevate account."},{status:201});
 }catch(e){
  const missing=e instanceof Error&&e.message==="ELEVATE_EMAIL_NOT_CONFIGURED";
  return NextResponse.json({error:missing?"Elevate email delivery is not configured. Please contact support.":"Unable to complete Elevate registration."},{status:missing?503:500});
 }
}
