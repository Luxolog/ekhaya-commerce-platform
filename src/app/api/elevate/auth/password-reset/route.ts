import {NextRequest,NextResponse} from "next/server";
import {elevateDb} from "@/lib/elevate/db";
import {createOpaqueToken,hashPassword,hashToken} from "@/lib/elevate/auth";
import {sendElevateEmail} from "@/lib/elevate/email";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const b=await request.json() as {action?:string;email?:string;token?:string;password?:string};
  const sql=elevateDb();
  if(b.action==="request"){
   const email=typeof b.email==="string"?b.email.trim().toLowerCase():"";
   const users=await sql`SELECT id,email FROM elevate_users WHERE email_normalized=${email} AND status='active' LIMIT 1`;
   if(users.length){const token=createOpaqueToken();await sql`UPDATE elevate_email_tokens SET consumed_at=now() WHERE user_id=${users[0].id} AND purpose='password_reset' AND consumed_at IS NULL`;await sql`INSERT INTO elevate_email_tokens(user_id,token_hash,purpose,expires_at) VALUES(${users[0].id},${hashToken(token)},'password_reset',now()+interval '30 minutes')`;await sendElevateEmail(String(users[0].email),"reset",token);}
   return NextResponse.json({message:"If an active Elevate account exists for this address, a password reset email has been sent."});
  }
  if(b.action==="reset"){
   const token=typeof b.token==="string"?b.token:"",password=typeof b.password==="string"?b.password:"";
   if(!token||password.length<12||password.length>1024)return NextResponse.json({error:"Use a valid reset link and a password of at least 12 characters."},{status:400});
   const passwordHash=hashPassword(password);
   const rows=await sql`WITH consumed AS (
     UPDATE elevate_email_tokens SET consumed_at=now()
     WHERE token_hash=${hashToken(token)} AND purpose='password_reset' AND consumed_at IS NULL AND expires_at>now()
     RETURNING user_id
   ), updated AS (
     UPDATE elevate_users SET password_hash=${passwordHash},updated_at=now()
     WHERE id IN (SELECT user_id FROM consumed) RETURNING id
   ), revoked AS (
     DELETE FROM elevate_auth_sessions WHERE user_id IN (SELECT id FROM updated) RETURNING user_id
   ) SELECT id FROM updated`;
   if(!rows.length)return NextResponse.json({error:"Reset link is invalid or expired."},{status:400});
   return NextResponse.json({reset:true});
  }
  return NextResponse.json({error:"Unsupported password reset action."},{status:400});
 }catch{return NextResponse.json({error:"Unable to process the password reset request."},{status:503});}
}
