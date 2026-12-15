"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Contact = { id: string; full_name: string; email: string | null; phone: string | null; consent_status: string; consent_basis: string; tags: string[]; notes: string; contact_source: string; opted_out_at: string | null };
const blank = { full_name: "", email: "", phone: "", consent_status: "unknown", consent_basis: "", tags: "", notes: "", contact_source: "" };

export default function ElevateContactsPage() {
  const [token, setToken] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/contacts", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load contacts.");
    setContacts(data.contacts || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to manage your customer contacts."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load contacts.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  function edit(contact: Contact) {
    setEditing(contact.id);
    setForm({ full_name: contact.full_name || "", email: contact.email || "", phone: contact.phone || "", consent_status: contact.consent_status, consent_basis: contact.consent_basis || "", tags: (contact.tags || []).join(", "), notes: contact.notes || "", contact_source: contact.contact_source || "" });
    setError(""); setNotice("");
  }
  function reset() { setEditing(""); setForm(blank); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const payload = { ...form, tags: form.tags.split(",").map(x => x.trim()).filter(Boolean), ...(editing ? { id: editing } : {}) };
      const response = await fetch("/api/elevate/contacts", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save contact.");
      reset(); await load(token); setNotice(editing ? "Contact updated." : "Contact saved.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save contact."); }
    finally { setWorking(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Permanently delete this contact record?")) return;
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/contacts?id=" + encodeURIComponent(id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete contact.");
      await load(token); if (editing === id) reset(); setNotice("Contact deleted.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete contact."); }
    finally { setWorking(false); }
  }

  const filtered = contacts.filter(c => [c.full_name, c.email || "", c.phone || "", ...(c.tags || [])].join(" ").toLowerCase().includes(search.toLowerCase()));
  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Customer Contacts</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 22px" }}>Keep customer details, consent records and opt-outs organised. Unknown or withdrawn consent is never treated as permission to send marketing.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading contacts…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <form onSubmit={save} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>{editing ? "Edit contact" : "Add customer contact"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14 }}>
            <label style={label}>Full name<input maxLength={180} value={form.full_name} onChange={e => setForm(v => ({ ...v, full_name: e.target.value }))} style={field} /></label>
            <label style={label}>Email<input type="email" maxLength={320} value={form.email} onChange={e => setForm(v => ({ ...v, email: e.target.value }))} style={field} /></label>
            <label style={label}>Phone<input maxLength={40} value={form.phone} onChange={e => setForm(v => ({ ...v, phone: e.target.value }))} style={field} /></label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14 }}>
            <label style={label}>Marketing consent<select value={form.consent_status} onChange={e => setForm(v => ({ ...v, consent_status: e.target.value }))} style={field}><option value="unknown">Unknown — no marketing permission recorded</option><option value="consented">Consented — permission recorded</option><option value="withdrawn">Withdrawn — do not market</option></select></label>
            <label style={label}>Consent source / basis<input maxLength={1000} value={form.consent_basis} onChange={e => setForm(v => ({ ...v, consent_basis: e.target.value }))} style={field} placeholder="Required when consent is recorded" /></label>
            <label style={label}>Contact source<input maxLength={100} value={form.contact_source} onChange={e => setForm(v => ({ ...v, contact_source: e.target.value }))} style={field} placeholder="e.g. Website enquiry" /></label>
          </div>
          <label style={label}>Tags (comma separated)<input value={form.tags} onChange={e => setForm(v => ({ ...v, tags: e.target.value }))} style={field} placeholder="Customer, wholesale, repeat buyer" /></label>
          <label style={label}>Private notes<textarea rows={3} maxLength={3000} value={form.notes} onChange={e => setForm(v => ({ ...v, notes: e.target.value }))} style={field} /></label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 9 }}>{editing && <button type="button" onClick={reset} style={{ border: "1px solid #CAD8E4", background: "#fff", padding: "12px 16px", borderRadius: 7 }}>Cancel</button>}<button disabled={working} type="submit" style={{ border: 0, background: "#071B31", color: "#fff", padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>{working ? "Saving…" : editing ? "Save changes" : "Add contact"}</button></div>
        </form>
        <section style={{ marginTop: 30 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}><h2 style={{ fontSize: 23 }}>Your contacts</h2><span style={{ color: "#60758A", fontSize: 12 }}>{contacts.length} records · {contacts.filter(c => c.consent_status === "consented").length} consented · {contacts.filter(c => c.consent_status === "withdrawn").length} opted out</span></div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, phone or tag" style={{ ...field, marginBottom: 12 }} />
          {filtered.length === 0 ? <p style={{ color: "#60758A" }}>No matching contacts.</p> : <div style={{ display: "grid", gap: 10 }}>{filtered.map(contact => <article key={contact.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 16, display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 220 }}><strong>{contact.full_name || "Unnamed contact"}</strong><p style={{ color: "#60758A", fontSize: 12, margin: "5px 0" }}>{[contact.email, contact.phone].filter(Boolean).join(" · ") || "No contact details"}</p><p style={{ fontSize: 11, margin: "5px 0", color: contact.consent_status === "consented" ? "#17643C" : contact.consent_status === "withdrawn" ? "#9B2822" : "#80520A" }}>Marketing consent: {contact.consent_status}{contact.consent_basis ? " · " + contact.consent_basis : ""}</p>{contact.tags?.length > 0 && <small style={{ color: "#60758A" }}>{contact.tags.join(" · ")}</small>}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}><button type="button" onClick={() => edit(contact)} style={{ border: "1px solid #CAD8E4", background: "#fff", color: "#087FAE", padding: "8px 12px", borderRadius: 6, fontWeight: 800 }}>Edit</button><button type="button" disabled={working} onClick={() => void remove(contact.id)} style={{ border: "1px solid #E8C7C5", background: "#fff", color: "#9B2822", padding: "8px 12px", borderRadius: 6 }}>Delete</button></div>
          </article>)}</div>}
        </section>
      </>}
    </div>
  </main>;
}
