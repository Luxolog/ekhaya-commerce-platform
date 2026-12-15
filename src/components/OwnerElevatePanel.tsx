"use client";

import { type CSSProperties, useCallback, useEffect, useState } from "react";

type Row = Record<string, string | number | boolean | null>;
type Prospect = { id: string; name: string; email: string | null; contact_person: string | null; website_url: string | null; stage: string };
type Conversion = { id?: string; source_prospect_id?: string; status?: string; failure_code?: string | null; matched_auth_user_id?: string | null; provisioned_store_id?: string | null };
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
const cell: CSSProperties = { padding: "11px 9px", borderBottom: "1px solid #EDF1F5", verticalAlign: "top" };

function conversionNextStep(conversion?: Conversion) {
  switch (conversion?.status) {
    case "awaiting_signup":
      return <>Merchant must <a href="https://hub.ekhayatech.co.za/signup" target="_blank" rel="noreferrer">create a Hub account</a> using the same email address, verify it, then retry this handoff.</>;
    case "awaiting_email_verification":
      return "Merchant must verify the email address on their existing Hub account, then retry this handoff.";
    case "awaiting_subscription":
      return "Merchant must activate an eligible Hub subscription and have an available store slot, then retry this handoff.";
    case "provisioned":
      return "Hub created a draft store. The merchant must complete the store setup checklist before publishing.";
    case "received":
    case "identity_matched":
    case "ready_to_provision":
      return "Hub has recorded the request. Retry the handoff to advance the verified account and subscription checks.";
    case "rejected":
    case "failed":
      return "Hub rejected this conversion. Review the failure reason and resolve it before retrying.";
    default:
      return "This prospect has not been handed to Hub yet.";
  }
}

