"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Property = {
  id: string;
  public_key: string;
  property_kind: string;
  display_name: string;
  canonical_url: string;
  tracking_status: string;
  consent_required: boolean;
  created_at: string;
};
type Report = {
  visitors: number;
  new_visitors: number;
  page_views: number;
  returning_visitors: number;
  sessions: number;
  service_clicks: number;
  registrations: number | null;
  merchant_activations: number | null;
  paying_customers: number | null;
  services: Record<string, number>;
  sources: Record<string, number>;
  devices: Record<string, number>;
  geography?: { countries: { name: string; visits: number }[]; regions: { name: string; visits: number }[]; cities: { name: string; visits: number }[] };
  campaigns?: { source: string; medium: string; campaign: string; visits: number }[];
  referrers?: { host: string; visits: number }[];
  top_pages: { path: string; title: string | null; views: number }[];
  daily_trend: { date: string; views: number }[];
  tracking_status: string;
  sampled_events: number;
  capped: boolean;
  generated_at: string;
  properties: Property[];
  property: Property | null;
  property_scope: string;
};
const ranges = [{ key: "today", label: "Today" }, { key: "7d", label: "7 days" }, { key: "30d", label: "30 days" }, { key: "mtd", label: "Month to date" }] as const;
const serviceLabels: Record<string, string> = { ekhaya_hub: "Ekhaya Hub", ekhaya_pos: "Ekhaya POS", price_checker: "Price Checker", digital_solutions: "Digital Solutions", other: "Other services" };
const sourceLabel = (key: string) => ({ direct: "Direct visits", referral: "Other referrals", google: "Google / search", facebook: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp" } as Record<string, string>)[key.toLowerCase()] || key;
const number = (value?: number | null) => value == null ? "—" : new Intl.NumberFormat("en-ZA").format(value);
const card: React.CSSProperties = { background: "#F5F8FB", border: "1px solid #E6EDF3", borderRadius: 10, padding: 14 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };
export default function OwnerAnalyticsPanel() {
  const [range, setRange] = useState<(typeof ranges)[number]["key"]>("7d");
  const [propertyId, setPropertyId] = useState("all");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Owner sign-in is required.");
      const query = new URLSearchParams({ range, scope: propertyId === "legacy" ? "legacy" : "all" });
      if (propertyId && propertyId !== "all" && propertyId !== "legacy") query.set("propertyId", propertyId);
      const response = await fetch("/api/owner/analytics?" + query.toString(), {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Analytics report could not be loaded.");
      setReport(body as Report);
    } catch (cause) {
      setReport(null);
      setError(cause instanceof Error ? cause.message : "Analytics report could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [range, propertyId]);

  useEffect(() => { void load(); }, [load]);

  const properties = report?.properties ?? [];
  const selectedProperty = useMemo(() => propertyId === "all" || propertyId === "legacy" ? null : properties.find(property => property.id === propertyId) ?? null, [properties, propertyId]);
  const trackingSnippet = selectedProperty ? `<script src="https://ekhayatech.co.za/ekhaya-analytics.js" data-property-key="${selectedProperty.public_key}" defer></script>` : "";
  const maxViews = Math.max(1, ...(report?.daily_trend ?? []).map(day => day.views));
  const metrics = [
    ["Website visitors", report?.visitors, "Unique opted-in visitors"],
    ["New visitors", report?.new_visitors, "First-time visitors in this period"],
    ["Returning visitors", report?.returning_visitors, "Visitors with multiple sessions"],
    ["Page views", report?.page_views, "Consent-based page visits"],
    ["Sessions", report?.sessions, "Recorded browsing sessions"],
    ["Service clicks", report?.service_clicks, "Clicks on tracked service links"],
  ] as const;

  return <section style={{ background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 20, display: "grid", gap: 16 }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div>
        <div style={{ color: "#078FC4", fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>MARKETING INTELLIGENCE</div>
        <h3 style={{ margin: "5px 0 0", fontSize: 19 }}>Website visitors & service interest</h3>
        <p style={{ ...muted, margin: "5px 0 0" }}>Consent-based first-party analytics, separated by website or store property.</p>
      </div>
      <span style={{ borderRadius: 20, background: report ? "#E7F7EF" : "#FFF4E5", color: report ? "#16835D" : "#9A5B08", padding: "7px 11px", fontSize: 11, fontWeight: 800 }}>{report ? "REPORT CONNECTED" : error.toLowerCase().includes("configured") ? "CONFIGURATION REQUIRED" : "AWAITING DATA"}</span>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "minmax(220px,1.5fr) minmax(180px,1fr)", gap: 10 }}>
      <label style={{ display: "grid", gap: 6, color: "#334A60", fontSize: 12, fontWeight: 700 }}>
        Analytics property
        <select value={propertyId} onChange={event => setPropertyId(event.target.value)} style={{ minHeight: 40, padding: "8px 10px", border: "1px solid #DDE6EF", borderRadius: 7, background: "#fff", color: "#10243A" }}>
          <option value="all">All Ekhaya websites & stores · combined</option>
          <option value="legacy">Main website · legacy events only</option>
          {properties.map(property => <option key={property.id} value={property.id}>{property.display_name} · {property.property_kind.replaceAll("_", " ")}</option>)}
        </select>
      </label>
      <div style={{ display: "flex", alignItems: "end", gap: 7, flexWrap: "wrap" }}>
        {ranges.map(item => <button key={item.key} onClick={() => setRange(item.key)} aria-pressed={range === item.key} style={{ border: range === item.key ? "1px solid #078FC4" : "1px solid #DDE6EF", background: range === item.key ? "#EAF7FC" : "#fff", color: "#10243A", borderRadius: 7, padding: "8px 11px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{item.label}</button>)}
        <button onClick={() => void load()} disabled={loading} style={{ marginLeft: "auto", border: "1px solid #DDE6EF", background: "#fff", color: "#087FAE", borderRadius: 7, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{loading ? "Refreshing…" : "Refresh"}</button>
      </div>
    </div>

    {selectedProperty && <div style={{ border: "1px solid #DDE6EF", borderRadius: 9, padding: 12 }}>
      <b style={{ fontSize: 13 }}>{selectedProperty.display_name}</b>
      <p style={{ ...muted, margin: "4px 0" }}>{selectedProperty.canonical_url}</p>
      <span style={{ ...muted, textTransform: "capitalize" }}>Tracking: {selectedProperty.tracking_status.replaceAll("_", " ")} · Consent required: {selectedProperty.consent_required ? "Yes" : "No"}</span>
      <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #EDF1F5" }}>
        {selectedProperty.tracking_status === "not_installed" ? <p style={{ ...muted, marginBottom: 0 }}>Tracking is disabled until the website owner completes DNS ownership verification. The prospect workspace provides the verification record and installation instructions.</p> : <>
          <b style={{ fontSize: 12 }}>Tracking installation snippet</b>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "#F5F8FB", borderRadius: 7, padding: 10, fontSize: 11 }}>{trackingSnippet}</pre>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(trackingSnippet).then(() => setCopied(true)); }} style={{ border: "1px solid #DDE6EF", background: "#fff", borderRadius: 7, padding: "8px 11px", fontSize: 12, fontWeight: 700 }}>{copied ? "Copied" : "Copy tracking script"}</button>
          <p style={{ ...muted, marginBottom: 0 }}>Install on the registered website origin. Call window.EkhayaAnalyticsConsent.grant() only after visitor consent, and revoke() if consent is withdrawn.</p>
        </>}
      </div>
    </div>}
    {error && <div role="alert" style={{ background: "#FFF4E5", border: "1px solid #F2D5A8", color: "#85520D", padding: 12, borderRadius: 8, fontSize: 13 }}>{error}</div>}

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 10 }}>
      {metrics.map(([label, value, detail]) => <article key={label} style={card}>
        <div style={muted}>{label}</div><div style={{ fontSize: 27, fontWeight: 800, margin: "8px 0 3px", color: "#10243A" }}>{loading ? "…" : number(value)}</div><div style={muted}>{detail}</div>
      </article>)}
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Daily page views</h4>
        {(report?.daily_trend ?? []).map(day => <div key={day.date} style={{ display: "grid", gridTemplateColumns: "82px 1fr 36px", alignItems: "center", gap: 8, padding: "7px 0", fontSize: 11 }}>
          <span style={muted}>{day.date}</span><div style={{ height: 8, borderRadius: 10, background: "#EDF2F7", overflow: "hidden" }}><div style={{ width: (day.views / maxViews * 100) + "%", height: "100%", background: "#078FC4" }} /></div><b>{number(day.views)}</b>
        </div>)}
        {!loading && !report?.daily_trend.length && <p style={muted}>No page views recorded for this period.</p>}
      </div>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Service interest</h4>
        {Object.entries(serviceLabels).map(([key, label]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span>{label}</span><b>{loading ? "…" : number(report?.services?.[key]) + " clicks"}</b></div>)}
      </div>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Traffic sources</h4>
        {Object.entries(report?.sources ?? {}).sort((a,b) => b[1] - a[1]).map(([key,value]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span>{sourceLabel(key)}</span><b>{number(value)} visits</b></div>)}
        {!loading && !Object.keys(report?.sources ?? {}).length && <p style={muted}>No attributed traffic yet.</p>}
      </div>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Device types</h4>
        {Object.entries(report?.devices ?? {}).map(([key,value]) => <div key={key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span style={{ textTransform: "capitalize" }}>{key}</span><b>{number(value)}</b></div>)}
        {!loading && !Object.keys(report?.devices ?? {}).length && <p style={muted}>No device data yet.</p>}
      </div>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Visitor locations</h4>
        {(["countries","regions","cities"] as const).map((kind) => <div key={kind} style={{ marginTop: 10 }}>
          <b style={{ fontSize: 12, textTransform: "capitalize" }}>{kind}</b>
          {((report?.geography?.[kind] ?? [])).slice(0,8).map(item => <div key={item.name} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid #EDF1F5", fontSize: 12 }}><span>{item.name}</span><b>{number(item.visits)}</b></div>)}
          {!loading && !(report?.geography?.[kind]?.length) && <p style={muted}>No location data recorded yet.</p>}
        </div>)}
        <p style={{ ...muted, marginBottom: 0 }}>Approximate hosting-edge location only. No IP addresses are stored.</p>
      </div>
      <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Social & campaign performance</h4>
        {(report?.campaigns ?? []).map((item, index) => <div key={item.source + item.medium + item.campaign + index} style={{ padding: "8px 0", borderTop: "1px solid #EDF1F5", fontSize: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><b>{item.source}</b><b>{number(item.visits)} visits</b></div>
          <div style={muted}>{item.medium} · {item.campaign}</div>
        </div>)}
        {!loading && !(report?.campaigns?.length) && <p style={muted}>No tagged campaigns yet. Use UTM links on social posts and WhatsApp campaigns.</p>}
        <h4 style={{ margin: "14px 0 8px", fontSize: 13 }}>Referring websites</h4>
        {(report?.referrers ?? []).slice(0,8).map(item => <div key={item.host} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "5px 0", fontSize: 12 }}><span>{item.host}</span><b>{number(item.visits)}</b></div>)}
        <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: "#FFF7E8", color: "#80551B", fontSize: 11 }}>
          Age groups are not inferred from browsing data. They require an optional, clearly disclosed visitor survey and will remain unavailable until that is implemented.
        </div>
      </div>
    </div>

    <div style={{ border: "1px solid #DDE6EF", borderRadius: 10, padding: 15, overflowX: "auto" }}>
      <h4 style={{ margin: "0 0 10px", fontSize: 14 }}>Most visited pages</h4>
      {!report?.top_pages.length && !loading ? <p style={muted}>No page data for this property and period.</p> : <table style={{ width: "100%", minWidth: 420, borderCollapse: "collapse", fontSize: 12 }}>
        <thead><tr>{["Page","Views"].map(label => <th key={label} style={{ textAlign: "left", padding: 8, background: "#10243A", color: "#fff" }}>{label}</th>)}</tr></thead>
        <tbody>{(report?.top_pages ?? []).map(page => <tr key={page.path}><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5" }}><b>{page.title || page.path}</b><div style={muted}>{page.path}</div></td><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5" }}>{number(page.views)}</td></tr>)}</tbody>
      </table>}
    </div>

    <p style={muted}>Report generated {report?.generated_at ? new Date(report.generated_at).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" }) : "—"} · {number(report?.sampled_events)} sampled events{report?.capped ? " · result cap reached; refine the date range" : ""}</p>
  </section>;
}
