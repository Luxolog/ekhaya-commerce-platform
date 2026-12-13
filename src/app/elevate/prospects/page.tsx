"use client";
import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";

import { useEffect, useState } from "react";
import Link from "next/link";

type ProspectProperty = {
  id: string;
  display_name: string;
  canonical_url: string;
  tracking_status: string;
  public_key: string;
  verification_token?: string | null;
  verification_expires_at?: string | null;
};
type DnsRecord = { type: "TXT"; name: string; value: string };
type ProspectResponse = {
  property?: ProspectProperty;
  dns_record?: DnsRecord;
  notice?: string;
};

export default function ProspectWebsites() {
  const [website, setWebsite] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [accessToken, setAccessToken] = useState("");
  const [name, setName] = useState("");
  const [result, setResult] = useState<ProspectResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") ?? "null");
      if (!session?.access_token) {
        window.location.replace("/account/?role=elevate");
        return;
      }
      setAccessToken(session.access_token);
      setAuthReady(true);
    } catch {
      window.location.replace("/account/?role=elevate");
    }
  }, []);

  const trackingSnippet = result?.property && result.property.tracking_status !== "not_installed" ? `<script src="https://ekhayatech.co.za/ekhaya-analytics.js" data-property-key="${result.property.public_key}" defer></script>` : "";

  async function verifyDomain() {
    if (!result?.property) return;
    setVerifying(true);
    setError("");
    try {
      if (!accessToken) throw new Error("Ekhaya Elevate sign-in is required.");
      const response = await fetch("/api/elevate/prospect-sites", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ property_id: result.property.id }),
      });
      const body = await response.json() as ProspectResponse & { error?: string };
      if (!response.ok) throw new Error(body.error || "DNS ownership could not be verified.");
      setResult({ ...result, property: body.property, notice: body.notice, dns_record: undefined });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "DNS ownership could not be verified.");
    } finally {
      setVerifying(false);
    }
  }

  async function copySnippet() {
    if (!trackingSnippet || !navigator.clipboard) return;
    await navigator.clipboard.writeText(trackingSnippet);
    setCopied(true);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const enteredWebsite = website.trim();
      const normalizedWebsite = /^[a-z][a-z0-9+.-]*:\/\//i.test(enteredWebsite)
        ? enteredWebsite
        : `https://${enteredWebsite}`;
      let parsedWebsite: URL;
      try {
        parsedWebsite = new URL(normalizedWebsite);
      } catch {
        throw new Error("Enter a valid public website address, for example www.example.co.za.");
      }
      if (!["http:", "https:"].includes(parsedWebsite.protocol) || !parsedWebsite.hostname.includes(".") || parsedWebsite.username || parsedWebsite.password) {
        throw new Error("Enter a valid public website address, for example www.example.co.za.");
      }
      if (!accessToken) throw new Error("Sign in to Ekhaya Elevate first.");
      const response = await fetch("/api/elevate/prospect-sites", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ website_url: parsedWebsite.toString(), display_name: name }),
      });
      const body = await response.json() as ProspectResponse & { error?: string };
      if (!response.ok) throw new Error(body.error || "Website could not be added.");
      setResult(body);
      setWebsite("");
      setName("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Website could not be added.");
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", display: "grid", placeItems: "center" }}>Checking your Ekhaya Elevate access…</main>;

  if (!authReady) return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", display: "grid", placeItems: "center" }}>Checking your Ekhaya Elevate access…</main>;

  return (
    <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px clamp(18px,5vw,64px)" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
        <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em", marginTop: 42 }}>ELEVATE · PROSPECT INTELLIGENCE</p>
        <h1 style={{ fontSize: "clamp(34px,6vw,56px)", letterSpacing: "-.05em", margin: "8px 0" }}>Assess a business website.</h1>
        <p style={{ maxWidth: 680, color: "#60758A", lineHeight: 1.8 }}>Add a public website as a prospect. This creates a separate analytics property; it does not grant access to private visitor statistics.</p>
        <form onSubmit={submit} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14, marginTop: 26 }}>
          <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 800 }}>
            Business or website name
            <input value={name} onChange={event => setName(event.target.value)} maxLength={160} placeholder="Business name" style={{ border: "1px solid #C8D7E4", borderRadius: 7, padding: 12, font: "inherit" }} />
          </label>
          <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 800 }}>
            Public website URL
            <input type="text" inputMode="url" autoComplete="url" required value={website} onChange={event => setWebsite(event.target.value)} placeholder="www.example.co.za or https://example.co.za" style={{ border: "1px solid #C8D7E4", borderRadius: 7, padding: 12, font: "inherit" }} />
          </label>
          <button disabled={busy} style={{ justifySelf: "start", border: 0, borderRadius: 7, padding: "12px 18px", background: "#071B31", color: "#fff", fontWeight: 800 }}>{busy ? "Adding website…" : "Add prospect website"}</button>
          {error && <p role="alert" style={{ color: "#A12B2B" }}>{error}</p>}
        </form>
        {result?.property && <section style={{ marginTop: 18, background: "#EAF7FC", border: "1px solid #B8DFEF", borderRadius: 10, padding: 18 }}>
          <b>Prospect property: {result.property.display_name}</b>
          <p>{result.property.canonical_url}</p>
          <p>Tracking status: <b>{result.property.tracking_status.replaceAll("_", " ")}</b></p>
          <p>{result.notice}</p>
          {result.property.tracking_status === "not_installed" && result.dns_record && <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #B8DFEF" }}>
            <b>Verify website ownership first</b>
            <p>Add this DNS TXT record to the website domain. Tracking remains disabled until this record is verified. The token expires {result.property.verification_expires_at ? new Date(result.property.verification_expires_at).toLocaleString("en-ZA") : "in seven days"}.</p>
            <div style={{ background: "#fff", border: "1px solid #D6E8F0", borderRadius: 7, padding: 12, fontSize: 12 }}>
              <p><b>Type:</b> {result.dns_record.type}</p>
              <p><b>Name / Host:</b> {result.dns_record.name}</p>
              <p><b>Value:</b> {result.dns_record.value}</p>
            </div>
            <button type="button" onClick={() => void verifyDomain()} disabled={verifying} style={{ marginTop: 10, border: 0, borderRadius: 7, padding: "10px 14px", background: "#071B31", color: "#fff", fontWeight: 800 }}>{verifying ? "Checking DNS…" : "Verify DNS ownership"}</button>
          </div>}
          {result.property.tracking_status !== "not_installed" && <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #B8DFEF" }}>
            <b>Consent-based tracking installation</b>
            <p>Domain ownership is verified. Install this script on the registered website origin. It records no page views until a visitor explicitly grants analytics consent.</p>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "#fff", border: "1px solid #D6E8F0", borderRadius: 7, padding: 12, fontSize: 12 }}>{trackingSnippet}</pre>
            <button type="button" onClick={() => void copySnippet()} style={{ border: 0, borderRadius: 7, padding: "10px 14px", background: "#071B31", color: "#fff", fontWeight: 800 }}>{copied ? "Copied" : "Copy tracking script"}</button>
            <p>Connect your consent manager to <code>window.EkhayaAnalyticsConsent.grant()</code> after consent, and call <code>window.EkhayaAnalyticsConsent.revoke()</code> if consent is withdrawn. Mark tracked service links with <code>data-ekhaya-service=&quot;ekhaya_hub&quot;</code>, <code>ekhaya_pos</code>, <code>price_checker</code> or <code>digital_solutions</code>.</p>
          </div>}
        </section>}
        <section style={{ marginTop: 22, borderTop: "1px solid #D9E4ED", paddingTop: 18, color: "#60758A", fontSize: 13, lineHeight: 1.8 }}>
          <b style={{ color: "#071B31" }}>Before and after client authorisation</b>
          <p>Before signing: public information only; no private visitor counts or customer identities.</p>
          <p>After explicit authorisation: install consent-based tracking to report verified visits, page views, traffic sources and trends.</p>
        </section>
      </div>
    </main>
  );
}
