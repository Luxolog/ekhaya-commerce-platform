"use client";

import { type CSSProperties, useCallback, useEffect, useState } from "react";

type Row = Record<string, string | number | boolean | null>;
type Report = {
  customers: Row;
  subscriptions: Row;
  billing: Row;
  plans: Row[];
  modules: Row[];
  prospects: Row;
  generatedAt: string;
};

const panel: CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 12, padding: 16 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };
const number = (value: unknown) => new Intl.NumberFormat("en-ZA").format(Number(value) || 0);
const money = (value: unknown) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(value) || 0);

export default function OwnerElevatePanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Owner sign-in is required.");
      const response = await fetch("/api/owner/elevate", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Elevate reporting is unavailable.");
      setReport(body as Report);
    } catch (cause) {
      setReport(null);
      setError(cause instanceof Error ? cause.message : "Elevate reporting is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const customers = report?.customers ?? {};
  const subscriptions = report?.subscriptions ?? {};
  const prospects = report?.prospects ?? {};
  const metrics = [
    ["Registered Elevate accounts", customers.total, "Accounts with a trusted Elevate role"],
    ["Email verified", customers.verified, "Verified Elevate accounts"],
    ["Awaiting verification", customers.unverified, "Accounts not yet email verified"],
    ["New today", customers.new_today, "New registrations · South African time"],
    ["New this week", customers.new_7d, "Last 7 days"],
    ["Business profiles", customers.business_profiles, "Profiles completed in Elevate"],
    ["Active subscriptions", subscriptions.active, "Paid/active Elevate subscriptions"],
    ["Monthly recurring revenue", money(subscriptions.active_monthly_revenue_zar), "Active subscription value · not cash collected"],
    ["Active prospects", prospects.active_pipeline, "Open prospect pipeline"],
    ["Converted prospects", prospects.converted, "Prospects marked converted"],
  ] as const;

  return <section style={{ display: "grid", gap: 14 }}>
    <div style={{ ...panel, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div>
        <div style={{ color: "#078FC4", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>EKHAYA ELEVATE · OWNER OVERSIGHT</div>
        <h2 style={{ margin: "5px 0 3px", fontSize: 19 }}>Customers, prospects & subscriptions</h2>
        <p style={{ ...muted, margin: 0 }}>Read-only Elevate account, prospect, module and subscription reporting. Hub, POS and Price Checker entitlements remain separate.</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={loading} style={{ border: "1px solid #B8C9D8", borderRadius: 8, padding: "8px 12px", background: "#fff", color: "#10243A", fontWeight: 700 }}>{loading ? "Refreshing…" : "Refresh Elevate data"}</button>
    </div>

    {loading && <section style={panel}>Loading Elevate reporting…</section>}
    {error && <section role="alert" style={{ ...panel, borderColor: "#E5B9B9", color: "#8A2E2E" }}>
      <b>Elevate reporting unavailable</b>
      <p style={{ ...muted, marginBottom: 0 }}>{error}</p>
    </section>}

    {report && <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10 }}>
        {metrics.map(([label, value, detail]) => <article key={label} style={panel}>
          <div style={muted}>{label}</div>
          <div style={{ fontSize: 23, fontWeight: 850, color: "#10243A", margin: "8px 0 4px", overflowWrap: "anywhere" }}>{value == null ? "—" : value}</div>
          <div style={muted}>{detail}</div>
        </article>)}
      </div>

      {customers.directory_truncated === true && <p role="status" style={{ ...muted, ...panel }}>The auth directory reached its safety page limit; account totals may be incomplete.</p>}

      <div style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Subscriptions by package and status</h3>
        {!report.plans.length ? <p style={muted}>No Elevate subscriptions recorded.</p> : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Package", "Status", "Subscriptions", "Monthly amount"].map(x => <th key={x} style={{ textAlign: "left", padding: 10, background: "#10243A", color: "#fff" }}>{x}</th>)}</tr></thead>
          <tbody>{report.plans.map((row, i) => <tr key={String(row.package_type) + String(row.status) + i}>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{row.package_type}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{row.status}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{number(row.subscriptions)}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{money(row.monthly_amount_zar)}</td>
          </tr>)}</tbody>
        </table>}
      </div>

      <div style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Elevate modules</h3>
        {!report.modules.length ? <p style={muted}>The module catalogue is not available.</p> : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Module", "Monthly price", "Included in Complete", "Availability"].map(x => <th key={x} style={{ textAlign: "left", padding: 10, background: "#10243A", color: "#fff" }}>{x}</th>)}</tr></thead>
          <tbody>{report.modules.map(row => <tr key={String(row.module_code)}>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{row.display_name}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{money(row.monthly_price_zar)}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{row.included_in_complete ? "Yes" : "No"}</td>
            <td style={{ padding: 10, borderBottom: "1px solid #EDF1F5" }}>{row.is_available ? "Available" : "Retired"}</td>
          </tr>)}</tbody>
        </table>}
      </div>

      <p style={muted}>Payment reporting is not yet available because Elevate payment callbacks have not been connected. Last refreshed: {new Date(report.generatedAt).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" })}</p>
    </>}
  </section>;
}
