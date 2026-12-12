"use client";

import { useCallback, useEffect, useState } from "react";

type Report = {
  configured: boolean;
  totals?: { visitors?: number; pageviews?: number };
  daily?: Array<{ timestamp?: string; visitors?: number; pageviews?: number }>;
  topPages?: Array<{ requestPath?: string; visitors?: number; pageviews?: number }>;
  topReferrers?: Array<{ referrerHostname?: string; visitors?: number; pageviews?: number }>;
  error?: string;
};

const card: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 18 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };

export function WebsiteAnalyticsPanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") ?? "null");
      if (!session?.access_token) throw new Error("Sign in again to view website traffic.");
      const response = await fetch("/api/owner/website-analytics", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Website traffic could not be loaded.");
      setReport(body as Report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Website traffic could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const maxVisitors = Math.max(1, ...(report?.daily ?? []).map((day) => Number(day.visitors) || 0));

  return (
    <section style={card} aria-label="Website visitor analytics">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ color: "#078FC4", fontSize: 11, fontWeight: 800, letterSpacing: 1.5 }}>WEBSITE PERFORMANCE</div>
          <h3 style={{ margin: "6px 0 3px", fontSize: 19 }}>Website visitors</h3>
          <p style={{ ...muted, margin: 0 }}>Public website traffic · Last 7 days · Owner-only report</p>
        </div>
        <button onClick={() => void refresh()} disabled={loading} style={{ border: "1px solid #DDE6EF", borderRadius: 8, padding: "9px 12px", background: "#fff", color: "#10243A", fontWeight: 700, cursor: "pointer" }}>{loading ? "Refreshing…" : "Refresh visitors"}</button>
      </div>

      {loading && <p style={{ ...muted, marginTop: 18 }}>Loading website traffic…</p>}
      {!loading && error && <p role="status" style={{ marginTop: 16, color: "#9A5B17", fontSize: 13 }}>{error}</p>}
      {!loading && report && <div style={{ marginTop: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
          {[["Unique visitors", report.totals?.visitors ?? 0], ["Page views", report.totals?.pageviews ?? 0]].map(([label, value]) => (
            <div key={String(label)} style={{ background: "#F3F7FA", borderRadius: 11, padding: 16 }}>
              <div style={muted}>{label}</div><div style={{ fontSize: 30, fontWeight: 800, marginTop: 6, color: "#10243A" }}>{Number(value).toLocaleString("en-ZA")}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18, marginTop: 18 }}>
          <div>
            <b style={{ fontSize: 14 }}>Daily visitors</b>
            <div style={{ display: "grid", gap: 9, marginTop: 12 }}>
              {(report.daily ?? []).map((day, index) => {
                const value = Number(day.visitors) || 0;
                return <div key={day.timestamp ?? index} style={{ display: "grid", gridTemplateColumns: "76px 1fr 32px", gap: 8, alignItems: "center", fontSize: 12 }}>
                  <span style={muted}>{day.timestamp ? new Date(day.timestamp).toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) : "—"}</span>
                  <div style={{ height: 9, background: "#EAF0F5", borderRadius: 9, overflow: "hidden" }}><div style={{ width: (value / maxVisitors * 100) + "%", height: "100%", background: "#078FC4", borderRadius: 9 }} /></div>
                  <b>{value}</b>
                </div>;
              })}
              {!report.daily?.length && <p style={muted}>No visitor activity recorded in this period yet.</p>}
            </div>
          </div>
          <div>
            <b style={{ fontSize: 14 }}>Top pages</b>
            {(report.topPages ?? []).map((page, index) => <div key={page.requestPath ?? index} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid #EDF1F5", padding: "10px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{page.requestPath || "Unknown page"}</span><b>{page.visitors ?? 0}</b></div>)}
            {!report.topPages?.length && <p style={muted}>No page data yet.</p>}
          </div>
          <div>
            <b style={{ fontSize: 14 }}>Top referrers</b>
            {(report.topReferrers ?? []).map((referrer, index) => <div key={referrer.referrerHostname ?? index} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid #EDF1F5", padding: "10px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{referrer.referrerHostname || "Direct / unknown"}</span><b>{referrer.visitors ?? 0}</b></div>)}
            {!report.topReferrers?.length && <p style={muted}>No referrer data yet.</p>}
          </div>
        </div>
      </div>}
    </section>
  );
}
