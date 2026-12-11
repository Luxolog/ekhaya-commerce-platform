"use client";

import { useCallback, useEffect, useState } from "react";

type Merchant = {
  id: string;
  name: string;
  email: string | null;
  emailVerified: boolean;
  registeredAt: string;
  accountStatus: string;
  lastActivityAt: string | null;
  plan: string;
  subscriptionStatus: string;
  subscriptionPeriodEnd: string | null;
};
type Store = {
  id: string;
  name: string;
  slug: string;
  status: string;
  theme: string;
  createdAt: string;
  updatedAt: string;
  merchantId: string;
  merchantName: string;
  productCount: number;
};
type Subscription = {
  id: string;
  merchantId: string;
  merchantName: string;
  plan: string;
  status: string;
  billingProvider: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  createdAt: string;
};
type Activity = {
  id: string;
  event_type: string;
  event_category: string;
  actor_type: string;
  description: string;
  outcome: string;
  created_at: string;
  merchantName: string;
  storeName: string | null;
};
type Domain = {
  id: string;
  storeId: string;
  storeName: string;
  domain: string;
  verificationStatus: string;
  sslStatus: string;
  createdAt: string;
};
type HubData = {
  generatedAt: string;
  merchants: Merchant[];
  merchantTotal: number;
  merchantCounts: Record<string, number>;
  subscriptionPayments: Record<string, number>;
  stores: Store[];
  subscriptions: Subscription[];
  products: { total: number; storesWithProducts: number };
  orders: { total: number; paid: number; pending: number; failed: number; confirmedRevenueZar: number };
  enquiries: { total: number; byStatus: Record<string, number> };
  domains: Domain[];
  activity: Activity[];
};

