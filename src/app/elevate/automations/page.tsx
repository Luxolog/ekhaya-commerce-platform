"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Rule = { id: string; rule_name: string; trigger_config: { type?: string }; action_config: { type?: string; detail?: string }; status: string; execution_count: number; last_run_at: string | null; next_run_at: string | null };
const triggerLabels: Record<string, string> = { new_contact: "A new contact is added", campaign_start: "A campaign reaches its start date", content_approved: "A content draft is approved", follow_up_due: "A follow-up becomes due" };
const actionLabels: Record<string, string> = { create_task: "Prepare a follow-up task", prepare_message: "Prepare a message draft", internal_reminder: "Create an internal reminder" };
const blank = { rule_name: "", trigger: "new_contact", action: "create_task", detail: "" };

export default function ElevateAutomationsPage() {
  const [token, setToken] = useState("");
  const [rules, setRules] = useState<Rule[]>([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/automations", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load automation rules.");
    setRules(data.rules || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to manage automations."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load automations.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/automations", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save automation.");
      setForm(blank); await load(token); setNotice("Automation saved in paused mode. No messages, tasks or other actions have run.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save automation."); }
    finally { setWorking(false); }
  }

  async function update(id: string, status: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/automations", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ id, status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update automation.");
      await load(token); setNotice("Automation status updated.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update automation."); }
    finally { setWorking(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this automation rule?")) return;
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/automations?id=" + encodeURIComponent(id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete automation.");
      await load(token); setNotice("Automation deleted.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete automation."); }
    finally { setWorking(false); }
  }

  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Marketing Automations</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7 }}>Design simple workflow rules. They are saved paused by default. Live triggers and automatic actions are not enabled, so nothing is sent or executed.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading automation rules…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <form onSubmit={create} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Create a workflow rule</h2>
          <label style={label}>Rule name<input required maxLength={180} value={form.rule_name} onChange={e => setForm(v => ({ ...v, rule_name: e.target.value }))} style={field} /></label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
            <label style={label}>When this happens<select value={form.trigger} onChange={e => setForm(v => ({ ...v, trigger: e.target.value }))} style={field}>{Object.entries(triggerLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label style={label}>Prepare this action<select value={form.action} onChange={e => setForm(v => ({ ...v, action: e.target.value }))} style={field}>{Object.entries(actionLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          </div>
          <label style={label}>Additional instructions (optional)<textarea rows={2} maxLength={1000} value={form.detail} onChange={e => setForm(v => ({ ...v, detail: e.target.value }))} style={field} /></label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button disabled={working} type="submit" style={{ border: 0, background: "#071B31", color: "#fff", padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>Save paused rule</button></div>
        </form>
        <section style={{ marginTop: 30 }}>
          <h2 style={{ fontSize: 23 }}>Saved rules</h2>
          {rules.length === 0 ? <p style={{ color: "#60758A" }}>No workflow rules yet.</p> : <div style={{ display: "grid", gap: 10 }}>{rules.map(rule => <article key={rule.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 17 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><strong>{rule.rule_name}</strong><p style={{ color: "#60758A", fontSize: 13, margin: "7px 0" }}>When: {triggerLabels[rule.trigger_config?.type || ""] || rule.trigger_config?.type || "Not set"}</p><p style={{ color: "#60758A", fontSize: 13, margin: "7px 0" }}>Action: {actionLabels[rule.action_config?.type || ""] || rule.action_config?.type || "Not set"}</p>{rule.action_config?.detail && <small>{rule.action_config.detail}</small>}<p style={{ color: "#80520A", fontSize: 11, fontWeight: 800 }}>Status: {rule.status} · Executions: {rule.execution_count || 0}</p></div><div style={{ display: "flex", gap: 8, alignItems: "center" }}>{rule.status !== "cancelled" && <button type="button" disabled={working} onClick={() => void update(rule.id, "paused")} style={{ border: "1px solid #CAD8E4", background: "#fff", padding: "8px 12px", borderRadius: 6 }}>Keep paused</button>}<button type="button" disabled={working} onClick={() => void remove(rule.id)} style={{ border: "1px solid #E8C7C5", background: "#fff", color: "#9B2822", padding: "8px 12px", borderRadius: 6 }}>Delete</button></div></div>
          </article>)}</div>}
        </section>
      </>}
    </div>
  </main>;
}
