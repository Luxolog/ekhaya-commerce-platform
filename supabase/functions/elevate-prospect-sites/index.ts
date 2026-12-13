import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
function publicHttps(value:unknown):URL|null{if(typeof value!=="string"||value.length>2048)return null;try{const u=new URL(value),h=u.hostname.toLowerCase();if(u.protocol!=="https:"||u.username||u.password||h==="localhost"||h.endsWith(".local")||h==="::1"||/^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^169\.254\./.test(h))return null;return u;}catch{return null;}}
Deno.serve(async req=>{if(req.method!=="POST")return json({error:"Method not allowed."},405);
const token=(req.headers.get("authorization")??"").match(/^Bearer\s+(.+)$/i)?.[1];if(!token)return json({error:"Owner sign-in is required."},401);
const hubUrl=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const authUrl=Deno.env.get("OWNER_AUTH_SUPABASE_URL"),authKey=Deno.env.get("OWNER_AUTH_SUPABASE_PUBLISHABLE_KEY");
if(!hubUrl||!service||!authUrl||!authKey)return json({error:"Analytics service configuration is incomplete."},503);
let authEndpoint:URL;
try{authEndpoint=new URL(authUrl);if(authEndpoint.protocol!=="https:"||authEndpoint.username||authEndpoint.password)throw new Error("Invalid auth URL");}
catch{return json({error:"Owner authentication service is misconfigured."},503);}
try{const a=await fetch(new URL("/auth/v1/user",authEndpoint),{headers:{apikey:authKey,Authorization:"Bearer "+token},signal:AbortSignal.timeout(8000)});if(!a.ok)return json({error:"Owner session is invalid or expired."},401);
const user=await a.json(),meta=user.app_metadata??{};if(!(meta.role==="owner"||meta.is_owner===true))return json({error:"Owner permission is required."},403);
const b=await req.json(),website=publicHttps(b.website_url);if(!website)return json({error:"Enter a valid public HTTPS website address."},400);
const name=typeof b.display_name==="string"?b.display_name.trim().slice(0,160):website.hostname;if(!name)return json({error:"Website name is required."},400);
const db=createClient(hubUrl,service,{auth:{persistSession:false,autoRefreshToken:false}});
const {data,error}=await db.from("analytics_properties").insert({property_kind:"elevate_prospect",display_name:name,canonical_url:website.toString(),owner_user_id:user.id,tracking_status:"pending_consent",consent_required:true}).select("id,public_key,display_name,canonical_url,tracking_status,created_at").single();
if(error)throw error;return json({property:data,audit_status:"not_run",notice:"No visitor data is collected from a URL alone. A public audit and authorised tracking installation are separate steps."},201);
}catch(e){console.error("Prospect property creation failed",e);return json({error:"Prospect website could not be added."},500);}
});