const panel: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 18 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };
const headingCell: React.CSSProperties = { textAlign: "left", padding: "11px 10px", background: "#10243A", color: "#fff", whiteSpace: "nowrap" };
const cell: React.CSSProperties = { padding: "11px 10px", borderBottom: "1px solid #EDF1F5", verticalAlign: "top" };
const when = (value?: string | null) => value ? new Date(value).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" }) : "—";
const money = (value: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(value) || 0);
const titleCase = (value: string) => value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function HubOwnerDashboard() {
  const [data, setData] = useState<HubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") ?? "null");
      if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account first.");
      const response = await fetch("/api/owner/hub", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? "Ekhaya Hub data could not be loaded.");
      setData(body as HubData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Ekhaya Hub data could not be loaded.");
      setData(null);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const merchants = data?.merchantCounts ?? {};
  const payments = data?.subscriptionPayments ?? {};
  const storesPublished = data?.stores.filter((store) => store.status === "published").length ?? 0;
  const storesDraft = data?.stores.filter((store) => store.status === "draft").length ?? 0;
  const storesSuspended = data?.stores.filter((store) => store.status === "suspended").length ?? 0;

  return <div style={{ display: "grid", gap: 16 }}>
    <section style={{ ...panel, background: "linear-gradient(120deg,#10243A 0%,#174A68 100%)", color: "#fff", border: 0, padding: 23 }}>
      <div style={{ color: "#7DD3FC", fontSize: 11, fontWeight: 800, letterSpacing: 1.8 }}>EKHAYA HUB · MERCHANT OPERATIONS</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginTop: 9 }}>
        <div><h2 style={{ margin: "0 0 6px", fontSize: 24 }}>Hub owner overview</h2><p style={{ margin: 0, color: "#D5E2ED", fontSize: 13 }}>Read-only oversight of merchants, online stores, products, subscriptions and platform activity.</p></div>
        <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
          <button onClick={() => void load()} disabled={refreshing} style={{ border: "1px solid #8BA9BE", borderRadius: 8, padding: "9px 13px", background: "#fff", color: "#10243A", fontWeight: 700, cursor: refreshing ? "wait" : "pointer" }}>{refreshing ? "Refreshing…" : "Refresh Hub data"}</button>
          <span style={{ color: "#D5E2ED", fontSize: 11 }}>Last refreshed: {when(data?.generatedAt)}</span>
        </div>
      </div>
    </section>

    {error && <section role="alert" style={{ ...panel, borderColor: "#E5B9B9", color: "#8A2E2E" }}>
      <b>Hub connection / access error</b>
      <p style={{ margin: "7px 0 0", fontSize: 13 }}>{error}</p>
      {error.toLowerCase().includes("not been configured") && <p style={{ ...muted, marginBottom: 0 }}>The server-side HUB_SUPABASE_URL and HUB_SUPABASE_SERVICE_ROLE_KEY settings must be configured before this module can read Hub data. No secret belongs in browser code.</p>}
    </section>}

    {loading && <section style={panel}>Loading Ekhaya Hub owner data…</section>}

    {data && <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
        {[
          { label: "Merchants", value: merchants.total ?? data.merchantTotal, detail: (merchants.verified ?? 0) + " email verified", color: "#078FC4" },
          { label: "Online stores", value: data.stores.length, detail: storesPublished + " published · " + storesDraft + " drafts", color: "#16835D" },
          { label: "Products", value: data.products.total, detail: data.products.storesWithProducts + " stores with products", color: "#7657C8" },
          { label: "Subscriptions", value: data.subscriptions.length, detail: "Current merchant subscription records", color: "#C17A24" },
          { label: "Customer enquiries", value: data.enquiries.total, detail: (data.enquiries.byStatus.new ?? 0) + " new enquiries", color: "#087EAC" },
          { label: "Store orders", value: data.orders.total, detail: data.orders.paid + " paid · " + data.orders.pending + " pending", color: "#C17A24" },
          { label: "Store sales", value: money(data.orders.confirmedRevenueZar), detail: data.orders.paid + " paid orders · excluding unpaid orders", color: "#16835D" },
          { label: "Subscription revenue", value: money(payments.confirmedRevenueZar ?? 0), detail: (payments.succeededCount ?? 0) + " successful subscription payments", color: "#7657C8" },
        ].map((item) => <article key={item.label} style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}><span style={muted}>{item.label}</span><span style={{ width: 8, height: 8, borderRadius: 20, background: item.color }} /></div>
          <div style={{ fontSize: 27, fontWeight: 800, margin: "10px 0 5px", overflowWrap: "anywhere" }}>{item.value}</div>
          <div style={muted}>{item.detail}</div>
        </article>)}
      </div>

      <section style={{ ...panel, overflowX: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div><h3 style={{ margin: 0, fontSize: 17 }}>Hub merchants</h3><p style={{ ...muted, margin: "5px 0 12px" }}>Merchant registration, verification, account status and subscription plan.</p></div>
          <span style={muted}>{data.merchantTotal} total merchants</span>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 760 }}>
          <thead><tr>{["Merchant","Email","Verification","Account","Plan","Subscription","Registered","Last activity"].map((label) => <th key={label} style={headingCell}>{label}</th>)}</tr></thead>
          <tbody>{data.merchants?.map((merchant) => <tr key={merchant.id}>
            <td style={cell}><b>{merchant.name}</b></td>
            <td style={cell}>{merchant.email || "—"}</td>
            <td style={cell}><span style={{ color: merchant.emailVerified ? "#16835D" : "#A66B1C", fontWeight: 700 }}>{merchant.emailVerified ? "Verified" : "Unverified"}</span></td>
            <td style={cell}>{titleCase(merchant.accountStatus)}</td>
            <td style={cell}>{titleCase(merchant.plan)}</td>
            <td style={cell}>{titleCase(merchant.subscriptionStatus)}</td>
            <td style={cell}>{when(merchant.registeredAt)}</td>
            <td style={cell}>{when(merchant.lastActivityAt)}</td>
          </tr>)}</tbody>
        </table>
        {!data.merchants?.length && <p style={muted}>No Hub merchants found.</p>}
        {data.merchantTotal > (data.merchants?.length ?? 0) && <p style={muted}>Showing {data.merchants?.length ?? 0} of {data.merchantTotal}. Merchant search and pagination will be added in the next management pass.</p>}
      </section>

      <section style={{ ...panel, overflowX: "auto" }}>
        <div><h3 style={{ margin: 0, fontSize: 17 }}>Online stores</h3><p style={{ ...muted, margin: "5px 0 12px" }}>{storesPublished} published · {storesDraft} drafts · {storesSuspended} suspended</p></div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 650 }}>
          <thead><tr>{["Store","Merchant","URL slug","Status","Products","Theme","Created"].map((label) => <th key={label} style={headingCell}>{label}</th>)}</tr></thead>
          <tbody>{data.stores.map((store) => <tr key={store.id}>
            <td style={cell}><b>{store.name}</b></td><td style={cell}>{store.merchantName}</td><td style={cell}>{store.slug}</td>
            <td style={cell}>{titleCase(store.status)}</td><td style={cell}>{store.productCount}</td><td style={cell}>{titleCase(store.theme)}</td><td style={cell}>{when(store.createdAt)}</td>
          </tr>)}</tbody>
        </table>
        {!data.stores.length && <p style={muted}>No stores have been created yet.</p>}
      </section>

      <section style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 5px", fontSize: 17 }}>Merchant subscriptions</h3>
        <p style={{ ...muted, margin: "0 0 12px" }}>Plan, status, billing provider and subscription period. Payment payloads and credentials are not exposed.</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 620 }}>
          <thead><tr>{["Merchant","Plan","Status","Billing provider","Period ends","Cancel at period end"].map((label) => <th key={label} style={headingCell}>{label}</th>)}</tr></thead>
          <tbody>{data.subscriptions.map((subscription) => <tr key={subscription.id}>
            <td style={cell}>{subscription.merchantName}</td><td style={cell}>{titleCase(subscription.plan)}</td><td style={cell}>{titleCase(subscription.status)}</td>
            <td style={cell}>{subscription.billingProvider || "—"}</td><td style={cell}>{when(subscription.currentPeriodEnd)}</td><td style={cell}>{subscription.cancelAtPeriodEnd ? "Yes" : "No"}</td>
          </tr>)}</tbody>
        </table>
        {!data.subscriptions.length && <p style={muted}>No subscription records found.</p>}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
        <section style={panel}>
          <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>Customer enquiries</h3>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{data.enquiries.total}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {Object.entries(data.enquiries.byStatus).map(([status, count]) => <span key={status} style={{ borderRadius: 8, background: "#F3F6FA", padding: "7px 9px", fontSize: 12 }}>{titleCase(status)}: <b>{count}</b></span>)}
          </div>
          <p style={{ ...muted, marginBottom: 0 }}>Customer names, email addresses and enquiry message contents are deliberately excluded from this overview.</p>
        </section>
        <section style={panel}>
          <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>Custom domains</h3>
          {data.domains.length ? data.domains.map((domain) => <div key={domain.id} style={{ padding: "9px 0", borderTop: "1px solid #EDF1F5" }}>
            <b style={{ fontSize: 13 }}>{domain.domain}</b><div style={muted}>{domain.storeName} · DNS: {titleCase(domain.verificationStatus)} · SSL: {titleCase(domain.sslStatus)}</div>
          </div>) : <p style={muted}>No custom domains registered yet.</p>}
        </section>
      </div>

      <section style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 5px", fontSize: 17 }}>Hub activity feed</h3>
        <p style={{ ...muted, margin: "0 0 12px" }}>New merchant, store, product, domain, subscription and enquiry events captured by the Hub database.</p>
        {data.activity.length ? data.activity.map((event) => <div key={event.id} style={{ display: "flex", justifyContent: "space-between", gap: 14, padding: "11px 0", borderTop: "1px solid #EDF1F5" }}>
          <div style={{ minWidth: 0 }}><b style={{ fontSize: 13 }}>{event.description}</b><div style={muted}>{titleCase(event.event_category)} · {event.merchantName}{event.storeName ? " · " + event.storeName : ""}</div></div>
          <div style={{ flexShrink: 0, textAlign: "right" }}><span style={{ color: event.outcome === "success" ? "#16835D" : "#A12B2B", fontWeight: 700, fontSize: 11 }}>{titleCase(event.outcome)}</span><div style={muted}>{when(event.created_at)}</div></div>
        </div>) : <p style={muted}>No Hub activity events have been recorded yet. New activity will appear here as merchants use the platform.</p>}
      </section>
    </>}
  </div>;
}
