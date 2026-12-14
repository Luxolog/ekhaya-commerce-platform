"use client";
import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Service = "business_profile" | "analytics";
type Connection = { service: Service; google_email: string | null; granted_scopes: string[]; connected_at: string };
const services: { id: Service; title: string; description: string; permission: string }[] = [
  { id: "business_profile", title: "Google Business Profile", description: "Connect a Business Profile you own or manage. API access depends on Google's approval of Ekhaya's developer project.", permission: "Manage the Business Profile you select" },
  { id: "analytics", title: "Google Analytics", description: "Connect a Google Analytics property to view website performance data in Ekhaya Elevate.", permission: "Read your Google Analytics data" },
];

export default function ElevateIntegrationsPage() {
  const [token, setToken] = useState("");
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<Service | "">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/google", { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load Google connections.");
    setConnections(Array.isArray(data.connections) ? data.connections : []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("elevate_session") || "null");
      if (!session?.access_token) {
        setError("Sign in with your Ekhaya account to manage integrations. Owner, merchant and seller workspaces use the same account identity.");
        setLoading(false);
        return;
      }
      setToken(session.access_token);
      void load(session.access_token).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load integrations.")).finally(() => setLoading(false));
    } catch {
      setError("Please sign in again.");
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("google");
    if (!result) return;
    if (result === "connected") setNotice("Google account connected successfully.");
    else if (result === "cancelled") setNotice("Google connection was cancelled. No changes were made.");
    else setError("Google connection could not be completed (" + result.replaceAll("_", " ") + ").");
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  async function connect(service: Service) {
    setBusy(service); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/google", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "connect", service }),
      });
      const data = await response.json();
      if (!response.ok || !data.authorization_url) throw new Error(data.error || "Unable to start Google authorisation.");
      window.location.assign(data.authorization_url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to connect Google account.");
      setBusy("");
    }
  }

  async function disconnect(service: Service) {
    if (!window.confirm("Disconnect this Google service? Ekhaya Elevate will delete its stored authorisation tokens.")) return;
    setBusy(service); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/google", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "disconnect", service }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to disconnect Google service.");
      await load(token);
      setNotice("Google service disconnected. Its stored tokens were deleted from Ekhaya Elevate.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to disconnect Google service.");
    } finally {
      setBusy("");
    }
  }

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", fontWeight: 800, textDecoration: "none" }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em", marginTop: 28 }}>CONNECTED SERVICES</p>
      <h1 style={{ fontSize: 40, margin: "8px 0" }}>Google Integrations</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, maxWidth: 720 }}>Connect the Google services your business already uses. You can sign in with a Google Account created using your existing business email address — a Gmail inbox is not required.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 12, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 12, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading connections…</p> : !token ? <Link href="/elevate/account/">Sign in with your Ekhaya account</Link> : <div style={{ display: "grid", gap: 14, marginTop: 24 }}>
        {services.map((service) => {
          const connection = connections.find((item) => item.service === service.id);
          return <section key={service.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <div><h2 style={{ fontSize: 22, margin: 0 }}>{service.title}</h2><p style={{ color: "#60758A", lineHeight: 1.6, margin: "8px 0" }}>{service.description}</p></div>
              <span style={{ color: connection ? "#17643C" : "#60758A", background: connection ? "#EAF7F0" : "#EEF3F7", borderRadius: 20, padding: "7px 11px", fontSize: 12, fontWeight: 800 }}>{connection ? "Connected" : "Not connected"}</span>
            </div>
            <p style={{ margin: 0, color: "#40566B", fontSize: 13 }}>Permission requested: {service.permission}.</p>
            {connection && <p style={{ margin: 0, color: "#40566B", fontSize: 13 }}>Google account: <strong>{connection.google_email || "Connected Google Account"}</strong></p>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {connection
                ? <button disabled={busy === service.id} onClick={() => void disconnect(service.id)} style={buttonStyle("#fff", "#9B2822", "1px solid #E4C7C5")}>{busy === service.id ? "Disconnecting…" : "Disconnect Google Account"}</button>
                : <button disabled={busy === service.id || !token} onClick={() => void connect(service.id)} style={buttonStyle("#071B31", "#fff", "none")}>{busy === service.id ? "Connecting…" : "Connect Google Account"}</button>}
            </div>
          </section>;
        })}
      </div>}
      <p style={{ color: "#60758A", fontSize: 12, lineHeight: 1.7, marginTop: 24 }}>Your Google authorisation is private to your Ekhaya Elevate account. Ekhaya never asks for or stores your Google password. You can disconnect a service at any time.</p>
    </div>
  </main>;
}

function buttonStyle(background: string, color: string, border: string): React.CSSProperties {
  return { background, color, border, borderRadius: 7, padding: "12px 16px", fontWeight: 800, cursor: "pointer" };
}
