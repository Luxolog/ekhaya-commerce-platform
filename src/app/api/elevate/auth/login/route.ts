import { NextRequest,NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { createElevateSession,verifyPassword } from "@/lib/elevate/auth";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const b=await request.json() as Record<string,unknown>;
  const email=typeof b.email==="string"?b.email.trim().toLowerCase():"";
  const password=typeof b.password==="string"?b.password:"";
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||!password||password.length>1024) return NextResponse.json({error:"Enter a valid email and password."},{status:400});
  const rows=await elevateDb()`SELECT id,email,password_hash,status,email_verified_at FROM elevate_users WHERE email_normalized=${email} LIMIT 1`;
  if(!rows.length||!verifyPassword(password,String(rows[0].password_hash))) return NextResponse.json({error:"Email or password is incorrect."},{status:401});
  if(!rows[0].email_verified_at||rows[0].status!=="active") return NextResponse.json({error:"Verify your Ekhaya Elevate email address before signing in."},{status:403});
  const session=await createElevateSession(String(rows[0].id));
  const response=NextResponse.json({token:session.token,expiresAt:session.expiresAt,user:{id:rows[0].id,email:rows[0].email}});
  response.cookies.set("elevate_session",session.token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/api/elevate",maxAge:604800});
  return response;
 }catch{return NextResponse.json({error:"Unable to sign in to Ekhaya Elevate."},{status:503});}
}
