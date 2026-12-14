import { NextRequest,NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { hashToken } from "@/lib/elevate/auth";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const token=request.cookies.get("elevate_session")?.value||(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(token) try{await elevateDb()`DELETE FROM elevate_auth_sessions WHERE token_hash=${hashToken(token)}`;}catch{}
 const response=NextResponse.json({ok:true});
 response.cookies.set("elevate_session","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/api/elevate",maxAge:0});
 return response;
}
