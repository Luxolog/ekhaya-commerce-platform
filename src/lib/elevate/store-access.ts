import { NextRequest } from "next/server";
import { ElevateUser } from "@/lib/elevate/auth";
export async function getElevateStoreIds(request:NextRequest,_user:ElevateUser):Promise<string[]>{
 const authorization=request.headers.get("authorization")||"";
 const token=authorization.startsWith("Bearer ")?authorization.slice(7).trim():"";
 const url=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"";
 if(!token||!url||!key)return [];
 const response=await fetch(url+"/rest/v1/store_memberships?select=store_id",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store"});
 if(!response.ok)throw new Error("STORE_MEMBERSHIP_LOOKUP_FAILED");
 const rows=await response.json() as {store_id?:string}[];
 return [...new Set(rows.map(x=>x.store_id).filter((x):x is string=>typeof x==="string"&&/^[0-9a-f-]{36}$/i.test(x)))];
}
