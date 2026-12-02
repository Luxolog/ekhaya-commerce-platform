import { createHmac, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://itxxnhcjjiynrmivexcb.supabase.co";
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const IK_URL = "https://api.ikhokha.com/public-api/v1/api/payment";
const PLANS: Record<string, { amount: number; credits: number; name: string }> = {
  starter: { amount: 49, credits: 15, name: "Starter" },
  growth: { amount: 99, credits: 50, name: "Growth" },
  pro: { amount: 149, credits: 100, name: "Pro" },
};
function sign(path: string, body: string, secret: string) {
  const escaped = (path + body).replace(/[\\\"']/g, "\\$&").replace(/\u0000/g, "\\0");
  return createHmac("sha256", secret.trim()).update(escaped, "utf8").digest("hex");
}
async function db(path: string, init: RequestInit = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init, cache: "no-store",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
}
export async function POST(request: NextRequest) {
  if (!SERVICE_KEY || !ANON_KEY || !process.env.IKHOKHA_APP_ID || !process.env.IKHOKHA_APP_SECRET)
    return NextResponse.json({ error: "Billing is not configured yet." }, { status: 503 });
  // Fail closed: this integration currently has no confirmed sandbox endpoint.
  // Live payment creation requires an explicit server-side enablement switch.
  if (process.env.IKHOKHA_ENVIRONMENT !== "live" || process.env.IKHOKHA_ALLOW_LIVE_PAYMENTS !== "true")
    return NextResponse.json({ error: "iKhokha checkout is disabled until an approved test mode or authorised live-payment window is configured." }, { status: 503 });
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: auth }, cache: "no-store" });
  if (!userResponse.ok) return NextResponse.json({ error: "Your sign-in has expired. Please sign in again." }, { status: 401 });
  const user = await userResponse.json() as { id: string; email?: string };
  const input = await request.json().catch(() => null) as { plan?: string } | null;
  const planCode = input?.plan ?? "";
  const plan = PLANS[planCode];
  if (!plan) return NextResponse.json({ error: "Choose a valid paid plan." }, { status: 400 });

  const existing = await db(`subscriptions?user_id=eq.${encodeURIComponent(user.id)}&status=in.(pending,active)&select=id,status&limit=1`);
  if (!existing.ok) return NextResponse.json({ error: "Could not check your current subscription." }, { status: 502 });
  const current = await existing.json() as Array<{id:string;status:string}>;
  if (current.some(row => row.status === "active")) return NextResponse.json({ error: "You already have an active paid plan. Contact support to change it." }, { status: 409 });

  const reference = `EPC-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0,8).toUpperCase()}`;
  const subscriptionId = randomUUID();
  const txId = randomUUID();
  const now = new Date().toISOString();
  const periodEnd = new Date(Date.now() + 30 * 86400000).toISOString();
  const subInsert = await db("subscriptions", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({
    id:subscriptionId,user_id:user.id,payment_provider:"ikhokha",plan_code:planCode,status:"pending",
    current_period_start:now,current_period_end:periodEnd,billing_mode:"manual"
  })});
  if (!subInsert.ok) return NextResponse.json({ error: "Could not start your subscription. Please try again." }, { status: 502 });
  const txInsert = await db("payment_transactions", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({
    id:txId,user_id:user.id,subscription_id:subscriptionId,payment_provider:"ikhokha",
    merchant_reference:reference,payment_kind:"subscription",billing_mode:"manual",
    amount:plan.amount,currency:"ZAR",status:"pending"
  })});
  if (!txInsert.ok) {
    await db(`subscriptions?id=eq.${subscriptionId}`,{method:"PATCH",body:JSON.stringify({status:"past_due"})});
    return NextResponse.json({ error: "Could not create the payment record." }, { status:502 });
  }

  const origin = request.nextUrl.origin;
  const payload = {
    entityID: process.env.IKHOKHA_APP_ID,
    amount: plan.amount * 100,
    currency: "ZAR",
    requesterUrl: `${origin}/price-checker`,
    mode: "live",
    description: `Ekhaya Price Checker ${plan.name} monthly plan`,
    externalTransactionID: reference,
    urls: {
      callbackUrl: `${origin}/api/billing/ikhokha/callback`,
      successPageUrl: `${origin}/price-checker?payment=return`,
      failurePageUrl: `${origin}/price-checker?payment=failed`,
      cancelUrl: `${origin}/price-checker?payment=cancelled`
    }
  };
  const body = JSON.stringify(payload);
  const path = new URL(IK_URL).pathname;
  const response = await fetch(IK_URL,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json","IK-APPID":process.env.IKHOKHA_APP_ID,"IK-SIGN":sign(path,body,process.env.IKHOKHA_APP_SECRET)},body,cache:"no-store"});
  const result = await response.json().catch(()=>({})) as {responseCode?:string;paylinkUrl?:string;paylinkID?:string;message?:string};
  if (!response.ok || result.responseCode !== "00" || !result.paylinkUrl || !result.paylinkID) {
    await db(`payment_transactions?id=eq.${txId}`,{method:"PATCH",body:JSON.stringify({status:"failed",provider_response:result})});
    await db(`subscriptions?id=eq.${subscriptionId}`,{method:"PATCH",body:JSON.stringify({status:"past_due"})});
    return NextResponse.json({ error: "iKhokha could not create the payment link. Please try again later." }, { status:502 });
  }
  await db(`payment_transactions?id=eq.${txId}`,{method:"PATCH",body:JSON.stringify({provider_payment_id:result.paylinkID,provider_response:{paylinkID:result.paylinkID}})});
  return NextResponse.json({ url: result.paylinkUrl });
}
