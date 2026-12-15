"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import HubOwnerDashboard from "./hub-dashboard";
import OwnerAnalyticsPanel from "@/components/OwnerAnalyticsPanel";
import OwnerPosAnalyticsPanel from "@/components/OwnerPosAnalyticsPanel";
import OwnerElevatePanel from "@/components/OwnerElevatePanel";
import OwnerOverviewPanel from "@/components/OwnerOverviewPanel";

const SUPABASE_URL = "https://itxxnhcjjiynrmivexcb.supabase.co";
const API = SUPABASE_URL + "/functions/v1/marketplace-search";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const OWNER_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

function getOwnerSession(): { access_token?: string; expires_at?: number } | null {
  // Owner credentials are deliberately isolated to this browser tab, never shared with seller sessions.
  const raw = sessionStorage.getItem("ekhaya_owner_session");
  if (!raw) return null;
  try { return JSON.parse(raw) as { access_token?: string }; }
  catch { return null; }
}

type Partner = { id: string; partner_name: string; partner_slug: string; referral_code: string; partner_user_id: string | null; status: string; login_blocked_at: string | null; program_live_at: string | null; created_at: string };
type Referral = { id: string; partner_id: string; partner_name: string; referred_user_id: string; referral_code: string; registered_at: string; first_paid_at: string | null; seller_display_name: string | null; seller_plan: string; seller_account_status: string };
type Commission = { id: string; partner_id: string; payment_month: string; plan_code: string; qualifying_amount: number; commission_rate: number; commission_amount: number; status: string; paid_at: string | null };
type Activity = { user_id: string; partner_id: string; partner_name: string; seller_display_name: string | null; seller_plan: string; marketplace: string; query: string; result_count: number; result_status: string; source: string; created_at: string };
type Seller = { id: string; email: string | null; display_name: string | null; created_at: string | null; last_sign_in_at: string | null; email_confirmed_at: string | null; role: string; account_status: string; plan_code: string; subscription_status: string; subscription_period_end: string | null; partner_name: string | null; referral_code: string | null; searches: number; search_failures: number; last_search: string | null; payments_count: number; payments_total: number; monthly_search_allowance: number; monthly_searches_used: number; monthly_searches_remaining: number; provider_api_calls: number };
type PlatformActivity = { user_id: string | null; seller_email: string | null; seller_display_name: string | null; seller_plan: string; marketplace?: string; query: string; result_count: number; result_status: string; source?: string; provider?: string; action?: string; credits_charged?: number; event_type: string; partner_name?: string | null; created_at: string };
type Data = { generated_at: string; totals: { users: number; sellers: number; active_sellers: number; paying_sellers: number; total_searches: number; total_search_failures: number; provider_api_events: number; total_payments: number; partners: number; active_partners: number; registered_referred_sellers: number; paying_referred_sellers: number; total_commission_recorded: number; pending_commission: number; commission_paid: number; partner_searches: number; partner_search_failures: number; monthly_search_allowance: number; monthly_searches_used: number; monthly_searches_remaining: number; price_checker_revenue_zar: number }; sellers: Seller[]; all_activity: PlatformActivity[]; api_usage: Record<string, unknown>[]; partners: Partner[]; referrals: Referral[]; commissions: Commission[]; statements: Record<string, unknown>[]; activity: Activity[] };

const money = (n: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(n) || 0);
const when = (v?: string | null) => v ? new Date(v).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" }) : "—";
const shell: React.CSSProperties = { minHeight: "100vh", background: "#F3F6FA", color: "#10243A", fontFamily: "Arial,sans-serif", padding: "26px clamp(16px,4vw,56px) 60px" };
const panel: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 20 };
const small: React.CSSProperties = { color: "#64778A", fontSize: 12 };
const OWNER_TABS = ["overview", "sellers", "customer activity", "partners", "referrals", "activity", "commissions", "api usage", "hub merchants", "website analytics", "pos oversight", "elevate oversight"] as const;
const th: React.CSSProperties = { textAlign: "left", padding: "12px 10px", background: "#10243A", color: "#fff", whiteSpace: "nowrap" };
const td: React.CSSProperties = { padding: "12px 10px", borderBottom: "1px solid #EDF1F5", verticalAlign: "top" };

