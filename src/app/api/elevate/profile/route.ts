import {NextRequest,NextResponse} from "next/server";
import {requireElevateUser} from "@/lib/elevate/auth";
import {elevateDb} from "@/lib/elevate/db";
export const runtime="nodejs"; export const dynamic="force-dynamic";
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
const list=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==="string").slice(0,30).map(x=>x.trim().slice(0,100)):[];
const obj=(v:unknown)=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
function fail(e:unknown){const m=e instanceof Error?e.message:"";return NextResponse.json({error:m==="UNAUTHORIZED"?"Sign in to your Ekhaya Elevate account.":"Unable to process your Elevate business profile."},{status:m==="UNAUTHORIZED"?401:503});}
export async function GET(request:NextRequest){
 try{const user=await requireElevateUser(request);const rows=await elevateDb()`SELECT id,business_name,business_description,industry,website_url,target_customers,target_markets,brand_voice,preferred_languages,business_objectives,approved_product_facts,prohibited_claims,contact_email,contact_phone,whatsapp_number,social_links,brand_positioning,brand_guidelines,marketing_preferences,created_at,updated_at FROM elevate_business_profiles WHERE owner_user_id=${user.id} LIMIT 1`;return NextResponse.json({profile:rows[0]??null,stores:[]},{headers:{"Cache-Control":"private,no-store"}});}catch(e){return fail(e);}
}
export async function PUT(request:NextRequest){
 try{
  const user=await requireElevateUser(request);const b=await request.json() as Record<string,unknown>;
  const name=clean(b.business_name,160);if(!name)return NextResponse.json({error:"Business name is required."},{status:400});
  const email=clean(b.contact_email,320);const phone=clean(b.contact_phone,40);
  const rows=await elevateDb()`INSERT INTO elevate_business_profiles(owner_user_id,business_name,business_description,industry,website_url,target_customers,target_markets,brand_voice,preferred_languages,business_objectives,approved_product_facts,prohibited_claims,contact_email,contact_phone,whatsapp_number,social_links,brand_positioning,brand_guidelines,marketing_preferences,updated_at)
   VALUES(${user.id},${name},${clean(b.business_description,3000)},${clean(b.industry,120)},${clean(b.website_url,500)},${clean(b.target_customers,1000)},${list(b.target_markets)},${clean(b.brand_voice,1000)},${list(b.preferred_languages)},${clean(b.business_objectives,1500)},${clean(b.approved_product_facts,4000)},${clean(b.prohibited_claims,3000)},${email||user.email},${phone},${clean(b.whatsapp_number,40)},${JSON.stringify(obj(b.social_links))}::jsonb,${clean(b.brand_positioning,1500)},${clean(b.brand_guidelines,3000)},${JSON.stringify(obj(b.marketing_preferences))}::jsonb,now())
   ON CONFLICT(owner_user_id) DO UPDATE SET business_name=EXCLUDED.business_name,business_description=EXCLUDED.business_description,industry=EXCLUDED.industry,website_url=EXCLUDED.website_url,target_customers=EXCLUDED.target_customers,target_markets=EXCLUDED.target_markets,brand_voice=EXCLUDED.brand_voice,preferred_languages=EXCLUDED.preferred_languages,business_objectives=EXCLUDED.business_objectives,approved_product_facts=EXCLUDED.approved_product_facts,prohibited_claims=EXCLUDED.prohibited_claims,contact_email=EXCLUDED.contact_email,contact_phone=EXCLUDED.contact_phone,whatsapp_number=EXCLUDED.whatsapp_number,social_links=EXCLUDED.social_links,brand_positioning=EXCLUDED.brand_positioning,brand_guidelines=EXCLUDED.brand_guidelines,marketing_preferences=EXCLUDED.marketing_preferences,updated_at=now()
   RETURNING id,business_name,business_description,industry,website_url,target_customers,target_markets,brand_voice,preferred_languages,business_objectives,approved_product_facts,prohibited_claims,contact_email,contact_phone,whatsapp_number,social_links,brand_positioning,brand_guidelines,marketing_preferences,created_at,updated_at`;
  return NextResponse.json({profile:rows[0]},{headers:{"Cache-Control":"private,no-store"}});
 }catch(e){return fail(e);}
}
