"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Customer = {
  owner_user_id: string; full_name: string | null; email: string | null;
  email_verified_at: string | null; registered_at: string; last_login_at: string | null;
  business_name: string | null; website_url: string | null; subscription_id: string | null;
  package_type: string | null; subscription_status: string | null; monthly_amount_zar: string | number | null;
  current_period_end: string | null; cancel_at_period_end: boolean; legacy_plan_code: string | null;
  modules: string[]; owner_suspended: boolean; suspension_reason: string | null;
};
type Payload = { customers: Customer[]; summary: Record<string, string | number>; generatedAt: string };
const money = (v: unknown) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(v) || 0);
const date = (v: string | null) => v ? new Date(v).toLocaleDateString("en-ZA") : "—";
const card: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 12, padding: 18 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };

export default function OwnerElevatePage() {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [token, setToken] = useState("");
  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") ?? "null");
      if (session?.access_token) setToken(session.access_token);
      else setError("Sign in with the Ekhaya owner account first.");
    } catch { setError("Sign in with the Ekhaya owner account first."); }
  }, []);
  const load = async (accessToken: string) => {
    const response = await fetch("/api/owner/elevate", { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Could not load Elevate records.");
    setPayload(body);
  };
  useEffect(() => { if (token) void load(token).catch(e => setError(e instanceof Error ? e.message : "Could not load records.")); }, [token]);
  const filtered = useMemo(() => (payload?.customers ?? []).filter(c => [c.full_name,c.email,c.business_name,c.owner_user_id].some(v => (v ?? "").toLowerCase().includes(query.toLowerCase()))), [payload, query]);
  const act = async (customer: Customer, action: "suspend" | "restore") => {
    if (!token || reason.trim().length < 5) { setError("Enter a reason of at least five characters."); return; }
    if (!window.confirm((action === "suspend" ? "Suspend Elevate access for " : "Restore Elevate access for ") + (customer.business_name || customer.email || customer.owner_user_id) + "? This does not change Hub, POS or Price Checker access.")) return;
    setBusy(customer.owner_user_id); setError("");
    try {
      const response = await fetch("/api/owner/elevate", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ ownerUserId: customer.owner_user_id, action, reason }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Action failed.");
      setReason("");
      await load(token);
    } catch (e) { setError(e instanceof Error ? e.message : "Action failed."); }
    finally { setBusy(""); }
  };
  return <main style={{ minHeight: "100vh", background: "#F3F6FA", color: "#10243A", padding: "26px clamp(16px,4vw,56px) 60px", fontFamily: "Arial,sans-serif" }}>
    <header style={{ maxWidth: 1440, margin: "0 auto 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
      <div><Link href="/owner/" style={{ color: "#078FC4", fontWeight: 700, textDecoration: "none" }}>← Owner Dashboard</Link><h1 style={{ margin: "12px 0 4px", fontSize: 28 }}>Ekhaya Elevate management</h1><p style={muted}>Separate Elevate customer access and subscription oversight. Hub, POS and Price Checker entitlements are not changed here.</p></div>
      <button onClick={() => token && void load(token).catch(e => setError(e.message))} style={{ border: 0, borderRadius: 8, padding: "10px 14px", background: "#10243A", color: "#fff", fontWeight: 700 }}>Refresh</button>
    </header>
    {error && <div role="alert" style={{ ...card, borderColor: "#E6BABA", color: "#963737", margin: "0 auto 14px", maxWidth: 1440 }}>{error}</div>}
    {payload && <section style={{ maxWidth: 1440, margin: "0 auto", display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
        {[["Registered customers",payload.summary.registered_customers],["Email verified",payload.summary.verified_customers],["Unverified",payload.summary.unverified_customers],["Active subscriptions",payload.summary.active_subscriptions],["Needs attention",payload.summary.attention_subscriptions],["Active monthly revenue",money(payload.summary.active_monthly_revenue)]].map(([label,value])=><article key={String(label)} style={card}><div style={muted}>{label}</div><div style={{fontSize:24,fontWeight:800,marginTop:8}}>{value ?? "—"}</div></article>)}
      </div>
      <div style={{ ...card, display: "grid", gap: 10 }}><label style={{fontWeight:700,fontSize:13}}>Owner action reason (required for every access change)</label><input value={reason} onChange={e=>setReason(e.target.value)} maxLength={500} placeholder="Record the reason for suspension or restoration" style={{padding:11,border:"1px solid #DDE6EF",borderRadius:8}}/><label style={{fontWeight:700,fontSize:13}}>Search customers</label><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, business or user ID" style={{padding:11,border:"1px solid #DDE6EF",borderRadius:8}}/></div>
      <div style={{ ...card, overflowX: "auto" }}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13,minWidth:1000}}><thead><tr>{["Customer / Business","Email status","Registered","Modules","Subscription","Monthly","Period end","Owner access","Action"].map(x=><th key={x} style={{textAlign:"left",padding:11,background:"#10243A",color:"#fff",whiteSpace:"nowrap"}}>{x}</th>)}</tr></thead><tbody>{filtered.map(c=><tr key={c.owner_user_id}><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}><b>{c.business_name || c.full_name || "Elevate customer"}</b><div style={muted}>{c.email || c.owner_user_id}</div>{c.website_url && <div style={muted}>{c.website_url}</div>}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{c.email_verified_at ? "Verified" : "Unverified"}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{date(c.registered_at)}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{c.modules?.length ? c.modules.join(", ") : c.legacy_plan_code || "Free / legacy"}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{c.subscription_status || "No modular subscription"}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{c.monthly_amount_zar == null ? "—" : money(c.monthly_amount_zar)}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{date(c.current_period_end)}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}>{c.owner_suspended ? "Suspended" : "Allowed"}</td><td style={{padding:11,borderBottom:"1px solid #EDF1F5"}}><button disabled={busy===c.owner_user_id || reason.trim().length<5} onClick={()=>void act(c,c.owner_suspended?"restore":"suspend")} style={{padding:"8px 10px",borderRadius:7,border:"1px solid #DDE6EF",background:c.owner_suspended?"#EAF7F0":"#FFF5F5",color:c.owner_suspended?"#176B48":"#9A3333",fontWeight:700}}>{busy===c.owner_user_id?"Saving…":c.owner_suspended?"Restore Elevate":"Suspend Elevate"}</button></td></tr>)}</tbody></table>{!filtered.length && <p style={muted}>No matching customer records.</p>}</div>
      <p style={muted}>Generated {new Date(payload.generatedAt).toLocaleString("en-ZA")}. This view reports records available in the Elevate database; it does not infer Hub merchant or Price Checker seller totals.</p>
    </section>}
  </main>;
}