export default function OwnerElevatePanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [conversions, setConversions] = useState<Record<string, Conversion>>({});
  const [hubStatusAvailable, setHubStatusAvailable] = useState(false);
  const [conversionBusy, setConversionBusy] = useState("");
  const [conversionError, setConversionError] = useState("");
  const [conversionNotice, setConversionNotice] = useState("");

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

      try {
        const conversionResponse = await fetch("/api/owner/elevate-conversions", {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        });
        const conversionBody = await conversionResponse.json().catch(() => ({}));
        if (!conversionResponse.ok) throw new Error(conversionBody.error || "Prospect conversion is unavailable.");
        setProspects(Array.isArray(conversionBody.prospects) ? conversionBody.prospects : []);
        setHubStatusAvailable(conversionBody.hubStatusAvailable === true);
        const mapped: Record<string, Conversion> = {};
        for (const item of (Array.isArray(conversionBody.conversions) ? conversionBody.conversions : []) as Conversion[]) {
          if (item.source_prospect_id) mapped[item.source_prospect_id] = item;
        }
        setConversions(mapped);
        setConversionError("");
      } catch (cause) {
        setProspects([]);
        setConversions({});
        setHubStatusAvailable(false);
        setConversionError(cause instanceof Error ? cause.message : "Prospect conversion is unavailable.");
      }
    } catch (cause) {
      setReport(null);
      setError(cause instanceof Error ? cause.message : "Elevate reporting is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function convertProspect(prospectId: string) {
    setConversionBusy(prospectId);
    setConversionError("");
    setConversionNotice("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Owner sign-in is required.");
      const response = await fetch("/api/owner/elevate-conversions", {
        method: "POST",
        headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
        body: JSON.stringify({ prospectId }),
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Hub conversion request failed.");
      if (body.conversion) setConversions(previous => ({ ...previous, [prospectId]: body.conversion }));
      setConversionNotice("Hub handoff status: " + (body.conversion?.status || "received") + "." +
        (body.crmSync === "pending_retry" ? " Hub provisioning succeeded; Elevate CRM still needs synchronization. Retry to reconcile." :
         body.crmSync === "synced" ? " Elevate CRM is now marked converted." : ""));
    } catch (cause) {
      setConversionError(cause instanceof Error ? cause.message : "Hub conversion request failed.");
    } finally {
      setConversionBusy("");
    }
  }

  const customers = report?.customers ?? {};
  const subscriptions = report?.subscriptions ?? {};
  const prospectSummary = report?.prospects ?? {};
  const metrics = [
    ["Registered Elevate accounts", customers.total, "Accounts with a trusted Elevate role"],
    ["Email verified", customers.verified, "Verified Elevate accounts"],
    ["Awaiting verification", customers.unverified, "Accounts not yet email verified"],
    ["New today", customers.new_today, "New registrations · South African time"],
    ["New this week", customers.new_7d, "Last 7 days"],
    ["Business profiles", customers.business_profiles, "Profiles completed in Elevate"],
    ["Active subscriptions", subscriptions.active, "Paid/active Elevate subscriptions"],
    ["Monthly recurring revenue", money(subscriptions.active_monthly_revenue_zar), "Active subscription value · not cash collected"],
    ["Active prospects", prospectSummary.active_pipeline, "Open prospect pipeline"],
    ["Converted prospects", prospectSummary.converted, "Prospects marked converted"],
  ] as const;

  return <section style={{ display: "grid", gap: 14 }}>
    <div style={{ ...panel, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div>
        <div style={{ color: "#078FC4", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>EKHAYA ELEVATE · OWNER OVERSIGHT</div>
        <h2 style={{ margin: "5px 0 3px", fontSize: 19 }}>Customers, prospects & subscriptions</h2>
        <p style={{ ...muted, margin: 0 }}>Read-only account, prospect, module and subscription reporting, with owner-authorized handoff into the existing Hub merchant flow.</p>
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
            <td style={cell}>{row.package_type}</td><td style={cell}>{row.status}</td><td style={cell}>{number(row.subscriptions)}</td><td style={cell}>{money(row.monthly_amount_zar)}</td>
          </tr>)}</tbody>
        </table>}
      </div>

      <div style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Elevate modules</h3>
        {!report.modules.length ? <p style={muted}>The module catalogue is not available.</p> : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Module", "Monthly price", "Included in Complete", "Availability"].map(x => <th key={x} style={{ textAlign: "left", padding: 10, background: "#10243A", color: "#fff" }}>{x}</th>)}</tr></thead>
          <tbody>{report.modules.map(row => <tr key={String(row.module_code)}>
            <td style={cell}>{row.display_name}</td><td style={cell}>{money(row.monthly_price_zar)}</td><td style={cell}>{row.included_in_complete ? "Yes" : "No"}</td><td style={cell}>{row.is_available ? "Available" : "Retired"}</td>
          </tr>)}</tbody>
        </table>}
      </div>

      <div style={{ ...panel, overflowX: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div><h3 style={{ margin: 0, fontSize: 16 }}>Convert Elevate prospects to Hub merchants</h3><p style={{ ...muted, margin: "5px 0 0" }}>Uses the existing Hub signup, email verification, subscription and store-setup requirements. It does not create passwords or bypass payment.</p></div>
          <span style={{ ...muted }}>{hubStatusAvailable ? "Hub status connected" : "Hub status unavailable"}</span>
        </div>
        {conversionError && <p role="alert" style={{ color: "#8A2E2E", background: "#FFF1F0", padding: 10, borderRadius: 8 }}>{conversionError}</p>}
        {conversionNotice && <p role="status" style={{ color: "#17643C", background: "#EAF7F0", padding: 10, borderRadius: 8 }}>{conversionNotice}</p>}
        {!prospects.length ? <p style={muted}>No active prospects are available to convert.</p> : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 760 }}>
          <thead><tr>{["Business / contact", "Email", "CRM stage", "Hub status / next step", "Action"].map(x => <th key={x} style={{ textAlign: "left", padding: 10, background: "#10243A", color: "#fff" }}>{x}</th>)}</tr></thead>
          <tbody>{prospects.map(prospect => {
            const conversion = conversions[prospect.id];
            return <tr key={prospect.id}>
              <td style={cell}><strong>{prospect.name}</strong><div style={muted}>{prospect.contact_person || "Contact not recorded"}</div></td>
              <td style={cell}>{prospect.email || "Not supplied"}</td>
              <td style={cell}>{(prospect.stage || "new_lead").replaceAll("_", " ")}</td>
              <td style={cell}><strong>{conversion?.status?.replaceAll("_", " ") || (hubStatusAvailable ? "Not yet handed off" : "Unavailable")}</strong><div style={{ ...muted, marginTop: 4 }}>{conversionNextStep(conversion)}</div>{conversion?.failure_code && <div style={{ color: "#9A641B", marginTop: 4 }}>{conversion.failure_code.replaceAll("_", " ")}</div>}{conversion?.provisioned_store_id && <div style={{ color: "#17643C", marginTop: 4 }}>Hub draft store provisioned</div>}</td>
              <td style={cell}><button type="button" disabled={!hubStatusAvailable || !!conversionBusy} onClick={() => void convertProspect(prospect.id)} style={{ border: 0, borderRadius: 7, padding: "9px 12px", background: "#10243A", color: "#fff", fontWeight: 700, cursor: "pointer", opacity: !hubStatusAvailable || !!conversionBusy ? 0.5 : 1 }}>{conversionBusy === prospect.id ? "Sending…" : conversion ? "Retry handoff" : "Send to Hub"}</button></td>
            </tr>;
          })}</tbody>
        </table>}
      </div>

      <p style={muted}>Payment reporting remains unavailable until Elevate payment callbacks are connected. Last refreshed: {new Date(report.generatedAt).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" })}</p>
    </>}
  </section>;
}
