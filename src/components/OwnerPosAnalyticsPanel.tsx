"use client";

import { useCallback, useEffect, useState } from "react";

type PosRow = Record<string, unknown>;
type PosReport = {
  source: "live";
  generatedAt: string;
  summary: PosRow;
  businesses: PosRow[];
  businessTotal: number;
  activity: PosRow[];
  activityTotal: number;
};

const panel: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 18 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };
const money = (value: unknown) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 2 }).format(Number(value) || 0);
const number = (value: unknown) => new Intl.NumberFormat("en-ZA").format(Number(value) || 0);
const when = (value: unknown) => typeof value === "string" ? new Date(value).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" }) : "—";

export default function OwnerPosAnalyticsPanel() {
  const [report, setReport] = useState<PosReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account to view POS reporting.");
      const response = await fetch("/api/owner/pos", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Live POS reporting is unavailable.");
      if (body.source !== "live" || !body.summary || !Array.isArray(body.businesses) || !Array.isArray(body.activity)) {
        throw new Error("The POS reporting source returned incomplete data.");
      }
      setReport(body as PosReport);
    } catch (e) {
      setReport(null);
      setError(e instanceof Error ? e.message : "Live POS reporting is unavailable.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const summary = report?.summary ?? {};
  const trend = Array.isArray(summary.salesTrend) ? summary.salesTrend as PosRow[] : [];
  const methods = Array.isArray(summary.paymentMethodDistribution) ? summary.paymentMethodDistribution as PosRow[] : [];
  const maxSales = Math.max(1, ...trend.map(day => Number(day.salesTotal) || 0));

  return <section style={{ display: "grid", gap: 14 }}>
    <div style={{ ...panel, background: "#F5F8FB" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ color: "#087FAE", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>EKHAYA POS · OWNER REPORTING</div>
          <h3 style={{ margin: "5px 0 3px", fontSize: 18 }}>POS business performance</h3>
          <p style={{ ...muted, margin: 0 }}>{report ? "Live data from the separate Ekhaya POS database · refreshed " + when(report.generatedAt) : "Live, signed, read-only reporting from the POS source system."}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {report && <span style={{ color: "#16835D", fontSize: 11, fontWeight: 800 }}>LIVE SOURCE</span>}
          <button type="button" onClick={() => void load()} disabled={refreshing} style={{ border: "1px solid #B8C9D8", borderRadius: 8, padding: "8px 12px", background: "#fff", color: "#10243A", fontWeight: 700 }}>{refreshing ? "Refreshing…" : "Refresh POS data"}</button>
        </div>
      </div>
    </div>

    {loading && <section style={panel} aria-live="polite">Loading live POS reporting…</section>}
    {error && <section style={{ ...panel, borderColor: "#E5B9B9" }} role="alert"><b>POS reporting unavailable</b><p style={{ ...muted, marginBottom: 0 }}>{error}</p></section>}

    {report && <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10 }}>
        {[
          ["Businesses", number(summary.businessCount), number(summary.activeBusinessCount) + " active"],
          ["Active subscriptions", number(summary.activeSubscriptions), number(summary.pastDueSubscriptions) + " past due"],
          ["Sales today", money(summary.salesToday), number(summary.transactionsToday) + " paid transactions"],
          ["Sales this month", money(summary.salesThisMonth), number(summary.transactionsThisMonth) + " paid transactions"],
          ["All-time recorded sales", money(summary.allTimeSales), number(summary.paidTransactionCount) + " paid transactions"],
          ["Products", number(summary.productCount), number(summary.lowStockProductCount) + " low stock · " + number(summary.outOfStockProductCount) + " out of stock"],
          ["Free allowance accounts", number(summary.freeAllowanceBusinesses), number(summary.freePaidRecordsUsed) + " free paid records used"],
          ["Draft / void sales", number(summary.draftTransactions), number(summary.voidTransactions) + " void transactions"],
        ].map(([label, value, detail]) => <article key={label} style={panel}>
          <div style={muted}>{label}</div><div style={{ fontSize: 24, fontWeight: 850, color: "#10243A", margin: "8px 0 4px", overflowWrap: "anywhere" }}>{value}</div><div style={muted}>{detail}</div>
        </article>)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12 }}>
        <article style={panel}>
          <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Sales trend · last 7 days</h4>
          <p style={{ ...muted, margin: "0 0 14px" }}>Paid transactions recorded by POS businesses</p>
          {!trend.length ? <p style={muted}>No sales activity recorded in this period.</p> : trend.map(day => <div key={String(day.day)} style={{ display: "grid", gridTemplateColumns: "92px 1fr auto", alignItems: "center", gap: 9, marginTop: 9, fontSize: 12 }}>
            <span style={muted}>{String(day.day)}</span><div style={{ height: 9, background: "#EDF2F7", borderRadius: 10, overflow: "hidden" }}><div style={{ width: (Number(day.salesTotal || 0) / maxSales * 100) + "%", height: "100%", background: "#078FC4" }} /></div><b>{money(day.salesTotal)}</b>
          </div>)}
        </article>
        <article style={panel}>
          <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Payment method mix</h4>
          <p style={{ ...muted, margin: "0 0 14px" }}>Merchant-recorded customer payments</p>
          {!methods.length ? <p style={muted}>No paid sales are recorded yet.</p> : methods.map(item => <div key={String(item.paymentMethod)} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}>
            <b style={{ textTransform: "uppercase" }}>{String(item.paymentMethod || "Other")}</b><span>{number(item.transactionCount)} sales</span><b>{money(item.salesTotal)}</b>
          </div>)}
        </article>
      </div>

      <section style={{ ...panel, overflowX: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div><h4 style={{ margin: 0, fontSize: 15 }}>POS businesses</h4><p style={{ ...muted, margin: "4px 0 12px" }}>Separate POS merchant records · first 100 returned</p></div>
          <b>{number(report.businessTotal)} registered</b>
        </div>
        {!report.businesses.length ? <p style={muted}>No POS businesses are registered yet.</p> : <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720, fontSize: 12 }}>
          <thead><tr>{["Business","Owner","Subscription","Products","Paid sales","Recorded sales","Registered"].map(label => <th key={label} style={{ textAlign: "left", padding: 9, background: "#10243A", color: "#fff", whiteSpace: "nowrap" }}>{label}</th>)}</tr></thead>
          <tbody>{report.businesses.map(row => <tr key={String(row.id)}>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}><b>{String(row.name)}</b></td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{String(row.ownerName || "—")}<div style={muted}>{String(row.ownerEmail || "")}</div></td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{String(row.subscriptionPlan || "—")} · {String(row.subscriptionStatus || "—")}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{number(row.productCount)}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{number(row.paidTransactionCount)}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{money(row.recordedSales)}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5", whiteSpace: "nowrap" }}>{when(row.registeredAt)}</td>
          </tr>)}</tbody>
        </table>}
      </section>

      <section style={{ ...panel, overflowX: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><h4 style={{ margin: 0, fontSize: 15 }}>Recent POS activity</h4><span style={muted}>{number(report.activityTotal)} events in the last 30 days</span></div>
        {!report.activity.length ? <p style={muted}>No POS activity has been recorded in this period.</p> : <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640, fontSize: 12, marginTop: 10 }}>
          <thead><tr>{["Event","Business","Outcome","Date"].map(label => <th key={label} style={{ textAlign: "left", padding: 9, background: "#10243A", color: "#fff" }}>{label}</th>)}</tr></thead>
          <tbody>{report.activity.slice(0, 20).map((event, index) => <tr key={String(event.id || index)}>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}><b>{String(event.description || event.event_type)}</b><div style={muted}>{String(event.category || "")}</div></td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{String(event.target_name || "—")}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5" }}>{String(event.outcome || "—")}</td>
            <td style={{ padding: 9, borderBottom: "1px solid #EDF1F5", whiteSpace: "nowrap" }}>{when(event.created_at)}</td>
          </tr>)}</tbody>
        </table>}
      </section>
    </>}
  </section>;
}
