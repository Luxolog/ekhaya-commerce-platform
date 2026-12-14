"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Analytics = {
  period: string;
  events: { event_type: string; total: number }[];
  totals: { contentDrafts: number; products: number; campaigns: number; contacts: number; consentedContacts: number; optedOutContacts: number };
  contentStatuses: { status: string; total: number }[];
  campaignStatuses: { status: string; total: number }[];
  aiUsage: { used_requests: number; reserved_requests: number; monthly_limit: number; input_tokens: number; output_tokens: number };
};

export default function ElevateAnalyticsPage() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/analytics", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load analytics.");
    setData(result);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to view your analytics."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load analytics.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  const card: React.CSSProperties = { background: "#fff", border: "1px solid #DCE6EF", borderRadius: 11, padding: 18 };
  const value: React.CSSProperties = { fontSize: 32, fontWeight: 900, letterSpacing: "-.04em", margin: "8px 0 0" };
  const label: React.CSSProperties = { color: "#60758A", fontSize: 12, fontWeight: 800 };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Business Analytics</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7 }}>A transparent view of activity recorded inside your Elevate workspace. External ad reach, sales and website traffic are not estimated or fabricated.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {loading ? <p>Loading your analytics…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : data && <>
        <p style={{ color: "#60758A", fontSize: 12, margin: "18px 0" }}>{data.period} · Updated when this page loads</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
          {[["Content drafts", data.totals.contentDrafts], ["Products & services", data.totals.products], ["Campaigns", data.totals.campaigns], ["Contacts", data.totals.contacts], ["Consented contacts", data.totals.consentedContacts], ["Opted-out contacts", data.totals.optedOutContacts]].map(([name, count]) => <article key={String(name)} style={card}><div style={label}>{name}</div><p style={value}>{count}</p></article>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 14, marginTop: 18 }}>
          <section style={card}><h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Content workflow</h2>{data.contentStatuses.length ? data.contentStatuses.map(x => <div key={x.status} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid #EDF1F5", fontSize: 13 }}><span>{x.status.replaceAll("_", " ")}</span><strong>{x.total}</strong></div>) : <p style={{ color: "#60758A", fontSize: 13 }}>No saved content drafts yet.</p>}</section>
          <section style={card}><h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Campaign workflow</h2>{data.campaignStatuses.length ? data.campaignStatuses.map(x => <div key={x.status} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid #EDF1F5", fontSize: 13 }}><span>{x.status}</span><strong>{x.total}</strong></div>) : <p style={{ color: "#60758A", fontSize: 13 }}>No campaigns yet.</p>}</section>
          <section style={card}><h2 style={{ margin: "0 0 12px", fontSize: 18 }}>AI usage this month</h2><p style={{ fontSize: 30, fontWeight: 900, margin: "4px 0" }}>{data.aiUsage.used_requests} / {data.aiUsage.monthly_limit}</p><p style={{ color: "#60758A", fontSize: 12 }}>Completed requests · {data.aiUsage.reserved_requests} currently reserved</p><div style={{ height: 8, background: "#EAF0F5", borderRadius: 20, overflow: "hidden" }}><div style={{ height: "100%", width: Math.min(100, data.aiUsage.monthly_limit ? data.aiUsage.used_requests / data.aiUsage.monthly_limit * 100 : 0) + "%", background: "#087FAE" }} /></div><p style={{ color: "#60758A", fontSize: 11, marginTop: 10 }}>{Number(data.aiUsage.input_tokens || 0).toLocaleString()} input tokens · {Number(data.aiUsage.output_tokens || 0).toLocaleString()} output tokens</p></section>
        </div>
        <section style={{ ...card, marginTop: 18 }}><h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Recorded activity — last 30 days</h2>{data.events.length ? data.events.map(event => <div key={event.event_type} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid #EDF1F5", fontSize: 13 }}><span>{event.event_type.replaceAll("_", " ")}</span><strong>{event.total}</strong></div>) : <p style={{ color: "#60758A", fontSize: 13 }}>No activity has been recorded yet. Events will appear as you use Elevate.</p>}</section>
      </>}
    </div>
  </main>;
}
