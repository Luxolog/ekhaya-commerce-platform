"use client";

import { useCallback, useEffect, useState } from "react";
import OwnerPosAnalyticsPanel from "@/components/OwnerPosAnalyticsPanel";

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
type Plan = { code: string; name: string; monthly_price_zar: number };
type SubscriptionAction = { id: string; actor_user_id: string; target_id: string; reason: string; previous_state: Record<string, unknown>; new_state: Record<string, unknown>; outcome: string; created_at: string; completed_at: string | null };
type HubData = {
  generatedAt: string;
  merchants: Merchant[];
  merchantTotal: number;
  merchantCounts: Record<string, number>;
  subscriptionPayments: Record<string, number>;
  stores: Store[];
  subscriptions: Subscription[];
  plans: Plan[];
  subscriptionActions: SubscriptionAction[];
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
  const [editingSubscriptionId, setEditingSubscriptionId] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editCancelAtPeriodEnd, setEditCancelAtPeriodEnd] = useState(false);
  const [editReason, setEditReason] = useState("");
  const [savingSubscription, setSavingSubscription] = useState(false);
  const [subscriptionMessage, setSubscriptionMessage] = useState("");

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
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
    <OwnerPosAnalyticsPanel />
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
        <p style={{ ...muted, margin: "0 0 12px" }}>Owner can override a merchant plan or subscription status. Every change requires a reason and is permanently recorded in the admin audit trail.</p>
        {subscriptionMessage.startsWith("Subscription updated") && <p role="status" style={{ color: "#16835D", fontSize: 13, fontWeight: 700 }}>{subscriptionMessage}</p>}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
          <thead><tr>{["Merchant","Plan","Status","Billing provider","Period ends","Cancel at period end","Owner action"].map((label) => <th key={label} style={headingCell}>{label}</th>)}</tr></thead>
          <tbody>{data.subscriptions.map((subscription) => <tr key={subscription.id}>
            <td style={cell}>{subscription.merchantName}</td><td style={cell}>{titleCase(subscription.plan)}</td><td style={cell}>{titleCase(subscription.status)}</td>
            <td style={cell}>{subscription.billingProvider || "—"}</td><td style={cell}>{when(subscription.currentPeriodEnd)}</td><td style={cell}>{subscription.cancelAtPeriodEnd ? "Yes" : "No"}</td>
            <td style={cell}><button type="button" onClick={() => { setEditingSubscriptionId(subscription.id); setEditPlan(subscription.plan); setEditStatus(subscription.status); setEditCancelAtPeriodEnd(subscription.cancelAtPeriodEnd); setEditReason(""); setSubscriptionMessage(""); }} style={{ border: "1px solid #B8C9D8", borderRadius: 7, background: "#F4F8FB", color: "#10243A", padding: "7px 10px", fontWeight: 700, cursor: "pointer" }}>Change subscription</button></td>
          </tr>)}</tbody>
        </table>
        {!data.subscriptions.length && <p style={muted}>No subscription records found.</p>}
        {editingSubscriptionId && (() => {
          const selected = data.subscriptions.find((item) => item.id === editingSubscriptionId);
          if (!selected) return null;
          return <div style={{ marginTop: 16, padding: 16, border: "1px solid #C7D8E6", borderRadius: 12, background: "#F7FAFC", display: "grid", gap: 12, maxWidth: 760 }}>
            <div><b style={{ color: "#10243A" }}>Override subscription · {selected.merchantName}</b><p style={{ ...muted, margin: "4px 0 0" }}>The billing provider and external payment references will not be changed. This updates the Hub entitlement record only.</p></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
              <label style={{ display: "grid", gap: 5, fontSize: 12, fontWeight: 700, color: "#334B60" }}>Subscription plan
                <select value={editPlan} onChange={(event) => setEditPlan(event.target.value)} style={{ padding: 10, border: "1px solid #C7D4DF", borderRadius: 7, background: "#fff" }}>
                  {data.plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name} · {money(Number(plan.monthly_price_zar))}/month</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: 5, fontSize: 12, fontWeight: 700, color: "#334B60" }}>Subscription status
                <select value={editStatus} onChange={(event) => setEditStatus(event.target.value)} style={{ padding: 10, border: "1px solid #C7D4DF", borderRadius: 7, background: "#fff" }}>
                  {["pending","trialing","active","past_due","cancelled","expired"].map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                </select>
              </label>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13, color: "#334B60" }}>
              <input type="checkbox" checked={editCancelAtPeriodEnd} onChange={(event) => setEditCancelAtPeriodEnd(event.target.checked)} /> Cancel at the end of the current subscription period
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, fontWeight: 700, color: "#334B60" }}>Reason for this change <span style={{ color: "#A12B2B" }}>Required · minimum 10 characters</span>
              <textarea value={editReason} onChange={(event) => setEditReason(event.target.value)} rows={3} maxLength={1000} placeholder="Explain why this subscription is being changed…" style={{ resize: "vertical", padding: 10, border: "1px solid #C7D4DF", borderRadius: 7, font: "inherit", background: "#fff" }} />
              <span style={{ ...muted, fontWeight: 400 }}>{editReason.trim().length}/1000 characters</span>
            </label>
            {subscriptionMessage && <p role="alert" style={{ margin: 0, color: "#8A2E2E", fontSize: 13 }}>{subscriptionMessage}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" disabled={savingSubscription || editReason.trim().length < 10} onClick={async () => {
                setSavingSubscription(true); setSubscriptionMessage("");
                try {
                  const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
                  if (!session?.access_token) throw new Error("Your owner session has expired. Sign in again.");
                  const response = await fetch("/api/owner/hub", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
                    body: JSON.stringify({
                      subscriptionId: selected.id,
                      planCode: editPlan,
                      status: editStatus,
                      cancelAtPeriodEnd: editCancelAtPeriodEnd,
                      reason: editReason.trim(),
                      requestId: crypto.randomUUID(),
                      nonce: crypto.randomUUID() + crypto.randomUUID(),
                    }),
                  });
                  const body = await response.json().catch(() => ({}));
                  if (!response.ok) throw new Error(body.error ?? "Subscription change failed.");
                  setEditingSubscriptionId(null); setEditReason(""); setSubscriptionMessage("Subscription updated and audit record saved.");
                  await load();
                } catch (saveError) {
                  setSubscriptionMessage(saveError instanceof Error ? saveError.message : "Subscription change failed.");
                } finally { setSavingSubscription(false); }
              }} style={{ border: 0, borderRadius: 7, background: "#0E7490", color: "#fff", padding: "10px 14px", fontWeight: 700, cursor: savingSubscription ? "wait" : "pointer", opacity: savingSubscription || editReason.trim().length < 10 ? 0.55 : 1 }}>{savingSubscription ? "Saving…" : "Save subscription change"}</button>
              <button type="button" disabled={savingSubscription} onClick={() => setEditingSubscriptionId(null)} style={{ border: "1px solid #B8C9D8", borderRadius: 7, background: "#fff", color: "#334B60", padding: "10px 14px", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            </div>
          </div>;
        })()}
      </section>

      <section style={{ ...panel, overflowX: "auto" }}>
        <h3 style={{ margin: "0 0 5px", fontSize: 17 }}>Subscription change audit trail</h3>
        <p style={{ ...muted, margin: "0 0 12px" }}>Records the owner identity, previous and new entitlement, timestamp and mandatory reason for each override.</p>
        {data.subscriptionActions.length ? <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
          <thead><tr>{["Date","Owner ID","Subscription","Previous plan/status","New plan/status","Reason","Outcome"].map((label) => <th key={label} style={headingCell}>{label}</th>)}</tr></thead>
          <tbody>{data.subscriptionActions.map((action) => <tr key={action.id}>
            <td style={cell}>{when(action.created_at)}</td><td style={cell}>{action.actor_user_id}</td><td style={cell}>{action.target_id}</td>
            <td style={cell}>{String(action.previous_state.planCode ?? "—")} / {titleCase(String(action.previous_state.status ?? "—"))}</td>
            <td style={cell}>{String(action.new_state.planCode ?? "—")} / {titleCase(String(action.new_state.status ?? "—"))}</td>
            <td style={{ ...cell, minWidth: 220, whiteSpace: "normal" }}>{action.reason}</td><td style={cell}>{titleCase(action.outcome)}</td>
          </tr>)}</tbody>
        </table> : <p style={muted}>No owner subscription overrides have been recorded yet.</p>}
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
