"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Entry = { id: string; platform: string; title: string; scheduled_for: string; status: string; notes: string; content_draft_id: string | null };
const platforms = ["facebook", "instagram", "linkedin", "tiktok", "whatsapp", "website"];

function localDateTime(value: string) {
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

export default function ElevateCalendarPage() {
  const [token, setToken] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("facebook");
  const [scheduledFor, setScheduledFor] = useState("");
  const [notes, setNotes] = useState("");
  const [focus, setFocus] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/calendar", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load your calendar.");
    setEntries(data.entries || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to use your content calendar."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load calendar.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  async function addEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/calendar", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, platform, scheduled_for: new Date(scheduledFor).toISOString(), notes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to add calendar item.");
      setTitle(""); setNotes(""); setScheduledFor("");
      await load(token); setNotice("Calendar item saved as a draft. Nothing has been published or sent.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to add calendar item."); }
    finally { setWorking(false); }
  }

  async function generateWeek() {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/calendar/weekly-plan", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ focus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to generate a weekly plan.");
      setFocus(""); await load(token);
      setNotice("Seven draft ideas were added to your calendar. Review and approve each one before using it.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to generate weekly plan."); }
    finally { setWorking(false); }
  }

  async function changeStatus(id: string, status: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/calendar", {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update calendar item.");
      await load(token); setNotice(status === "approved" ? "Calendar item approved. It has not been published or sent." : "Calendar item updated.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update calendar item."); }
    finally { setWorking(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this item from your calendar?")) return;
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/calendar?id=" + encodeURIComponent(id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to remove calendar item.");
      await load(token); setNotice("Calendar item removed.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to remove calendar item."); }
    finally { setWorking(false); }
  }

  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };
  const grouped = entries.reduce<Record<string, Entry[]>>((acc, entry) => {
    const key = new Date(entry.scheduled_for).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    (acc[key] ||= []).push(entry); return acc;
  }, {});

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Content Calendar</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 22px" }}>Plan your marketing activity. Calendar entries are drafts only; approval does not publish or send anything.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading calendar…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <section style={{ background: "#071B31", color: "#fff", borderRadius: 12, padding: 22, marginBottom: 16 }}>
          <p style={{ color: "#00A9E8", fontSize: 11, fontWeight: 900, letterSpacing: ".14em", margin: "0 0 8px" }}>AI WEEKLY PLANNER</p>
          <h2 style={{ fontSize: 22, margin: "0 0 8px" }}>Plan the next seven days</h2>
          <p style={{ color: "#C5D7E5", fontSize: 13, lineHeight: 1.6 }}>Generate seven channel-ready content ideas from your saved business profile and approved product facts.</p>
          <textarea rows={2} value={focus} onChange={e => setFocus(e.target.value)} placeholder="Optional focus, e.g. introduce a new service or build awareness" style={{ ...field, marginBottom: 12 }} />
          <button type="button" disabled={working} onClick={() => void generateWeek()} style={{ background: "#00A9E8", color: "#071B31", border: 0, padding: "12px 18px", borderRadius: 7, fontWeight: 900 }}>{working ? "Working…" : "Generate seven-day plan"}</button>
          <p style={{ color: "#C5D7E5", fontSize: 11, marginBottom: 0 }}>Requires AI configuration and an active Marketing & Content entitlement.</p>
        </section>
        <form onSubmit={addEntry} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Add calendar item</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14 }}>
            <label style={label}>Title<input required maxLength={240} value={title} onChange={e => setTitle(e.target.value)} style={field} /></label>
            <label style={label}>Platform<select value={platform} onChange={e => setPlatform(e.target.value)} style={field}>{platforms.map(item => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select></label>
            <label style={label}>Date and time<input required type="datetime-local" value={scheduledFor} onChange={e => setScheduledFor(e.target.value)} style={field} /></label>
          </div>
          <label style={label}>Notes (optional)<textarea rows={2} maxLength={2000} value={notes} onChange={e => setNotes(e.target.value)} style={field} /></label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button disabled={working} type="submit" style={{ background: "#071B31", color: "#fff", border: 0, padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>Save as draft</button></div>
        </form>
        <section style={{ marginTop: 30 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}><h2 style={{ fontSize: 23 }}>Upcoming content</h2><span style={{ color: "#60758A", fontSize: 12 }}>{entries.length} item{entries.length === 1 ? "" : "s"}</span></div>
          {entries.length === 0 ? <p style={{ color: "#60758A" }}>Your planned content will appear here.</p> : Object.entries(grouped).map(([date, items]) => <div key={date} style={{ marginTop: 18 }}><h3 style={{ fontSize: 15 }}>{date}</h3><div style={{ display: "grid", gap: 10 }}>{items.map(item => <article key={item.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 16, display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <div style={{ minWidth: 200, flex: 1 }}><strong>{item.title}</strong><p style={{ color: "#60758A", fontSize: 12, margin: "6px 0" }}>{item.platform} · {new Date(item.scheduled_for).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })} · {item.status.replaceAll("_", " ")}</p>{item.notes && <p style={{ fontSize: 12, color: "#344B60" }}>{item.notes}</p>}</div>
            <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap" }}>{item.status !== "approved" && item.status !== "cancelled" && <button disabled={working} onClick={() => void changeStatus(item.id, "approved")} style={{ border: 0, borderRadius: 6, background: "#071B31", color: "#fff", padding: "8px 11px", fontWeight: 800 }}>Approve</button>}{item.status !== "cancelled" && <button disabled={working} onClick={() => void changeStatus(item.id, "cancelled")} style={{ border: "1px solid #CAD8E4", borderRadius: 6, background: "#fff", padding: "8px 11px" }}>Cancel</button>}<button disabled={working} onClick={() => void remove(item.id)} style={{ border: "1px solid #E8C7C5", borderRadius: 6, background: "#fff", color: "#9B2822", padding: "8px 11px" }}>Remove</button></div>
          </article>)}</div></div>)}
        </section>
      </>}
    </div>
  </main>;
}
