import {NextRequest,NextResponse} from "next/server";
export const runtime="nodejs";export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store, max-age=0"};
const fail=(message:string,status:number)=>NextResponse.json({error:message},{status,headers});
export async function POST(request:NextRequest){const token=(request.headers.get("authorization")??"").match(/^Bearer\s+(.+)$/i)?.[1];if(!token)return fail("Owner sign-in is required.",401);
const url=process.env.HUB_SUPABASE_URL?.replace(/\/+$/,""),key=process.env.HUB_SUPABASE_ANON_KEY;if(!url||!key)return fail("Elevate analytics service is not configured.",503);
try{const b=await request.json(),r=await fetch(new URL("/functions/v1/elevate-prospect-sites",url),{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({website_url:b.website_url,display_name:b.display_name}),cache:"no-store",signal:AbortSignal.timeout(15000)}),data=await r.json().catch(()=>({}));
if(!r.ok)return fail(typeof data.error==="string"?data.error:"Prospect website could not be added.",r.status);return NextResponse.json(data,{status:201,headers});}catch{return fail("Prospect website could not be added.",502);}}
