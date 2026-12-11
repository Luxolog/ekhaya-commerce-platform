"use client";

import { useCallback, useEffect, useState } from "react";

type Report = {
  visitors: number; page_views: number; returning_visitors: number; sessions: number;
  service_clicks: number; registrations: number | null; merchant_activations: number | null; paying_customers: number | null;
  services: Record<string, number>; sources: Record<string, number>; tracking_status: string;
  sampled_events: number; capped: boolean; generated_at: string;
};
const ranges = [{ key: "today", label: "Today" }, { key: "7d", label: "7 days" }, { key: "30d", label: "30 days" }, { key: "mtd", label: "Month to date" }] as const;
const serviceLabels: Record<string,string> = { ekhaya_hub: "Ekhaya Hub", ekhaya_pos: "Ekhaya POS", price_checker: "Price Checker", digital_solutions: "Digital Solutions", other: "Other services" };
const sourceLabel = (key: string) => ({ direct: "Direct visits", referral: "Other referrals", google: "Google / search", facebook: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp" } as Record<string,string>)[key.toLowerCase()] || key;
const number = (value?: number | null) => value == null ? "—" : new Intl.NumberFormat("en-ZA").format(value);
const card: React.CSSProperties = { background: "#F5F8FB", border: "1px solid #E6EDF3", borderRadius: 10, padding: 14 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };
export default function OwnerAnalyticsPanel() {
  const [range, setRange] = useState<(typeof ranges)[number]["key"]>("7d");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Owner sign-in is required.");
      const response = await fetch("/api/owner/analytics?range=" + range, { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Analytics report could not be loaded.");
      setReport(body as Report);
    } catch (e) { setReport(null); setError(e instanceof Error ? e.message : "Analytics report could not be loaded."); }
    finally { setLoading(false); }
  }, [range]);
  useEffect(() => { void load(); }, [load]);
  const metrics = [
    ["Website visitors", report?.visitors, "Unique opted-in visitors"],
    ["Page views", report?.page_views, "Recorded page visits"],
    ["Returning visitors", report?.returning_visitors, "More than one page view"],
    ["Service clicks", report?.service_clicks, "Clicks on tracked links"],
    ["Registrations", report?.registrations, "Awaiting verified signup integration"],
    ["Paying customers", report?.paying_customers, "Awaiting verified payment integration"],
  ] as const;
  return <section style={{ background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 20, display: "grid", gap: 16 }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div><div style={{ color: "#078FC4", fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>MARKETING INTELLIGENCE</div><h3 style={{ margin: "5px 0 0", fontSize: 19 }}>Website visitors & service interest</h3><p style={{ ...muted, margin: "5px 0 0" }}>Consent-based first-party analytics for ekhayatech.co.za.</p></div>
      <span style={{ borderRadius: 20, background: report ? "#E7F7EF" : "#FFF4E5", color: report ? "#16835D" : "#9A5B08", padding: "7px 11px", fontSize: 11, fontWeight: 800 }}>{report ? "TRACKING CONNECTED" : "AWAITING DATA"}</span>
    </div>
    <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
      {ranges.map(item => <button key={item.key} onClick={() => setRange(item.key)} aria-pressed={range === item.key} style={{ border: range === item.key ? "1px solid #078FC4" : "1px solid #DDE6EF", background: range === item.key ? "#EAF7FC" : "#fff", color: "#10243A", borderRadius: 7, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{item.label}</button>)}
      <button onClick={() => void load()} disabled={loading} style={{ marginLeft: "auto", border: "1px solid #DDE6EF", background: "#fff", color: "#087FAE", borderRadius: 7, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{loading ? "Refreshing…" : "Refresh"}</button>
    </div>
    {error && <div role="alert" style={{ background: "#FFF4E5", border: "1px solid #F2D5A8", color: "#85520D", padding: 12, borderRadius: 8, fontSize: 13 }}>{error}</div>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 10 }}>
      {metrics.map(([label, value, detail]) => <article key={label} style={card}><div style={muted}>{label}</div><div style={{ fontSize: 27, fontWeight: 800, margin: "8px 0 3px", color: "#10243A" }}>{loading ? "…" : number(value)}</div><div style={muted}>{detail}</div></article>)}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}><h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Service interest</h4>{Object.entries(serviceLabels).map(([key,label]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span>{label}</span><b>{loading ? "…" : number(report?.services?.[key]) + " clicks"}</b></div>)}</div>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}><h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Where visitors come from</h4>{Object.entries(report?.sources ?? {}).sort((a,b)=>b[1]-a[1]).map(([key,value]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span>{sourceLabel(key)}</span><b>{number(value)} visitors</b></div>)}{!loading && !Object.keys(report?.sources ?? {}).length && <p style={muted}>No attributed traffic yet.</p>}</div>
    </div>
    <div style={{ background: "#F7FAFC", border: "1px solid #DDE6EF", borderRadius: 10, padding: 14 }}>
      <h4 style={{ margin: "0 0 8px", fontSize: 14 }}>Tracking settings</h4>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
        {["Anonymous visitor and session IDs","Page views and service-link clicks","UTM source, medium and campaign attribution","Conversion event types for registration and purchase","Date filters: today, 7 days, 30 days and month-to-date","Analytics only after visitor consent; no names, emails or IP addresses"].map(item => <div key={item} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }}><span style={{ color: "#16835D", fontWeight: 900 }}>✓</span><span>{item}</span></div>)}
      </div>
      <p style={{ ...muted, margin: "12px 0 0" }}>{report ? `Report generated ${new Date(report.generated_at).toLocaleString("en-ZA")} · ${number(report.sampled_events)} events processed${report.capped ? " · Event limit reached; totals may be incomplete" : ""}.` : "Counts remain blank until analytics storage is configured and visitors opt in."} Conversion metrics remain unavailable until trusted server-side signup, merchant-activation and payment hooks are connected; public browser events cannot increase those totals.</p>
    </div>
  </section>;
}
