"use client";

import { useState } from "react";
import Link from "next/link";

type Created = { property?: { id: string; public_key: string; display_name: string; canonical_url: string; tracking_status: string }; notice?: string };

export default function ElevateProspectsPage() {
  const [website, setWebsite] = useState("");
  const [name, setName] = useState("");
  const [result, setResult] = useState<Created | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function addWebsite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setResult(null);
    try {
      const session = JSON.parse(sessionStorage.getItem("ekhaya_owner_session") ?? "null");
      if (!session?.access_token) throw new Error("Sign in with the Ekhaya owner account first.");
      const response = await fetch("/api/elevate/prospect-sites", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ website_url: website, display_name: name }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Website could not be added.");
      setResult(body as Created); setWebsite(""); setName("");
    } catch (e) { setError(e instanceof Error ? e.message : "Website could not be added."); }
    finally { setBusy(false); }
  }

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px clamp(18px,5vw,64px)" }}>
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em", marginTop: 42 }}>ELEVATE · PROSPECT INTELLIGENCE</p>
      <h1 style={{ fontSize: "clamp(34px,6vw,56px)", letterSpacing: "-.05em", margin: "8px 0" }}>Assess a business website.</h1>
      <p style={{ maxWidth: 680, color: "#60758A", lineHeight: 1.8 }}>Add a public website as a prospect. This creates a separate analytics property for the prospect workflow; it does not give Ekhaya access to private visitor statistics.</p>
      <form onSubmit={addWebsite} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14, marginTop: 26 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 800 }}>Business or website name
          <input value={name} onChange={e=>setName(e.target.value)} maxLength={160} placeholder="e.g. Example Auto Repairs" style={{ border: "1px solid #C8D7E4", borderRadius: 7, padding: 12, font: "inherit" }} />
        </label>
        <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 800 }}>Public website URL
          <input type="url" required value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://example.co.za" style={{ border: "1px solid #C8D7E4", borderRadius: 7, padding: 12, font: "inherit" }} />
        </label>
        <button disabled={busy} style={{ justifySelf: "start", border: 0, borderRadius: 7, padding: "12px 18px", background: "#071B31", color: "#fff", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>{busy ? "Adding website…" : "Add prospect website"}</button>
        {error && <p role="alert" style={{ color: "#A12B2B", margin: 0 }}>{error}</p>}
      </form>
      {result?.property && <section style={{ marginTop: 18, background: "#EAF7FC", border: "1px solid #B8DFEF", borderRadius: 10, padding: 18 }}>
        <b>Prospect property created: {result.property.display_name}</b>
        <p style={{ margin: "8px 0", fontSize: 13 }}>{result.property.canonical_url}</p>
        <p style={{ margin: "8px 0", fontSize: 13 }}>Tracking status: <b>{result.property.tracking_status}</b></p>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>{result.notice}</p>
      </section>}
      <section style={{ marginTop: 22, borderTop: "1px solid #D9E4ED", paddingTop: 18, color: "#60758A", fontSize: 13, lineHeight: 1.8 }}>
        <b style={{ color: "#071B31" }}>Two separate stages</b>
        <p><b>Before the client signs:</b> only public information can be assessed. No private visitor counts, customer identities or analytics are available from a URL alone.</p>
        <p><b>After the client authorises tracking:</b> install the consent-based tracking code and report verified visits, page views, traffic sources and trends. The prospect must approve installation and visitor-data collection.</p>
      </section>
    </div>
  </main>;
}
