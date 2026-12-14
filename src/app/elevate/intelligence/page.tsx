"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Report = { id: string; query: string; findings: { analysis?: string; source_notes?: string; disclaimer?: string }; evidence_type: string; created_at: string };

export default function ElevateIntelligencePage() {
  const [token, setToken] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/intelligence/analyze", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load research history.");
    setReports(data.reports || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to use market intelligence."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load reports.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  async function analyse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/intelligence/analyze", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ query, source_notes: notes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to run market analysis.");
      setQuery(""); setNotes(""); await load(token); setNotice("Analysis saved. Review the limitations and independently verify any assumptions.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to run analysis."); }
    finally { setWorking(false); }
  }

  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Market Intelligence</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7 }}>Explore positioning, audiences, competitors and marketing opportunities using your saved business facts and research notes.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading research…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <form onSubmit={analyse} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Ask a market question</h2>
          <label style={label}>Research question<textarea required minLength={8} maxLength={1600} rows={3} value={query} onChange={e => setQuery(e.target.value)} style={field} placeholder="e.g. What differentiates my service from other local providers?" /></label>
          <label style={label}>Your research notes (optional)<textarea rows={4} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} style={field} placeholder="Paste competitor observations, customer feedback or notes you have gathered." /></label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><button disabled={working} type="submit" style={{ border: 0, background: "#071B31", color: "#fff", padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>{working ? "Analysing…" : "Analyse and save report"}</button></div>
          <p style={{ color: "#60758A", fontSize: 11, margin: 0 }}>AI analysis only: this feature does not browse the web or independently verify live market data. It will label assumptions and identify facts that need checking.</p>
        </form>
        <section style={{ marginTop: 30 }}>
          <h2 style={{ fontSize: 23 }}>Saved research reports</h2>
          {reports.length === 0 ? <p style={{ color: "#60758A" }}>No reports saved yet.</p> : <div style={{ display: "grid", gap: 12 }}>{reports.map(report => <article key={report.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><strong>{report.query}</strong><span style={{ color: "#60758A", fontSize: 11 }}>{new Date(report.created_at).toLocaleString()}</span></div>
            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 13 }}>{report.findings?.analysis || "No analysis text saved."}</p>
            <small style={{ color: "#60758A" }}>{report.findings?.disclaimer || "AI-generated analysis based on supplied information; not independently verified."}</small>
          </article>)}</div>}
        </section>
      </>}
    </div>
  </main>;
}
