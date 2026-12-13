"use client";
import { useCallback, useEffect, useState } from "react";
type Hub = { merchantTotal?: number; merchants?: unknown[]; orders?: { confirmedRevenueZar?: number }; subscriptionPayments?: { confirmedRevenueZar?: number } };
type Pos = { businessTotal?: number; summary?: { businessCount?: number; allTimeSales?: number; subscriptionRevenueZar?: number; activeSubscriptionMrr?: number } };
type Elevate = { customers?: { total?: number }; subscriptions?: { active_monthly_revenue_zar?: number }; billing?: { verified_revenue_zar?: number } };
type Traffic = { visitors?: number; page_views?: number; sessions?: number; service_clicks?: number; services?: Record<string,number>; top_pages?: Array<{path:string;title:string|null;views:number}>; generated_at?: string; sampled_events?: number; capped?: boolean };
type Props = { partners:number; priceCheckerSellers:number; priceCheckerRevenue:number };
type Source<T> = { data:T|null; error:string };
const panel:React.CSSProperties={background:"#fff",border:"1px solid #DDE6EF",borderRadius:13,padding:17};
const muted:React.CSSProperties={color:"#64778A",fontSize:12};
const number=(v:unknown)=>new Intl.NumberFormat("en-ZA").format(Number(v)||0);
const money=(v:number|null)=>v===null?"—":new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(v);
async function getJson<T>(path:string,token:string):Promise<T>{const r=await fetch(path,{headers:{Authorization:"Bearer "+token},cache:"no-store"});const b=await r.json().catch(()=>({}));if(!r.ok)throw new Error(b.error||"Reporting source unavailable.");return b as T;}
export default function OwnerOverviewPanel({partners,priceCheckerSellers,priceCheckerRevenue}:Props){
 const [range,setRange]=useState("30d");
 const [hub,setHub]=useState<Source<Hub>>({data:null,error:""});
 const [pos,setPos]=useState<Source<Pos>>({data:null,error:""});
 const [elevate,setElevate]=useState<Source<Elevate>>({data:null,error:""});
 const [traffic,setTraffic]=useState<Source<Traffic>>({data:null,error:""});
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const load=useCallback(async()=>{
  setRefreshing(true);
  let session:{access_token?:string}|null=null;
  try{session=JSON.parse(sessionStorage.getItem("ekhaya_owner_session")??"null") as {access_token?:string}|null;}catch{}
  const token=session?.access_token;
  if(!token){const error="Owner sign-in is required.";setHub({data:null,error});setPos({data:null,error});setElevate({data:null,error});setTraffic({data:null,error});setLoading(false);setRefreshing(false);return;}
  const [hubResult,posResult,elevateResult,trafficResult]=await Promise.allSettled([
   getJson<Hub>("/api/owner/hub",token),
   getJson<Pos>("/api/owner/pos",token),
   getJson<Elevate>("/api/owner/elevate",token),
   getJson<Traffic>("/api/owner/analytics?range="+encodeURIComponent(range)+"&scope=all",token)
  ]);
  setHub(hubResult.status==="fulfilled"?{data:hubResult.value,error:""}:{data:null,error:hubResult.reason instanceof Error?hubResult.reason.message:"Hub report unavailable."});
  setPos(posResult.status==="fulfilled"?{data:posResult.value,error:""}:{data:null,error:posResult.reason instanceof Error?posResult.reason.message:"POS report unavailable."});
  setElevate(elevateResult.status==="fulfilled"?{data:elevateResult.value,error:""}:{data:null,error:elevateResult.reason instanceof Error?elevateResult.reason.message:"Elevate report unavailable."});
  setTraffic(trafficResult.status==="fulfilled"?{data:trafficResult.value,error:""}:{data:null,error:trafficResult.reason instanceof Error?trafficResult.reason.message:"Website analytics unavailable."});
  setLoading(false);setRefreshing(false);
 },[range]);
 useEffect(()=>{void load();},[load]);
 const hubRevenue=hub.data&&hub.data.subscriptionPayments?.confirmedRevenueZar!==undefined?Number(hub.data.subscriptionPayments.confirmedRevenueZar):null;
 const posRevenue=pos.data&&pos.data.summary?.subscriptionRevenueZar!==undefined?Number(pos.data.summary.subscriptionRevenueZar):null;
 const elevateRevenue=elevate.data&&elevate.data.billing?.verified_revenue_zar!==undefined?Number(elevate.data.billing.verified_revenue_zar):null;
 const hubMerchantSales=hub.data&&hub.data.orders?.confirmedRevenueZar!==undefined?Number(hub.data.orders.confirmedRevenueZar):null;
 const posMerchantSales=pos.data&&pos.data.summary?.allTimeSales!==undefined?Number(pos.data.summary.allTimeSales):null;
 const revenueRows=[{label:"Price Checker",amount:Number.isFinite(priceCheckerRevenue)?priceCheckerRevenue:null,detail:"Successful ZAR platform payments"},{label:"Hub",amount:hubRevenue,detail:"Successful Hub subscription payments"},{label:"POS",amount:posRevenue,detail:"Successful POS subscription payments"},{label:"Elevate",amount:elevateRevenue,detail:"Verified ZAR billing events"}];
 const allRevenueAvailable=revenueRows.every(r=>r.amount!==null);
 const totalRevenue=allRevenueAvailable?revenueRows.reduce((sum,r)=>sum+(r.amount??0),0):null;
 const customers=[
  {label:"Partners",value:partners,detail:"Partner programmes"},
  {label:"Price Checker sellers",value:priceCheckerSellers,detail:"Registered seller accounts"},
  {label:"Hub merchants",value:hub.data?.merchantTotal??hub.data?.merchants?.length,detail:"Live Hub merchant records"},
  {label:"Elevate customers",value:elevate.data?.customers?.total,detail:"Registered Elevate businesses"},
  {label:"POS customers",value:pos.data?.businessTotal??pos.data?.summary?.businessCount,detail:"Registered POS businesses"}
 ];
 const pageRows=(traffic.data?.top_pages??[]).slice(0,7);
 return <div style={{display:"grid",gap:15}}>
  <section style={{...panel,background:"linear-gradient(120deg,#10243A 0%,#174A68 100%)",color:"#fff",border:0,padding:21}}>
   <div style={{color:"#7DD3FC",fontSize:10,fontWeight:900,letterSpacing:1.7}}>EKHAYA TECHNOLOGIES · LIVE BUSINESS INTELLIGENCE</div>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:12,flexWrap:"wrap",marginTop:8}}>
    <div><h2 style={{margin:"0 0 5px",fontSize:23}}>Business overview</h2><p style={{margin:0,color:"#D5E2ED",fontSize:12}}>Customers, confirmed revenue and consent-based website traffic across Ekhaya services.</p></div>
    <button type="button" onClick={()=>void load()} disabled={refreshing} style={{border:"1px solid #9CB3C5",borderRadius:8,background:"#fff",color:"#10243A",padding:"9px 12px",fontWeight:800}}>{refreshing?"Refreshing…":"Refresh live data"}</button>
   </div>
  </section>
  <section style={{display:"grid",gap:9}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"center"}}><h3 style={{margin:0,fontSize:16}}>Customers & partners</h3><span style={muted}>Counts from each live service database</span></div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:10}}>
    {customers.map(item=><article key={item.label} style={panel}><div style={muted}>{item.label}</div><div style={{fontSize:27,fontWeight:850,margin:"7px 0 3px"}}>{loading&&item.value===undefined?"…":item.value===undefined?"—":number(item.value)}</div><div style={muted}>{item.detail}</div></article>)}
   </div>
   {(hub.error||pos.error||elevate.error)&&<p style={{...muted,margin:0}}>Some service counts are unavailable. A dash means the source did not return data; it is not treated as zero.</p>}
  </section>
  <section style={{display:"grid",gap:9}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"center"}}><h3 style={{margin:0,fontSize:16}}>Ekhaya platform revenue</h3><span style={muted}>Successful / verified ZAR payments · all time</span></div>
   <div style={{...panel,display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
    <div><div style={muted}>Combined platform revenue</div><div style={{fontSize:30,fontWeight:900,marginTop:4}}>{money(totalRevenue)}</div><div style={muted}>{allRevenueAvailable?"All four service payment reports included":"Total withheld until all four service payment reports are available"}</div></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:9,flex:"1 1 560px"}}>
     {revenueRows.map(row=><div key={row.label} style={{background:"#F5F8FB",border:"1px solid #E6EDF3",borderRadius:9,padding:12}}><div style={muted}>{row.label}</div><div style={{fontSize:19,fontWeight:850,margin:"6px 0 3px"}}>{money(row.amount)}</div><div style={muted}>{row.detail}</div></div>)}
    </div>
   </div>
   {(elevate.data?.subscriptions?.active_monthly_revenue_zar!==undefined||pos.data?.summary?.activeSubscriptionMrr!==undefined)&&<p style={{...muted,margin:0}}>Monthly recurring value (not cash collected): {pos.data?.summary?.activeSubscriptionMrr!==undefined?"POS "+money(Number(pos.data.summary.activeSubscriptionMrr)):""}{pos.data?.summary?.activeSubscriptionMrr!==undefined&&elevate.data?.subscriptions?.active_monthly_revenue_zar!==undefined?" · ":""}{elevate.data?.subscriptions?.active_monthly_revenue_zar!==undefined?"Elevate "+money(Number(elevate.data.subscriptions.active_monthly_revenue_zar)):""}.</p>}
  </section>
  <section style={{display:"grid",gap:9}}>
   <div><h3 style={{margin:0,fontSize:16}}>Merchant sales volume</h3><p style={{...muted,margin:"4px 0 0"}}>Sales recorded by Hub and POS merchants. These amounts belong to merchants and are not added to Ekhaya platform revenue.</p></div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:9}}>
    {[["Hub paid store orders",hubMerchantSales],["POS paid sales",posMerchantSales]].map(([label,value])=><article key={String(label)} style={panel}><div style={muted}>{label}</div><div style={{fontSize:23,fontWeight:850,marginTop:7}}>{money(value===undefined?null:value as number|null)}</div></article>)}
   </div>
  </section>
  <section style={{display:"grid",gap:9}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"center"}}>
    <div><h3 style={{margin:0,fontSize:16}}>Website traffic</h3><p style={{...muted,margin:"4px 0 0"}}>Combined across all registered analytics properties and legacy main-site events. Visitors are counted only after analytics consent.</p></div>
    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{[["today","Today"],["7d","7 days"],["30d","30 days"],["mtd","Month to date"]].map(([key,label])=><button key={key} type="button" onClick={()=>setRange(key)} aria-pressed={range===key} style={{border:range===key?"1px solid #078FC4":"1px solid #DDE6EF",background:range===key?"#EAF7FC":"#fff",borderRadius:7,padding:"7px 9px",color:"#10243A",fontSize:11,fontWeight:800}}>{label}</button>)}</div>
   </div>
   {traffic.error&&<div role="alert" style={{...panel,borderColor:"#E5B9B9",color:"#8A2E2E"}}>{traffic.error}</div>}
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:9}}>
    {[["Unique visitors",traffic.data?.visitors],["Page views",traffic.data?.page_views],["Sessions",traffic.data?.sessions],["Service clicks",traffic.data?.service_clicks]].map(([label,value])=><article key={String(label)} style={panel}><div style={muted}>{label}</div><div style={{fontSize:26,fontWeight:850,marginTop:7}}>{traffic.data?number(value):"—"}</div></article>)}
   </div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:10}}>
    <div style={panel}><h4 style={{margin:"0 0 8px",fontSize:14}}>Most visited pages</h4>{pageRows.length?pageRows.map(row=><div key={row.path} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"8px 0",borderTop:"1px solid #EDF1F5",fontSize:12}}><span style={{minWidth:0,overflowWrap:"anywhere"}}>{row.title||row.path}<span style={{display:"block",color:"#64778A",fontSize:10}}>{row.path}</span></span><b>{number(row.views)}</b></div>):<p style={muted}>{traffic.data?"No visits recorded for this period.":"Waiting for website analytics."}</p>}</div>
    <div style={panel}><h4 style={{margin:"0 0 8px",fontSize:14}}>Service interest</h4>{Object.entries(traffic.data?.services??{}).map(([key,value])=><div key={key} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"8px 0",borderTop:"1px solid #EDF1F5",fontSize:12}}><span style={{textTransform:"capitalize"}}>{key.replaceAll("_"," ")}</span><b>{number(value)} clicks</b></div>)}{!traffic.data&&<p style={muted}>Waiting for website analytics.</p>}</div>
   </div>
   {traffic.data?.capped&&<p style={{...muted,margin:0}}>The analytics sample reached its 10,000-event cap. Narrow the date range for a complete sample.</p>}
   {traffic.data&&<p style={{...muted,margin:0}}>Report refreshed {traffic.data.generated_at?new Date(traffic.data.generated_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"—"} · {number(traffic.data.sampled_events)} events sampled.</p>}
  </section>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[["Hub",hub.error],["POS",pos.error],["Elevate",elevate.error],["Website analytics",traffic.error]].map(([label,error])=><span key={label} style={{borderRadius:18,background:error?"#FFF4E5":"#E7F7EF",color:error?"#9A5B08":"#16835D",padding:"5px 10px",fontSize:10,fontWeight:800}}>{label}: {error?"Unavailable":"Live"}</span>)}</div>
 </div>;
}
