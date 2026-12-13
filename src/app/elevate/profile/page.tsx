"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Profile = {
  store_id: string;
  business_name: string;
  business_description: string;
  industry: string;
  website_url: string;
  target_customers: string;
  target_markets: string[];
  brand_voice: string;
  preferred_languages: string[];
  business_objectives: string;
  approved_product_facts: string;
  prohibited_claims: string;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  social_links: string;
  brand_positioning: string;
  brand_guidelines: string;
  marketing_preferences: string;
};

type StoreOption = { store_id: string; role: "owner" | "admin" | "manager" | "staff"; name: string | null; description: string | null; slug: string | null; logo_url: string | null; support_email: string | null; support_phone: string | null };

const emptyProfile: Profile = {
  store_id: "", business_name: "", business_description: "", industry: "", website_url: "",
  target_customers: "", target_markets: [], brand_voice: "", preferred_languages: ["English"],
  business_objectives: "", approved_product_facts: "", prohibited_claims: "",
  contact_email: "", contact_phone: "", whatsapp_number: "", social_links: "{}",
  brand_positioning: "", brand_guidelines: "", marketing_preferences: "{}",
};

export default function ElevateProfilePage() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_session") || "null") as { access_token?: string } | null;
      if (session?.access_token) setToken(session.access_token);
      else setError("Sign in with your Ekhaya seller account to create your business profile.");
    } catch {
      setError("Your seller session could not be read. Please sign in again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch("/api/elevate/profile", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load your business profile.");
        return data;
      })
      .then(data => {
        if (!active) return;
        const availableStores = Array.isArray(data.stores) ? data.stores as StoreOption[] : [];
        setStores(availableStores);
        const existing = data.profile as Partial<Profile> | null;
        const selected = availableStores.find(store => store.store_id === existing?.store_id)
          ?? (availableStores.length === 1 ? availableStores[0] : undefined);
        if (existing) {
          setProfile({
            ...emptyProfile, ...existing,
            store_id: existing.store_id || selected?.store_id || "",
            business_name: selected?.name || existing.business_name || "",
            business_description: selected?.description || existing.business_description || "",
            contact_email: selected?.support_email || existing.contact_email || "",
            contact_phone: selected?.support_phone || existing.contact_phone || "",
            social_links: JSON.stringify(existing.social_links ?? {}, null, 2),
            marketing_preferences: JSON.stringify(existing.marketing_preferences ?? {}, null, 2),
          });
        } else if (selected) {
          setProfile({
            ...emptyProfile, store_id: selected.store_id,
            business_name: selected.name || "",
            business_description: selected.description || "",
            contact_email: selected.support_email || "",
            contact_phone: selected.support_phone || "",
          });
        }
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load your profile."); });
    return () => { active = false; };
  }, [token]);

  function selectStore(storeId: string) {
    const selected = stores.find(store => store.store_id === storeId);
    setProfile(current => ({
      ...current,
      store_id: storeId,
      business_name: selected?.name || "",
      business_description: selected?.description || "",
      contact_email: selected?.support_email || "",
      contact_phone: selected?.support_phone || "",
    }));
  }

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile(current => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const parseObject = (value: string, fieldName: string) => {
        let parsed: unknown;
        try { parsed = JSON.parse(value || "{}"); } catch { throw new Error(fieldName + " must be valid JSON."); }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(fieldName + " must be a JSON object.");
        return parsed;
      };
      const payload = { ...profile, social_links: parseObject(profile.social_links, "Social links"), marketing_preferences: parseObject(profile.marketing_preferences, "Marketing preferences") };
      const response = await fetch("/api/elevate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save your profile.");
      setProfile({ ...emptyProfile, ...data.profile, social_links: JSON.stringify(data.profile?.social_links ?? {}, null, 2), marketing_preferences: JSON.stringify(data.profile?.marketing_preferences ?? {}, null, 2) });
      setNotice("Business profile saved. Elevate can use these approved details as context for your marketing work.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const field: React.CSSProperties = { width: "100%", padding: "12px 13px", border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, color: "#29445B", fontSize: 12, fontWeight: 800 };

  return (
    <main className="elevate-workspace" style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
        <p style={{ margin: "26px 0 8px", color: "#087FAE", fontSize: 10, fontWeight: 900, letterSpacing: ".18em" }}>BUILD YOUR FOUNDATION</p><h1 style={{ fontSize: "clamp(32px,5vw,44px)", letterSpacing: "-.045em", margin: "8px 0" }}>Your business profile</h1>
        <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 26px" }}>Add the details that make your business unique. Elevate uses the information you approve to keep your marketing and business insights relevant and accurate.</p>
        <section aria-label="Business profile guidance" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,margin:"0 0 22px"}}>
          <article style={{background:"#F2F8FB",border:"1px solid #DCE8F1",borderRadius:12,padding:15}}><strong style={{fontSize:13,color:"#102E47"}}>1. Tell us about your business</strong><p style={{fontSize:12,lineHeight:1.6,color:"#60758A",margin:"6px 0 0"}}>Use the name and details customers recognise.</p></article>
          <article style={{background:"#F2F8FB",border:"1px solid #DCE8F1",borderRadius:12,padding:15}}><strong style={{fontSize:13,color:"#102E47"}}>2. Describe your customers</strong><p style={{fontSize:12,lineHeight:1.6,color:"#60758A",margin:"6px 0 0"}}>Explain who you serve and what they need.</p></article>
          <article style={{background:"#F2F8FB",border:"1px solid #DCE8F1",borderRadius:12,padding:15}}><strong style={{fontSize:13,color:"#102E47"}}>3. Keep it accurate</strong><p style={{fontSize:12,lineHeight:1.6,color:"#60758A",margin:"6px 0 0"}}>Only add facts, claims and offers you can confirm.</p></article>
        </section>
        {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
        {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
        {loading ? <p>Loading your profile…</p> : !token ? <Link href="/account/" style={{ display: "inline-block", marginTop: 10, background: "#071B31", color: "#fff", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontWeight: 800 }}>Sign in</Link> : (
          <form onSubmit={save} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: "clamp(18px, 4vw, 32px)", display: "grid", gap: 18 }}>
            {stores.length === 0 ? <p role="alert" style={{ background: "#FFF7E8", color: "#80520A", padding: 13, borderRadius: 7 }}>Create or access your business in Ekhaya Hub first, then return here to connect it to Elevate. <Link href="/hub/" style={{ color: "#087FAE", fontWeight: 800 }}>Open Ekhaya Hub</Link></p> : (
              <label style={label}>Existing Ekhaya Hub business
                <select required value={profile.store_id} onChange={e => selectStore(e.target.value)} style={field}>
                  <option value="">Choose the business Elevate should use</option>
                  {stores.filter(store => ["owner", "admin"].includes(store.role)).map(store => <option key={store.store_id} value={store.store_id}>{store.name || "Unnamed business"} · {store.role}</option>)}
                </select>
              </label>
            )}
            <label style={label}>Business name<input required maxLength={160} style={field} value={profile.business_name} readOnly /></label>
            <label style={label}>Business description<textarea rows={4} maxLength={3000} style={field} value={profile.business_description} readOnly /></label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
              <label style={label}>Industry<input maxLength={120} style={field} value={profile.industry} onChange={e => update("industry", e.target.value)} /></label>
              <label style={label}>Website URL<input type="url" maxLength={500} style={field} value={profile.website_url} onChange={e => update("website_url", e.target.value)} placeholder="https://" /></label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
              <label style={label}>Contact email<input type="email" maxLength={320} style={field} value={profile.contact_email} readOnly /></label>
              <label style={label}>Contact phone<input maxLength={40} style={field} value={profile.contact_phone} readOnly /></label>
              <label style={label}>WhatsApp number<input maxLength={40} style={field} value={profile.whatsapp_number} onChange={e => update("whatsapp_number", e.target.value)} /></label>
            </div>
            <label style={label}>Brand positioning<textarea rows={2} maxLength={1500} style={field} value={profile.brand_positioning} onChange={e => update("brand_positioning", e.target.value)} placeholder="What should customers remember about your brand?" /></label>
            <label style={label}>Brand guidelines<textarea rows={3} maxLength={3000} style={field} value={profile.brand_guidelines} onChange={e => update("brand_guidelines", e.target.value)} placeholder="Visual, language and messaging rules for your brand." /></label>
            <label style={label}>Social media links (enter as a JSON object)<textarea rows={3} style={field} value={profile.social_links} onChange={e => update("social_links", e.target.value)} placeholder='{"facebook":"https://...","instagram":"https://..."}' /></label>
            <label style={label}>Marketing preferences (enter as a JSON object)<textarea rows={3} style={field} value={profile.marketing_preferences} onChange={e => update("marketing_preferences", e.target.value)} placeholder='{"channels":["facebook","whatsapp"],"cadence":"3 posts per week"}' /></label>
            <label style={label}>Who are your target customers?<textarea rows={2} maxLength={1000} style={field} value={profile.target_customers} onChange={e => update("target_customers", e.target.value)} /></label>
            <label style={label}>Target markets (comma separated)<input style={field} value={profile.target_markets.join(", ")} onChange={e => update("target_markets", e.target.value.split(",").map(x => x.trim()).filter(Boolean).slice(0,30))} /></label>
            <label style={label}>Brand voice and personality<textarea rows={2} maxLength={1000} style={field} value={profile.brand_voice} onChange={e => update("brand_voice", e.target.value)} placeholder="e.g. confident, friendly, professional, proudly South African" /></label>
            <label style={label}>Preferred languages (comma separated)<input style={field} value={profile.preferred_languages.join(", ")} onChange={e => update("preferred_languages", e.target.value.split(",").map(x => x.trim()).filter(Boolean).slice(0,30))} /></label>
            <label style={label}>Business objectives<textarea rows={2} maxLength={1500} style={field} value={profile.business_objectives} onChange={e => update("business_objectives", e.target.value)} /></label>
            <label style={label}>Approved product facts and claims<textarea rows={3} maxLength={4000} style={field} value={profile.approved_product_facts} onChange={e => update("approved_product_facts", e.target.value)} /></label>
            <label style={label}>Claims Elevate must never make<textarea rows={3} maxLength={3000} style={field} value={profile.prohibited_claims} onChange={e => update("prohibited_claims", e.target.value)} /></label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span style={{ color: "#60758A", fontSize: 11 }}>Business identity and contact details are synced from your selected Hub store.</span>
              <button disabled={saving || stores.length === 0 || !profile.store_id} type="submit" style={{ border: 0, borderRadius: 7, padding: "13px 20px", background: "#071B31", color: "#fff", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "Saving…" : "Save business profile"}</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
