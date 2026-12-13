"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Draft = { id: string; channel: string; content_type?: string; title: string; body: string; status: string; created_at: string };

export default function ElevateContentPage() {
  const [token, setToken] = useState("");
  const [channel, setChannel] = useState("facebook");
  const [language, setLanguage] = useState("English");
  const [contentType, setContentType] = useState("social_post");
  const [brief, setBrief] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingDraftId, setEditingDraftId] = useState("");
  const [editingDraftTitle, setEditingDraftTitle] = useState("");
  const [editingDraftBody, setEditingDraftBody] = useState("");

  async function load(accessToken: string) {
    const response = await fetch("/api/elevate/content", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load your content drafts.");
    setDrafts(data.drafts || []);
  }

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") || "null") as { access_token?: string } | null;
      if (session?.access_token) {
        setToken(session.access_token);
        void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load drafts."));
      } else setError("Sign in with your Ekhaya seller account to use the content studio.");
    } catch {
      setError("Your seller session could not be read. Please sign in again.");
    } finally { setLoading(false); }
  }, []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ channel, language, content_type: contentType, brief }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to generate your draft.");
      setDrafts(current => [data.draft, ...current]);
      setBrief("");
      setNotice("Your draft is saved. Review it carefully before using or publishing it.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to generate your draft.");
    } finally { setWorking(false); }
  }

  async function saveDraft(id: string, status?: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, title: editingDraftTitle, body: editingDraftBody, ...(status ? { status } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update draft.");
      setEditingDraftId(""); setEditingDraftTitle(""); setEditingDraftBody("");
      await load(token);
      setNotice(status === "approved" ? "Draft approved. It has not been published or sent." : "Draft updated.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update draft."); }
    finally { setWorking(false); }
  }

  async function approveDraft(id: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, status: "approved" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to approve draft.");
      await load(token);
      setNotice("Draft approved. It has not been published or sent.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to approve draft."); }
    finally { setWorking(false); }
  }

  const field: React.CSSProperties = { width: "100%", padding: "12px", border: "1px solid #CAD8E4", borderRadius: 7, background: "#fff", color: "#071B31", font: "inherit", boxSizing: "border-box" };

  return <main className="elevate-workspace" style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <p style={{ margin: "26px 0 8px", color: "#087FAE", fontSize: 10, fontWeight: 900, letterSpacing: ".18em" }}>CREATE AND MARKET</p><h1 style={{ fontSize: "clamp(32px,5vw,44px)", letterSpacing: "-.045em", margin: "8px 0" }}>Marketing Studio</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 24px" }}>Turn your ideas into ready-to-review marketing content. Choose where it will appear, describe what you want to say, and review every draft before sharing. Nothing is automatically published or sent.</p>
      <section aria-label="How Marketing Studio works" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,margin:"0 0 22px"}}>
        {[["01","Choose a channel","Pick where you plan to share your message."],["02","Describe your idea","Add the offer, audience and key details."],["03","Review before sharing","Edit and approve the draft. Nothing is published automatically."]].map(([step,title,detail])=><article key={step} style={{background:"#F2F8FB",border:"1px solid #DCE8F1",borderRadius:12,padding:"14px 16px"}}><span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:28,height:28,borderRadius:9,background:"#DDF4FC",color:"#087FAE",fontSize:11,fontWeight:900}}>{step}</span><h2 style={{fontSize:14,margin:"10px 0 4px",color:"#102E47"}}>{title}</h2><p style={{fontSize:12,lineHeight:1.55,color:"#60758A",margin:0}}>{detail}</p></article>)}
      </section>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading your workspace…</p> : !token ? <Link href="/account/" style={{ display: "inline-block", background: "#071B31", color: "#fff", padding: "13px 18px", borderRadius: 7, textDecoration: "none" }}>Sign in</Link> : <>
        <form onSubmit={generate} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 24, display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14 }}>
            <label style={{ display: "grid", gap: 7, fontSize: 12, fontWeight: 800 }}>Platform<select value={channel} onChange={e => setChannel(e.target.value)} style={field}><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="linkedin">LinkedIn</option><option value="tiktok">TikTok</option><option value="whatsapp">WhatsApp</option><option value="website">Website</option></select></label>
            <label style={{ display: "grid", gap: 7, fontSize: 12, fontWeight: 800 }}>Language<select value={language} onChange={e => setLanguage(e.target.value)} style={field}><option>English</option><option>isiXhosa</option><option>isiZulu</option><option>Sesotho</option><option>Setswana</option><option>Afrikaans</option></select></label>
            <label style={{ display: "grid", gap: 7, fontSize: 12, fontWeight: 800 }}>Content format<select value={contentType} onChange={e => setContentType(e.target.value)} style={field}><option value="social_post">Social media post</option><option value="whatsapp_message">WhatsApp message</option><option value="promotion">Promotion</option><option value="product_description">Product description</option><option value="ad_copy">Advertising copy</option><option value="seo_metadata">SEO title and description</option><option value="email_campaign">Email campaign draft</option></select></label>
          </div>
          <label style={{ display: "grid", gap: 7, fontSize: 12, fontWeight: 800 }}>What would you like to tell your customers?<textarea required minLength={10} maxLength={1800} rows={5} value={brief} onChange={e => setBrief(e.target.value)} style={field} placeholder="Tell us about your product, service, offer or announcement. Include the key details customers need to know." /></label>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><Link href="/elevate/profile/" style={{ color: "#087FAE", fontSize: 12, fontWeight: 800 }}>Edit business profile →</Link><button disabled={working} type="submit" style={{ border: 0, borderRadius: 7, padding: "13px 20px", background: "#071B31", color: "#fff", fontWeight: 800 }}>{working ? "Creating draft…" : "Generate marketing draft"}</button></div>
        </form>
        <section style={{ marginTop: 34 }}><div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:12,flexWrap:"wrap",marginBottom:14}}><div><h2 style={{ fontSize: 24, margin: "0 0 5px" }}>Saved drafts</h2><p style={{margin:0,color:"#718397",fontSize:13}}>Keep your ideas together and return to them whenever you are ready.</p></div><span style={{background:"#EAF6FB",color:"#087FAE",padding:"7px 11px",borderRadius:30,fontSize:12,fontWeight:800}}>{drafts.length} {drafts.length===1?"draft":"drafts"}</span></div>{drafts.length === 0 ? <p style={{ color: "#60758A" }}>Your generated and saved content will appear here.</p> : <div style={{ display: "grid", gap: 14 }}>{drafts.map(draft => <article key={draft.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 20 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><strong>{draft.title || "Marketing draft"}</strong><span style={{ display:"inline-flex",alignItems:"center",gap:6,background:draft.status==="approved"?"#EAF7F0":"#EAF6FB",color:draft.status==="approved"?"#17643C":"#087FAE",fontSize:11,fontWeight:800,padding:"6px 10px",borderRadius:30 }}>{draft.channel} · {draft.status}</span></div>{editingDraftId === draft.id ? <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
            <input value={editingDraftTitle} onChange={e => setEditingDraftTitle(e.target.value)} style={field} aria-label="Draft title" />
            <textarea rows={7} value={editingDraftBody} onChange={e => setEditingDraftBody(e.target.value)} style={field} aria-label="Draft content" />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" disabled={working} onClick={() => void saveDraft(draft.id)} style={{ border: 0, borderRadius: 6, background: "#071B31", color: "#fff", padding: "8px 12px", fontWeight: 800 }}>Save changes</button>
              <button type="button" onClick={() => setEditingDraftId("")} style={{ border: "1px solid #CAD8E4", borderRadius: 6, background: "#fff", padding: "8px 12px" }}>Cancel</button>
            </div>
          </div> : <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 14 }}>{draft.body}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => void navigator.clipboard.writeText(draft.body)} style={{ border: "1px solid #CAD8E4", borderRadius: 6, background: "#fff", padding: "8px 12px", color: "#087FAE", fontWeight: 800 }}>Copy draft</button>
            <button type="button" onClick={() => { setEditingDraftId(draft.id); setEditingDraftTitle(draft.title); setEditingDraftBody(draft.body); }} style={{ border: "1px solid #CAD8E4", borderRadius: 6, background: "#fff", padding: "8px 12px", color: "#087FAE", fontWeight: 800 }}>Edit</button>
            {draft.status !== "approved" && <button type="button" disabled={working} onClick={() => void approveDraft(draft.id)} style={{ border: 0, borderRadius: 6, background: "#071B31", color: "#fff", padding: "8px 12px", fontWeight: 800 }}>Approve draft</button>}
          </div></article>)}</div>}</section>
      </>}
    </div>
  </main>;
}