export default function EkhayaOwnerDashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof OWNER_TABS)[number]>("overview");
  const [invitePartnerId, setInvitePartnerId] = useState("");
  const [inviteContactName, setInviteContactName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [partnerInvitations, setPartnerInvitations] = useState<Array<{id:string;partner_id:string;invited_email:string;contact_name:string|null;status:string;invited_at:string;expires_at:string;accepted_at:string|null}>>([]);
  const [partnerActionBusy, setPartnerActionBusy] = useState("");
  const [partnerActionFeedback, setPartnerActionFeedback] = useState("");
  const [activityCustomer, setActivityCustomer] = useState("");
  const [activityFrom, setActivityFrom] = useState("");
  const [activityTo, setActivityTo] = useState("");
  const [activityKind, setActivityKind] = useState("all");
  const [activityPage, setActivityPage] = useState(1);
  const manageInvitations = async (payload: Record<string,string>) => {
    const session = getOwnerSession();
    if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account first.");
    const response = await fetch("https://itxxnhcjjiynrmivexcb.supabase.co/functions/v1/invite-saechamber-partner", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Partner invitation request failed.");
    return body;
  };
  const loadPartnerInvitations = async () => {
    try { const result = await manageInvitations({ action: "list" }); setPartnerInvitations(result.invitations || []); }
    catch (e) { setInviteFeedback(e instanceof Error ? e.message : "Could not load invitations."); }
  };
  const sendPartnerInvitation = async () => {
    if (!invitePartnerId || !inviteContactName.trim() || !inviteEmail.trim()) return;
    setInviteBusy(true); setInviteFeedback("");
    try { const result = await manageInvitations({ partner_id: invitePartnerId, contact_name: inviteContactName.trim(), email: inviteEmail.trim() }); setInviteFeedback("Invitation sent to " + result.invited_email + " for " + result.partner_name + ". It expires in 14 days."); setInviteContactName(""); setInviteEmail(""); await loadPartnerInvitations(); }
    catch (e) { setInviteFeedback(e instanceof Error ? e.message : "Invitation could not be sent."); }
    finally { setInviteBusy(false); }
  };

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const session = getOwnerSession();
      if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account to access this dashboard.");
      if (session.expires_at && session.expires_at <= Math.floor(Date.now() / 1000)) throw new Error("Your owner session has expired. Please sign in again.");
      const identityResponse = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + session.access_token }, cache: "no-store" });
      if (!identityResponse.ok) throw new Error("Your owner session is invalid or has expired. Please sign in again.");
      const identity = await identityResponse.json() as { email_confirmed_at?: string | null; app_metadata?: { role?: string; is_owner?: boolean; roles?: unknown } };
      const metadata = identity.app_metadata ?? {};
      const roles = Array.isArray(metadata.roles) ? metadata.roles : [];
      if (!identity.email_confirmed_at) throw new Error("Verify your email address before using owner access.");
      if (!(metadata.role === "owner" || metadata.is_owner === true || roles.includes("owner"))) throw new Error("This account does not have Ekhaya owner permissions.");
      const response = await fetch(API, {
        method: "POST",
        headers: { apikey: KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "owner_partner_analytics" }),
        cache: "no-store"
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? (response.status === 403 ? "This account does not have Ekhaya owner permissions." : "Could not load owner dashboard."));
      setData(body as Data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the owner dashboard.");
      setData(null);
    } finally { setBusy(false); setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const signOut = useCallback(async () => {
    const session = getOwnerSession();
    if (session?.access_token) {
      try {
        await fetch(SUPABASE_URL + "/auth/v1/logout", {
          method: "POST",
          headers: { apikey: KEY, Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        });
      } catch { /* Local credentials are still cleared if the network is unavailable. */ }
    }
    sessionStorage.removeItem("ekhaya_owner_session");
    setData(null);
    setError("You have been securely signed out.");
    setLoading(false);
    window.location.replace("/owner/login/");
  }, []);

  // Automatically end an unattended owner session after 15 minutes.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => { void signOut(); }, OWNER_IDLE_TIMEOUT_MS);
    };
    const events: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchstart", "click"];
    events.forEach(event => window.addEventListener(event, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timeout);
      events.forEach(event => window.removeEventListener(event, reset));
    };
  }, [signOut]);

  // Keep dashboard sections in the URL so browser Back/Forward works.
  useEffect(() => {
    const syncTabFromUrl = () => {
      const requested = window.location.hash.replace(/^#/, "").replace(/-/g, " ");
      if (OWNER_TABS.includes(requested as typeof OWNER_TABS[number])) {
        setTab(requested as typeof OWNER_TABS[number]);
      } else {
        setTab("overview");
      }
    };
    syncTabFromUrl();
    window.addEventListener("popstate", syncTabFromUrl);
    window.addEventListener("hashchange", syncTabFromUrl);
    return () => {
      window.removeEventListener("popstate", syncTabFromUrl);
      window.removeEventListener("hashchange", syncTabFromUrl);
    };
  }, []);

  const navigateToTab = (next: typeof OWNER_TABS[number]) => {
    setTab(next);
    const nextUrl = window.location.pathname + window.location.search + (next === "overview" ? "" : "#" + next.replace(/\s+/g, "-"));
    window.history.pushState({ ownerDashboardTab: next }, "", nextUrl);
  };

  const terminatePartner = async (partner: Partner) => {
    if (!window.confirm("Terminate " + partner.partner_name + "? This will disable the partner programme, block the linked login and revoke partner portal data access.")) return;
    setPartnerActionBusy(partner.id); setPartnerActionFeedback("");
    try {
      const session = getOwnerSession();
      if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account first.");
      const response = await fetch(API, {
        method: "POST",
        headers: { apikey: KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "owner_terminate_partner", partner_id: partner.id, reason: "Partnership terminated by Ekhaya Technologies following formal notice and mutual acknowledgement." }),
        cache: "no-store"
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.ok !== true) throw new Error(body.error || "Partner termination could not be completed.");
      setPartnerActionFeedback(partner.partner_name + " terminated. Linked account access has been revoked.");
      await load();
    } catch (e) {
      setPartnerActionFeedback(e instanceof Error ? e.message : "Partner termination failed.");
    } finally { setPartnerActionBusy(""); }
  };

  const total = data?.totals;

  return <main className="owner-dashboard-layout" style={{minHeight:"100vh",background:"#F4F7FB",color:"#101B31",fontFamily:"Arial,sans-serif"}}>
    <aside className="owner-dashboard-sidebar" style={{background:"linear-gradient(180deg,#0D1B33 0%,#142344 100%)",color:"#fff",padding:"24px 14px",minHeight:"100vh",position:"sticky",top:0,height:"100vh",overflowY:"auto"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"0 8px 28px",borderBottom:"1px solid #30415D",marginBottom:22}}><span style={{fontSize:28}}>🏠</span><div><div style={{fontSize:20,fontWeight:900,letterSpacing:"-.6px"}}>Ekhaya</div><div style={{fontSize:11,color:"#B9C7D9"}}>Technologies</div></div></div>
      <div style={{fontSize:9,fontWeight:900,letterSpacing:2,color:"#8295B1",padding:"0 10px 10px"}}>OWNER WORKSPACE</div>
      <nav aria-label="Owner dashboard sections" style={{display:"grid",gap:5}}>
        {OWNER_TABS.map(x=><button key={x} aria-current={tab===x?"page":undefined} onClick={()=>navigateToTab(x)} style={{display:"flex",alignItems:"center",gap:10,textAlign:"left",padding:"11px 12px",borderRadius:9,border:0,background:tab===x?"#23477E":"transparent",color:tab===x?"#fff":"#D6DFEB",fontWeight:750,fontSize:12,cursor:"pointer",textTransform:"capitalize"}}><span style={{width:18,fontSize:15,textAlign:"center"}}>{x==="overview"?"⌂":x==="customer activity"?"♧":x==="api usage"?"▥":x==="website analytics"?"⌁":x==="commissions"?"▤":x==="partners"?"♧":"◈"}</span>{x==="activity"?"Partner activity":x}</button>)}
      </nav>
      <div style={{borderTop:"1px solid #30415D",marginTop:22,paddingTop:16,display:"grid",gap:10}}><Link href="/owner/users/" style={{color:"#D6DFEB",fontSize:12,fontWeight:700,textDecoration:"none",padding:"7px 10px"}}>Users</Link><Link href="/owner/cache/" style={{color:"#D6DFEB",fontSize:12,fontWeight:700,textDecoration:"none",padding:"7px 10px"}}>Cache controls</Link><Link href="/price-checker/" style={{color:"#D6DFEB",fontSize:12,fontWeight:700,textDecoration:"none",padding:"7px 10px"}}>Price Checker</Link></div>
    </aside>
    <div style={{padding:"24px clamp(16px,3vw,42px) 48px",minWidth:0}}>
    <header style={{ maxWidth: 1440, margin: "0 auto 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", borderBottom: "1px solid #DDE6EF", paddingBottom: 18 }}>
      <div><div style={{ color: "#078FC4", fontWeight: 800, fontSize: 11, letterSpacing: 2 }}>EKHAYA TECHNOLOGIES</div><h1 style={{ fontSize: 30, margin: "7px 0 4px" }}>Owner Dashboard</h1><div style={small}>Live business analytics · Customers · Revenue · Website traffic</div></div>
      <nav style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", fontSize: 13 }}>
        <Link href="/owner/users/" style={{ color: "#078FC4", fontWeight: 700 }}>Users</Link>
        <Link href="/owner/cache/" style={{ color: "#078FC4", fontWeight: 700 }}>Cache controls</Link>
        <Link href="/price-checker/" style={{ color: "#078FC4", fontWeight: 700 }}>Price Checker</Link>
        <button onClick={() => void load()} disabled={busy} style={{ border: 0, borderRadius: 8, background: "#10243A", color: "#fff", padding: "11px 15px", fontWeight: 700, cursor: "pointer" }}>{busy ? "Refreshing…" : "Refresh data"}</button>
        <button onClick={() => void signOut()} style={{ border: "1px solid #E4B8B8", borderRadius: 8, background: "#FFF4F4", color: "#9A3434", padding: "11px 15px", fontWeight: 800, cursor: "pointer" }}>↪ Sign out</button>
      </nav>
    </header>

    <section style={{ maxWidth: 1440, margin: "0 auto" }}>
      {error && <div role="alert" style={{ ...panel, borderColor: "#E5B9B9", color: "#8A2E2E", marginBottom: 18 }}><b>Owner access / data error</b><p style={{ marginBottom: 0 }}>{error}</p>{error.toLowerCase().includes("sign in") && <Link href="/account/?role=owner" style={{ display: "inline-block", marginTop: 12, color: "#078FC4", fontWeight: 700 }}>Go to sign in →</Link>}</div>}
      {loading && <div style={panel}>Loading owner dashboard…</div>}
      {data && total && <>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <div style={small}>Live service data · Last refreshed {when(data.generated_at)}</div>
          <div style={{ ...small, color: "#16835D", fontWeight: 700 }}>Owner-only data access</div>
        </div>
       {tab === "overview" && <OwnerOverviewPanel partners={total.partners} priceCheckerSellers={total.sellers} priceCheckerRevenue={total.price_checker_revenue_zar} />}

        {tab === "sellers" && <div style={{ ...panel, overflowX: "auto" }}><h2 style={{ marginTop: 0, fontSize: 18 }}>All registered sellers and accounts</h2><p style={small}>Private owner view of every registered account, subscription, referral attribution and seller usage.</p><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Seller","Email","Plan","Subscription","Account","Partner","Searches","Failures","Last search","Payments","Joined","Last sign-in"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.sellers.filter(s=>s.role!=="owner").map(s=><tr key={s.id}><td style={td}><b>{s.display_name || "Seller"}</b><div style={small}>{s.id}</div></td><td style={td}>{s.email || "—"}</td><td style={td}>{s.plan_code}</td><td style={td}>{s.subscription_status}</td><td style={td}>{s.account_status}</td><td style={td}>{s.partner_name || "Direct"}</td><td style={td}>{s.searches}</td><td style={td}>{s.search_failures}</td><td style={td}>{when(s.last_search)}</td><td style={td}>{s.payments_count} · {money(s.payments_total)}</td><td style={td}>{when(s.created_at)}</td><td style={td}>{when(s.last_sign_in_at)}</td></tr>)}</tbody></table>{!data.sellers.some(s=>s.role!=="owner") && <p style={small}>No seller accounts found.</p>}</div>}

        {tab === "customer activity" && (() => {
          const filtered = data.all_activity.filter(a => {
            const created = new Date(a.created_at).getTime();
            const from = activityFrom ? new Date(activityFrom + "T00:00:00").getTime() : null;
            const to = activityTo ? new Date(activityTo + "T23:59:59.999").getTime() : null;
            if (from !== null && created < from) return false;
            if (to !== null && created > to) return false;
            if (activityKind === "search" && a.event_type !== "seller_search") return false;
            if (activityKind === "provider" && a.event_type !== "provider_usage") return false;
            const needle = activityCustomer.trim().toLowerCase();
            if (needle) {
              const haystack = [a.seller_display_name, a.seller_email, a.user_id, a.marketplace, a.query, a.action, a.provider, a.partner_name].filter(Boolean).join(" ").toLowerCase();
              if (!haystack.includes(needle)) return false;
            }
            return true;
          });
          const pageSize = 50;
          const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
          const visible = filtered.slice((activityPage - 1) * pageSize, activityPage * pageSize);
          return <div style={{ ...panel, overflowX: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "start" }}>
              <div><h2 style={{ margin: "0 0 5px", fontSize: 19 }}>Customer activity</h2><p style={small}>One customer-centred history of Price Checker searches and marketplace provider activity.</p></div>
              <b style={{ fontSize: 13 }}>{filtered.length.toLocaleString("en-ZA")} matching events</b>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 9, margin: "14px 0" }}>
              <label style={{ display: "grid", gap: 5, fontSize: 11, color: "#64778A", fontWeight: 700 }}>CUSTOMER / SEARCH
                <input value={activityCustomer} onChange={e => { setActivityCustomer(e.target.value); setActivityPage(1); }} placeholder="Name, email, marketplace or query" style={{ minHeight: 38, border: "1px solid #DDE6EF", borderRadius: 7, padding: "8px 10px", font: "inherit", color: "#10243A" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 11, color: "#64778A", fontWeight: 700 }}>FROM
                <input type="date" value={activityFrom} onChange={e => { setActivityFrom(e.target.value); setActivityPage(1); }} style={{ minHeight: 38, border: "1px solid #DDE6EF", borderRadius: 7, padding: "8px 10px", font: "inherit", color: "#10243A" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 11, color: "#64778A", fontWeight: 700 }}>TO
                <input type="date" value={activityTo} min={activityFrom || undefined} onChange={e => { setActivityTo(e.target.value); setActivityPage(1); }} style={{ minHeight: 38, border: "1px solid #DDE6EF", borderRadius: 7, padding: "8px 10px", font: "inherit", color: "#10243A" }} />
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 11, color: "#64778A", fontWeight: 700 }}>ACTIVITY TYPE
                <select value={activityKind} onChange={e => { setActivityKind(e.target.value); setActivityPage(1); }} style={{ minHeight: 38, border: "1px solid #DDE6EF", borderRadius: 7, padding: "8px 10px", background: "#fff", color: "#10243A" }}>
                  <option value="all">All activity</option><option value="search">Marketplace searches</option><option value="provider">Provider usage</option>
                </select>
              </label>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 920, borderCollapse: "collapse", fontSize: 12 }}>
                <thead><tr>{["Customer","Email / account","Activity","Marketplace","Search / lookup","Results / credits","Status","Partner","Date"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead>
                <tbody>{visible.map((a,i)=><tr key={String(a.user_id)+a.created_at+a.event_type+i}>
                  <td style={td}><b>{a.seller_display_name || a.seller_email || "System / unassigned"}</b></td>
                  <td style={td}>{a.seller_email || (a.user_id ? a.user_id.slice(0,12)+"…" : "—")}</td>
                  <td style={td}>{a.event_type === "seller_search" ? "Marketplace search" : "Provider usage"}</td>
                  <td style={td}>{a.marketplace || a.provider || "—"}</td>
                  <td style={{ ...td, maxWidth: 260, overflowWrap: "anywhere" }}>{a.query || a.action || "—"}</td>
                  <td style={td}>{a.event_type === "seller_search" ? a.result_count : a.credits_charged ?? 0}</td>
                  <td style={td}>{a.result_status || "logged"}</td>
                  <td style={td}>{a.partner_name || "Direct"}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{when(a.created_at)}</td>
                </tr>)}</tbody>
              </table>
            </div>
            {!filtered.length && <p style={small}>No customer activity matches these filters.</p>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 13, flexWrap: "wrap" }}>
              <span style={small}>Showing {filtered.length ? (activityPage - 1) * pageSize + 1 : 0}–{Math.min(activityPage * pageSize, filtered.length)} of {filtered.length}</span>
              <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                <button type="button" disabled={activityPage <= 1} onClick={() => setActivityPage(p => Math.max(1, p - 1))} style={{ border: "1px solid #DDE6EF", borderRadius: 7, background: "#fff", padding: "7px 11px", color: "#10243A" }}>Previous</button>
                <span style={small}>Page {Math.min(activityPage, pageCount)} of {pageCount}</span>
                <button type="button" disabled={activityPage >= pageCount} onClick={() => setActivityPage(p => Math.min(pageCount, p + 1))} style={{ border: "1px solid #DDE6EF", borderRadius: 7, background: "#fff", padding: "7px 11px", color: "#10243A" }}>Next</button>
              </div>
            </div>
          </div>;
        })()}

        {tab === "api usage" && <div style={{ display: "grid", gap: 16 }}>
          <header><h2 style={{ margin: 0, fontSize: 22 }}>API usage and remaining search credits</h2><p style={small}>Usage and allowance for your registered sellers, with provider calls shown separately from Ekhaya search credits.</p></header>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            {[
              ["Monthly search allowance", total.monthly_search_allowance],
              ["Search credits used this month", total.monthly_searches_used],
              ["Search credits remaining", total.monthly_searches_remaining],
              ["Provider API calls logged (all time)", total.provider_api_events]
            ].map(([label,value]) => <article key={String(label)} style={panel}><div style={small}>{label}</div><div style={{ fontSize: 25, fontWeight: 800, marginTop: 10 }}>{value}</div></article>)}
          </div>
          <div style={{ ...panel, overflowX: "auto" }}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Seller API and search-credit usage</h2>
            <p style={small}>Monthly marketplace search credits are calculated from the active plan allowance and this month’s recorded usage. Provider API calls are counted separately from seller search credits.</p>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Seller","Email","Plan","Monthly allowance","Used this month","Remaining","Provider API calls (all time)"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.sellers.filter(s=>s.role!=="owner").map(s=><tr key={s.id}><td style={td}><b>{s.display_name || "Seller"}</b></td><td style={td}>{s.email || "—"}</td><td style={td}>{s.plan_code}</td><td style={td}>{s.monthly_search_allowance}</td><td style={td}>{s.monthly_searches_used}</td><td style={td}><b>{s.monthly_searches_remaining}</b></td><td style={td}>{s.provider_api_calls}</td></tr>)}</tbody></table>
          </div>
          <div style={{ ...panel, borderColor: "#E8D8B5" }}><b>Important distinction</b><p style={{ ...small, marginBottom: 0 }}>Remaining means the seller’s remaining platform search credits for the current month. The connected marketplace provider’s own external account quota is not exposed in the current integration, so it is not represented as a remaining provider quota.</p></div>
        </div>}
        {tab === "partners" && <div style={{ display: "grid", gap: 16 }}>
          <section style={panel}>
            <h2 style={{ marginTop: 0, fontSize: 18 }}>Invite a partner owner</h2>
            <p style={small}>Select any registered partner programme. The email is personalised with the contact and partner names and expires after 14 days. No email is sent until you press the button.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
              <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700 }}>Partner programme
                <select value={invitePartnerId} onChange={e=>setInvitePartnerId(e.target.value)} style={{ padding: 11, border: "1px solid #DDE6EF", borderRadius: 8, background: "#fff" }}>
                  <option value="">Select a partner</option>
                  {data.partners.filter(p=>!p.partner_user_id).map(p=><option key={p.id} value={p.id}>{p.partner_name} · {p.partner_slug}</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700 }}>Contact person
                <input value={inviteContactName} onChange={e=>setInviteContactName(e.target.value)} maxLength={120} placeholder="Partner contact's full name" style={{ padding: 11, border: "1px solid #DDE6EF", borderRadius: 8 }} />
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700 }}>Email address
                <input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="name@organisation.co.za" style={{ padding: 11, border: "1px solid #DDE6EF", borderRadius: 8 }} />
              </label>
            </div>
            <button onClick={()=>void sendPartnerInvitation()} disabled={inviteBusy || !invitePartnerId || !inviteContactName.trim() || !inviteEmail.includes("@")} style={{ marginTop: 12, border: 0, borderRadius: 8, padding: "11px 16px", background: "#078FC4", color: "#fff", fontWeight: 700, cursor: "pointer" }}>{inviteBusy ? "Sending…" : "Send partner invitation"}</button>
            {inviteFeedback && <p role="status" style={{ ...small, marginTop: 10 }}>{inviteFeedback}</p>}
          </section>
          <section style={{ ...panel, overflowX: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}><h2 style={{ marginTop: 0, fontSize: 18 }}>All partner accounts</h2><button onClick={()=>void loadPartnerInvitations()} style={{ border: "1px solid #DDE6EF", background: "#fff", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer" }}>Refresh invitations</button></div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Partner","Referral code","Status","Linked owner user","Go-live date","Created","Action"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.partners.map(p=><tr key={p.id}><td style={td}><b>{p.partner_name}</b><div style={small}>{p.partner_slug}</div></td><td style={td}>{p.referral_code}</td><td style={td}><span style={{ color: p.status === "active" ? "#16835D" : p.status === "terminated" ? "#A12B2B" : "#64778A", fontWeight: 700 }}>{p.status === "terminated" ? "Terminated" : p.status}</span></td><td style={td}>{p.partner_user_id ?? "Not linked"}</td><td style={td}>{when(p.program_live_at)}</td><td style={td}>{when(p.created_at)}</td><td style={td}><button onClick={() => void terminatePartner(p)} disabled={partnerActionBusy === p.id || Boolean(p.login_blocked_at) || (!p.partner_user_id && p.status === "terminated")} style={{ border: "1px solid #E2B7B7", background: "#FFF5F5", color: "#A12B2B", borderRadius: 8, padding: "8px 10px", fontWeight: 700, cursor: partnerActionBusy === p.id ? "wait" : "pointer" }}>{partnerActionBusy === p.id ? "Processing…" : p.login_blocked_at ? "Access blocked" : p.status === "terminated" ? "Block login" : "Terminate partner"}</button></td></tr>)}</tbody></table>
            {partnerActionFeedback && <p role="status" style={{ ...small, marginTop: 12, color: partnerActionFeedback.includes("terminated") ? "#16835D" : "#A12B2B" }}>{partnerActionFeedback}</p>}
            <h3 style={{ fontSize: 16, margin: "22px 0 10px" }}>Partner invitations</h3>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 620 }}><thead><tr>{["Partner","Contact","Email","Sent","Expires","Status"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{partnerInvitations.map(inv=><tr key={inv.id}><td style={td}>{data.partners.find(p=>p.id===inv.partner_id)?.partner_name || inv.partner_id}</td><td style={td}>{inv.contact_name || "—"}</td><td style={td}>{inv.invited_email}</td><td style={td}>{when(inv.invited_at)}</td><td style={td}>{when(inv.expires_at)}</td><td style={td}>{inv.status}</td></tr>)}</tbody></table>
            {!partnerInvitations.length && <p style={small}>No invitations loaded yet. Select “Refresh invitations” to check the invitation ledger.</p>}
          </section>
        </div>}

        {tab === "referrals" && <div style={{ ...panel, overflowX: "auto" }}><h2 style={{ marginTop: 0, fontSize: 18 }}>All referred sellers</h2><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Partner","Seller","Plan","Account status","Registered","First payment"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.referrals.map(r=><tr key={r.id}><td style={td}>{r.partner_name}</td><td style={td}>{r.seller_display_name || r.referred_user_id}</td><td style={td}>{r.seller_plan}</td><td style={td}>{r.seller_account_status}</td><td style={td}>{when(r.registered_at)}</td><td style={td}>{when(r.first_paid_at)}</td></tr>)}</tbody></table>{!data.referrals.length && <p style={small}>No referred sellers recorded yet.</p>}</div>}

        {tab === "activity" && <div style={{ ...panel, overflowX: "auto" }}><h2 style={{ marginTop: 0, fontSize: 18 }}>Partner-referred seller activity</h2><p style={small}>Marketplace searches made by sellers attributed to a partner. This view does not mix in unrelated seller activity.</p><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Date","Partner","Seller","Marketplace","Search query","Results","Status","Source"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.activity.map((a,i)=><tr key={a.user_id+a.created_at+i}><td style={td}>{when(a.created_at)}</td><td style={td}>{a.partner_name}</td><td style={td}>{a.seller_display_name || a.user_id}</td><td style={td}>{a.marketplace}</td><td style={td}>{a.query}</td><td style={td}>{a.result_count}</td><td style={td}>{a.result_status}</td><td style={td}>{a.source}</td></tr>)}</tbody></table>{!data.activity.length && <p style={small}>No partner-referred seller activity recorded yet.</p>}</div>}

        {tab === "hub merchants" && <HubOwnerDashboard />}
        {tab === "website analytics" && <OwnerAnalyticsPanel />}
        {tab === "pos oversight" && <OwnerPosAnalyticsPanel />}
        {tab === "elevate oversight" && <OwnerElevatePanel />}

        {tab === "commissions" && <div style={{ ...panel, overflowX: "auto" }}><h2 style={{ marginTop: 0, fontSize: 18 }}>All partner commissions</h2><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Payment month","Partner","Plan","Qualifying amount","Rate","Commission","Status","Paid on"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.commissions.map(c=><tr key={c.id}><td style={td}>{when(c.payment_month)}</td><td style={td}>{data.partners.find(p=>p.id===c.partner_id)?.partner_name ?? c.partner_id}</td><td style={td}>{c.plan_code}</td><td style={td}>{money(c.qualifying_amount)}</td><td style={td}>{(Number(c.commission_rate)*100).toFixed(2)}%</td><td style={td}>{money(c.commission_amount)}</td><td style={td}>{c.status}</td><td style={td}>{when(c.paid_at)}</td></tr>)}</tbody></table>{!data.commissions.length && <p style={small}>No commission entries recorded yet.</p>}</div>}
      </>}
      <footer style={{ ...small, marginTop: 24, textAlign: "center" }}>Ekhaya Owner Dashboard · Permanent administration portal · Data is restricted to authorised owner accounts</footer>
    </section>
    </div>
  </main>;
}
