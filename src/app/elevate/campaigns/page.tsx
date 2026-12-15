"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Campaign = { id: string; campaign_name: string; objective: string; channel: string; status: string; budget_zar: string | number | null; starts_at: string | null; ends_at: string | null; target_audience: string; product_name?: string | null };
const blank = { campaign_name: "", objective: "", channel: "facebook", target_audience: "", budget_zar: "", starts_at: "", ends_at: "" };
const statuses = ["draft", "planned", "active", "paused", "completed"];

export default function ElevateCampaignsPage() {
  const [token, setToken] = useState("");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [form, setForm] = useState(blank);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/campaigns", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load campaigns.");
    setCampaigns(data.campaigns || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to manage campaigns."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load campaigns.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/campaigns", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...form, budget_zar: form.budget_zar || null, starts_at: form.starts_at || null, ends_at: form.ends_at || null }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create campaign.");
      setForm(blank); await load(token); setNotice("Campaign saved as a draft. No messages or adverts have been launched.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to create campaign."); }
    finally { setWorking(false); }
  }

  async function updateStatus(id: string, status: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/campaigns", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ id, status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update campaign.");
      await load(token); setNotice("Campaign status updated.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update campaign."); }
    finally { setWorking(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this campaign?")) return;
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/campaigns?id=" + encodeURIComponent(id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete campaign.");
      await load(token); setNotice("Campaign deleted.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete campaign."); }
    finally { setWorking(false); }
  }

  const filtered = campaigns.filter(c => [c.campaign_name, c.objective, c.channel, c.status].join(" ").toLowerCase().includes(search.toLowerCase()));
  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Campaign Manager</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 22px" }}>Plan marketing campaigns, set budgets and track their workflow status. Elevate does not spend budgets or launch external campaigns from this workspace.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading campaigns…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <form onSubmit={create} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Create campaign</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
            <label style={label}>Campaign name<input required maxLength={180} value={form.campaign_name} onChange={e => setForm(v => ({ ...v, campaign_name: e.target.value }))} style={field} /></label>
            <label style={label}>Channel<select value={form.channel} onChange={e => setForm(v => ({ ...v, channel: e.target.value }))} style={field}>{["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website", "email", "other"].map(x => <option key={x}>{x}</option>)}</select></label>
            <label style={label}>Planned budget (ZAR)<input type="number" min="0" step="0.01" value={form.budget_zar} onChange={e => setForm(v => ({ ...v, budget_zar: e.target.value }))} style={field} placeholder="Optional" /></label>
            <label style={label}>Start date<input type="date" value={form.starts_at.slice(0, 10)} onChange={e => setForm(v => ({ ...v, starts_at: e.target.value ? e.target.value + "T00:00:00+02:00" : "" }))} style={field} /></label>
            <label style={label}>End date<input type="date" value={form.ends_at ? form.ends_at.slice(0, 10) : ""} onChange={e => setForm(v => ({ ...v, ends_at: e.target.value ? e.target.value + "T23:59:59+02:00" : "" }))} style={field} /></label>
          </div>
          <label style={label}>Objective<textarea required rows={3} maxLength={3000} value={form.objective} onChange={e => setForm(v => ({ ...v, objective: e.target.value }))} style={field} placeholder="What should this campaign achieve?" /></label>
          <label style={label}>Target audience<textarea rows={2} maxLength={1000} value={form.target_audience} onChange={e => setForm(v => ({ ...v, target_audience: e.target.value }))} style={field} /></label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button disabled={working} type="submit" style={{ border: 0, background: "#071B31", color: "#fff", padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>{working ? "Saving…" : "Save campaign"}</button></div>
        </form>
        <section style={{ marginTop: 30 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}><h2 style={{ fontSize: 23 }}>Campaigns</h2><span style={{ color: "#60758A", fontSize: 12 }}>{campaigns.length} total</span></div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search campaigns" style={{ ...field, marginBottom: 12 }} />
          {filtered.length === 0 ? <p style={{ color: "#60758A" }}>No matching campaigns.</p> : <div style={{ display: "grid", gap: 10 }}>{filtered.map(c => <article key={c.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 17 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><strong>{c.campaign_name}</strong><p style={{ color: "#60758A", fontSize: 12, margin: "5px 0" }}>{c.channel} · {c.budget_zar === null ? "No budget set" : "R" + Number(c.budget_zar).toFixed(2)} planned</p><p style={{ fontSize: 13, lineHeight: 1.6 }}>{c.objective}</p>{c.target_audience && <small style={{ color: "#60758A" }}>Audience: {c.target_audience}</small>}</div><div style={{ display: "grid", gap: 7, minWidth: 150 }}><select aria-label={"Status for " + c.campaign_name} value={c.status} onChange={e => void updateStatus(c.id, e.target.value)} disabled={working} style={field}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select><button type="button" disabled={working} onClick={() => void remove(c.id)} style={{ border: "1px solid #E8C7C5", background: "#fff", color: "#9B2822", padding: "8px 12px", borderRadius: 6 }}>Delete</button></div></div>
          </article>)}</div>}
        </section>
      </>}
    </div>
  </main>;
}
