"use client";

import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Product = {
  id: string;
  product_name: string;
  product_description: string;
  category: string;
  selling_price: string | number | null;
  verified_specifications: Record<string, unknown>;
  approved_benefits: string[];
};

const blank = { product_name: "", product_description: "", category: "", selling_price: "", specifications: "{}", benefits: "" };

export default function ElevateProductsPage() {
  const [token, setToken] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/elevate/products", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load products.");
    setProducts(data.products || []);
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem("ekhaya_elevate_session") || "null") as { access_token?: string } | null;
      if (!session?.access_token) { setError("Sign in to manage your product catalogue."); setLoading(false); return; }
      setToken(session.access_token);
      void load(session.access_token).catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load products.")).finally(() => setLoading(false));
    } catch { setError("Your session could not be read. Please sign in again."); setLoading(false); }
  }, [load]);

  function startEdit(product: Product) {
    setEditing(product.id);
    setForm({
      product_name: product.product_name,
      product_description: product.product_description || "",
      category: product.category || "",
      selling_price: product.selling_price === null ? "" : String(product.selling_price),
      specifications: JSON.stringify(product.verified_specifications || {}, null, 2),
      benefits: (product.approved_benefits || []).join("\n"),
    });
    setError(""); setNotice("");
  }

  function reset() { setEditing(""); setForm(blank); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      let specifications: unknown;
      try { specifications = JSON.parse(form.specifications || "{}"); } catch { throw new Error("Specifications must be valid JSON."); }
      if (!specifications || typeof specifications !== "object" || Array.isArray(specifications)) throw new Error("Specifications must be a JSON object.");
      const payload = {
        product_name: form.product_name,
        product_description: form.product_description,
        category: form.category,
        selling_price: form.selling_price,
        verified_specifications: specifications,
        approved_benefits: form.benefits.split("\n").map(x => x.trim()).filter(Boolean),
        ...(editing ? { id: editing } : {}),
      };
      const response = await fetch("/api/elevate/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save product.");
      reset(); await load(token); setNotice(editing ? "Product updated." : "Product added to your catalogue.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save product."); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this product from your Elevate catalogue?")) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/elevate/products?id=" + encodeURIComponent(id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete product.");
      await load(token); if (editing === id) reset(); setNotice("Product deleted.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete product."); }
    finally { setSaving(false); }
  }

  const field: React.CSSProperties = { width: "100%", padding: 12, border: "1px solid #CAD8E4", borderRadius: 7, color: "#071B31", background: "#fff", font: "inherit", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "grid", gap: 7, fontSize: 12, fontWeight: 800, color: "#29445B" };

  return <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Ekhaya Elevate</Link>
      <ElevateWorkspaceNav />
      <h1 style={{ fontSize: 36, letterSpacing: "-.04em", margin: "24px 0 8px" }}>Products & Services</h1>
      <p style={{ color: "#60758A", lineHeight: 1.7, margin: "0 0 22px" }}>Maintain approved product facts, prices and benefits. The Marketing Studio uses these records to avoid inventing product claims.</p>
      {error && <p role="alert" style={{ background: "#FFF1F0", color: "#9B2822", padding: 13, borderRadius: 7 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#EAF7F0", color: "#17643C", padding: 13, borderRadius: 7 }}>{notice}</p>}
      {loading ? <p>Loading catalogue…</p> : !token ? <Link href="/account/" style={{ color: "#087FAE", fontWeight: 800 }}>Sign in to continue</Link> : <>
        <form onSubmit={save} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 12, padding: 22, display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>{editing ? "Edit product or service" : "Add a product or service"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14 }}>
            <label style={label}>Name<input required maxLength={180} value={form.product_name} onChange={e => setForm(v => ({ ...v, product_name: e.target.value }))} style={field} /></label>
            <label style={label}>Category<input maxLength={120} value={form.category} onChange={e => setForm(v => ({ ...v, category: e.target.value }))} style={field} placeholder="e.g. Service, skincare, clothing" /></label>
            <label style={label}>Selling price (ZAR)<input type="number" min="0" step="0.01" value={form.selling_price} onChange={e => setForm(v => ({ ...v, selling_price: e.target.value }))} style={field} placeholder="Leave blank if not applicable" /></label>
          </div>
          <label style={label}>Description<textarea rows={3} maxLength={5000} value={form.product_description} onChange={e => setForm(v => ({ ...v, product_description: e.target.value }))} style={field} /></label>
          <label style={label}>Verified specifications (JSON object)<textarea rows={3} value={form.specifications} onChange={e => setForm(v => ({ ...v, specifications: e.target.value }))} style={field} placeholder='{"size":"250ml","material":"..."}' /></label>
          <label style={label}>Approved benefits (one per line)<textarea rows={3} value={form.benefits} onChange={e => setForm(v => ({ ...v, benefits: e.target.value }))} style={field} placeholder="Only include benefits you can substantiate." /></label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
            {editing && <button type="button" onClick={reset} style={{ border: "1px solid #CAD8E4", background: "#fff", padding: "12px 16px", borderRadius: 7 }}>Cancel edit</button>}
            <button disabled={saving} type="submit" style={{ border: 0, background: "#071B31", color: "#fff", padding: "12px 18px", borderRadius: 7, fontWeight: 800 }}>{saving ? "Saving…" : editing ? "Save changes" : "Add to catalogue"}</button>
          </div>
        </form>
        <section style={{ marginTop: 30 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><h2 style={{ fontSize: 23 }}>Your catalogue</h2><span style={{ color: "#60758A", fontSize: 12 }}>{products.length} item{products.length === 1 ? "" : "s"}</span></div>
          {products.length === 0 ? <p style={{ color: "#60758A" }}>No products or services saved yet. Add your first item above.</p> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 14 }}>
            {products.map(product => <article key={product.id} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 10, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><strong>{product.product_name}</strong><span style={{ color: "#087FAE", fontWeight: 800, whiteSpace: "nowrap" }}>{product.selling_price === null ? "Price not set" : "R" + Number(product.selling_price).toFixed(2)}</span></div>
              {product.category && <p style={{ color: "#60758A", fontSize: 11, margin: "6px 0" }}>{product.category}</p>}
              <p style={{ color: "#344B60", fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{product.product_description || "No description added."}</p>
              {product.approved_benefits?.length > 0 && <ul style={{ fontSize: 12, color: "#344B60", paddingLeft: 18 }}>{product.approved_benefits.map((benefit, i) => <li key={i}>{benefit}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}><button type="button" onClick={() => startEdit(product)} style={{ border: "1px solid #CAD8E4", background: "#fff", color: "#087FAE", padding: "8px 12px", borderRadius: 6, fontWeight: 800 }}>Edit</button><button type="button" disabled={saving} onClick={() => void remove(product.id)} style={{ border: "1px solid #E8C7C5", background: "#fff", color: "#9B2822", padding: "8px 12px", borderRadius: 6 }}>Delete</button></div>
            </article>)}
          </div>}
        </section>
      </>}
    </div>
  </main>;
}
