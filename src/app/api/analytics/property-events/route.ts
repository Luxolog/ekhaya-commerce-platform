import { NextRequest, NextResponse } from "next/server";
export const runtime="nodejs"; export const dynamic="force-dynamic";
const noStore={"Cache-Control":"no-store, max-age=0"};
const fail=(message:string,status:number)=>NextResponse.json({error:message},{status,headers:noStore});
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().replace(/[<>\u0000-\u001F]/g,"").slice(0,n)||null:null;
export async function POST(request:NextRequest){
 const suppliedOrigin=request.headers.get("origin"); if(!suppliedOrigin)return fail("Analytics origin is required.",403); let origin:string; try{const parsed=new URL(suppliedOrigin);if(parsed.protocol!=="https:"&&!(parsed.protocol==="http:"&&parsed.hostname==="localhost"))return fail("Secure origin required.",403);origin=parsed.origin;}catch{return fail("Invalid origin.",403);}
 if(Number(request.headers.get("content-length")||0)>4096)return fail("Payload too large.",413);
 const url=process.env.HUB_SUPABASE_URL?.replace(/\/+$/,""),key=process.env.HUB_SUPABASE_ANON_KEY;
 if(!url||!key)return fail("Analytics storage is not configured.",503);
 try{const b=await request.json() as Record<string,unknown>;
 if(!uuid(b.property_key)||!uuid(b.event_id)||!uuid(b.visitor_id)||!uuid(b.session_id))return fail("Invalid identifiers.",400);
 if(b.event_type!=="page_view"&&b.event_type!=="service_click")return fail("Invalid event type.",400);
 const path=clean(b.page_path,240);if(!path?.startsWith("/")||path.startsWith("//"))return fail("Invalid page path.",400);
 const r=await fetch(new URL("/rest/v1/rpc/record_property_analytics_event",url),{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_event:{...b,origin,page_path:path,page_title:clean(b.page_title,200),source:clean(b.source,100),medium:clean(b.medium,100),campaign:clean(b.campaign,120),referrer_host:clean(b.referrer_host,160)}}),cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!r.ok){console.error("Property analytics RPC failed",r.status,(await r.text()).slice(0,240));return fail("Analytics event could not be saved.",502);}
 return NextResponse.json({ok:true},{headers:noStore});
 }catch{return fail("Invalid analytics request.",400);}
}