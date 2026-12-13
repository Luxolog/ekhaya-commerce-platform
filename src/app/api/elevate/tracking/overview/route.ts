import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";
import { getElevateStoreIds } from "@/lib/elevate/store-access";
import { elevateDb } from "@/lib/elevate/db";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 try{
  const user=await requireElevateUser(req);
  const raw=Number(req.nextUrl.searchParams.get("days")||30);
  const days=Number.isFinite(raw)?Math.min(90,Math.max(1,Math.floor(raw))):30;
  const sql=elevateDb();
  const own=await sql`SELECT id,name,domain,status,store_id FROM elevate_tracking_sites WHERE owner_user_id=${user.id} ORDER BY created_at DESC LIMIT 200`;
  const storeIds=await getElevateStoreIds(req,user);
  const shared=await Promise.all(storeIds.map(id=>sql`SELECT id,name,domain,status,store_id FROM elevate_tracking_sites WHERE store_id=${id} ORDER BY created_at DESC LIMIT 200`));
  const sites=[...own,...shared.flat()].filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i);
  const rows=await Promise.all(sites.map(async site=>{
   const stats=await sql`SELECT count(*)::int AS page_views,count(DISTINCT visitor_hash)::int AS unique_visitors,count(DISTINCT session_hash)::int AS sessions FROM elevate_tracking_events WHERE site_id=${site.id} AND occurred_at>=now()-(${days}::text||' days')::interval`;
   return {...site,summary:stats[0]};
  }));
  const total=rows.reduce((a,s)=>({page_views:a.page_views+Number(s.summary?.page_views||0),unique_visitors:a.unique_visitors+Number(s.summary?.unique_visitors||0),sessions:a.sessions+Number(s.summary?.sessions||0)}),{page_views:0,unique_visitors:0,sessions:0});
  return NextResponse.json({period_days:days,summary:total,sites:rows});
 }catch(e){
  const m=e instanceof Error?e.message:"";
  return NextResponse.json({error:m==="UNAUTHORIZED"?"Sign in to view analytics.":m==="STORE_MEMBERSHIP_LOOKUP_FAILED"?"Could not verify store membership.":"Unable to load analytics overview."},{status:m==="UNAUTHORIZED"?401:m==="STORE_MEMBERSHIP_LOOKUP_FAILED"?503:500});
 }
}