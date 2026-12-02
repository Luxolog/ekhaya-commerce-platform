import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://itxxnhcjjiynrmivexcb.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const IK_BASE = "https://api.ikhokha.com/public-api/v1/api";
function sign(path: string, body: string, secret: string) {
  const escaped = (path + body).replace(/[\\\"']/g, "\\$&").replace(/\u0000/g, "\\0");
  return createHmac("sha256", secret.trim()).update(escaped, "utf8").digest("hex");
}
function equal(a:string,b:string) {
  const left=Buffer.from(a.toLowerCase(),"utf8"), right=Buffer.from(b.toLowerCase(),"utf8");
  return left.length===right.length && timingSafeEqual(left,right);
}
async function db(path:string,init:RequestInit={}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`,{...init,cache:"no-store",headers:{apikey:SERVICE_KEY,Authorization:`Bearer ${SERVICE_KEY}`,"Content-Type":"application/json",...(init.headers??{})}});
}
export async function POST(request:NextRequest) {
  if(!SERVICE_KEY||!process.env.IKHOKHA_APP_ID||!process.env.IKHOKHA_APP_SECRET) return NextResponse.json({error:"Not configured"},{status:503});
  const raw=await request.text();
  let body: {paylinkID?:string;status?:string;externalTransactionID?:string;responseCode?:string};
  try{body=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid payload"},{status:400});}
  const appId=request.headers.get("ik-appid")??"";
  const supplied=request.headers.get("ik-sign")??"";
  const signedBody = { ...body } as Record<string, unknown>;
  delete signedBody.text;
  const expected=sign(request.nextUrl.pathname,JSON.stringify(signedBody),process.env.IKHOKHA_APP_SECRET);
  if(appId!==process.env.IKHOKHA_APP_ID||!supplied||!equal(supplied,expected)) return NextResponse.json({error:"Invalid signature"},{status:403});
  if(!body.paylinkID||!body.externalTransactionID||!["SUCCESS","FAILURE"].includes(body.status??"")) return NextResponse.json({error:"Missing callback fields"},{status:400});

  const txRes=await db(`payment_transactions?merchant_reference=eq.${encodeURIComponent(body.externalTransactionID)}&payment_provider=eq.ikhokha&select=id,user_id,subscription_id,amount,currency,status,provider_payment_id&limit=1`);
  if(!txRes.ok)return NextResponse.json({error:"Could not find transaction"},{status:500});
  const rows=await txRes.json() as Array<{id:string;user_id:string;subscription_id:string;amount:number;currency:string;status:string;provider_payment_id:string|null}>;
  const tx=rows[0];
  if(!tx||tx.provider_payment_id!==body.paylinkID)return NextResponse.json({error:"Unknown payment reference"},{status:404});
  const statusUrl=new URL(`${IK_BASE}/getStatus/external`);
  statusUrl.searchParams.set("externalReference", body.externalTransactionID);
  const statusPath=statusUrl.pathname+statusUrl.search;
  const statusResponse=await fetch(statusUrl,{headers:{"Accept":"application/json","IK-APPID":process.env.IKHOKHA_APP_ID,"IK-SIGN":sign(statusPath,"",process.env.IKHOKHA_APP_SECRET)},cache:"no-store"});
  const verified=await statusResponse.json().catch(()=>({})) as {paylinkID?:string;status?:string;amount?:number};
  if(!statusResponse.ok||verified.paylinkID!==body.paylinkID||verified.status!=="PAID"||Number(verified.amount)!==Number(tx.amount)*100)
    return NextResponse.json({error:"Payment could not be independently verified"},{status:409});

  const confirmed=await db("rpc/confirm_ikhokha_price_checker_payment",{method:"POST",body:JSON.stringify({
    p_payment_transaction_id:tx.id,
    p_paylink_id:body.paylinkID,
    p_verified_amount_cents:Number(verified.amount)
  })});
  if(!confirmed.ok) return NextResponse.json({error:"Verified payment could not be activated; callback can safely retry"},{status:500});
  const result=await confirmed.json().catch(()=>false);
  if(result!==true) return NextResponse.json({error:"Payment confirmation did not match the transaction"},{status:409});
  return NextResponse.json({received:true});
}
