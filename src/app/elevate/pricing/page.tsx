"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ELEVATE_MODULES,
  ELEVATE_SETUP_FEE_ZAR,
  ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR,
} from "@/lib/elevate/subscriptions";

export default function ElevatePricingPage() {
  const [selected, setSelected] = useState<string[]>(["marketing_content"]);
  const [complete, setComplete] = useState(false);\n  const [busy, setBusy] = useState(false);\n  const [message, setMessage] = useState("");
  const total = useMemo(
    () => ELEVATE_MODULES.reduce((sum, module) => sum + (selected.includes(module.code) ? module.monthlyPrice : 0), 0),
    [selected],
  );
  const allModulesSelected = complete || selected.length === ELEVATE_MODULES.length;
  const monthlyAmount = allModulesSelected ? ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR : total;
  const toggle = (code: string, checked: boolean) => {
    setComplete(false);
    setSelected((current) => checked ? [...new Set([...current, code])] : current.filter((item) => item !== code));
  };

  return (
    <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 70px" }}>
      <div style={{ maxWidth: 1040, margin: "0 auto" }}>
        <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 800 }}>← Ekhaya Elevate</Link>
        <header style={{ padding: "48px 0 28px" }}>
          <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>SIMPLE, FLEXIBLE PRICING</p>
          <h1 style={{ fontSize: "clamp(34px, 6vw, 54px)", letterSpacing: "-.05em", margin: "10px 0" }}>Choose your Elevate tools.</h1>
          <p style={{ color: "#60758A", lineHeight: 1.8, maxWidth: 680 }}>Start with one module, combine the tools you need, or get the complete Elevate workspace.</p>
        </header>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 16, alignItems: "stretch" }}>
          {ELEVATE_MODULES.map((module) => (
            <article key={module.code} style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 13, padding: 24 }}>
              <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
                <input type="checkbox" checked={selected.includes(module.code)} onChange={(event) => toggle(module.code, event.target.checked)} style={{ marginTop: 5, width: 18, height: 18, accentColor: "#087FAE" }} />
                <span>
                  <strong style={{ display: "block", fontSize: 21 }}>{module.name}</strong>
                  <span style={{ display: "block", color: "#60758A", lineHeight: 1.7, fontSize: 13, marginTop: 8 }}>{module.description}</span>
                </span>
              </label>
              <ul style={{ color: "#344B60", fontSize: 13, lineHeight: 1.9, paddingLeft: 22, margin: "16px 0" }}>
                {module.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
              <strong style={{ fontSize: 28 }}>R49 <span style={{ fontSize: 13, color: "#60758A" }}>/ month</span></strong>
            </article>
          ))}
          <article style={{ background: "#071B31", color: "#fff", borderRadius: 13, padding: 24 }}>
            <p style={{ color: "#00A9E8", fontSize: 11, fontWeight: 900, letterSpacing: ".15em" }}>ALL THREE MODULES</p>
            <h2 style={{ fontSize: 26, margin: "12px 0 6px" }}>Elevate Complete</h2>
            <div style={{ fontSize: 42, fontWeight: 900 }}>R199 <span style={{ fontSize: 14, color: "#C5D7E5" }}>/ month</span></div>
            <p style={{ color: "#C5D7E5", lineHeight: 1.7, fontSize: 13 }}>All nine tools across the three modules, in one complete subscription.</p>
            <button type="button" onClick={() => { setComplete(true); setSelected(ELEVATE_MODULES.map((module) => module.code)); }} style={{ width: "100%", marginTop: 12, border: "1px solid #6BCBF0", background: complete ? "#087FAE" : "transparent", color: "#fff", padding: 13, borderRadius: 7, fontWeight: 800, cursor: "pointer" }}>{complete ? "Complete selected" : "Choose Complete"}</button>
          </article>
        </section>

        <section style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 13, padding: 22, marginTop: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
            <div>
              <p style={{ color: "#60758A", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", margin: 0 }}>YOUR SUBSCRIPTION</p>
              <div style={{ fontSize: 36, fontWeight: 900, marginTop: 5 }}>R{monthlyAmount.toFixed(2)} <span style={{ fontSize: 13, color: "#60758A" }}>/ month</span></div>
              <p style={{ color: "#60758A", fontSize: 12, marginBottom: 0 }}>{allModulesSelected ? "All three modules selected — Complete subscription." : selected.length + " of 3 modules selected."}</p>
              <p style={{ color: "#344B60", fontSize: 13, marginBottom: 0, marginTop: 8 }}>Once-off setup fee: <strong>R{ELEVATE_SETUP_FEE_ZAR}</strong></p>
            </div>
            <div style={{ maxWidth: 400 }}>
              <button type="button" disabled={busy || selected.length === 0} onClick={async () => {
                setBusy(true); setMessage("");
                try {
                  const raw = localStorage.getItem("ekhaya_elevate_session");
                  const session = raw ? JSON.parse(raw) as { access_token?: string } : null;
                  if (!session?.access_token) throw new Error("Please sign in to your Ekhaya Elevate account before subscribing.");
                  const response = await fetch("/api/elevate/subscription/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
                    body: JSON.stringify({ modules: selected, complete }),
                  });
                  const data = await response.json();
                  if (!response.ok) throw new Error(data.error || "Unable to start PayFast Sandbox checkout.");
                  const form = document.createElement("form");
                  form.method = "POST";
                  form.action = data.action;
                  Object.entries(data.fields as Record<string, string>).forEach(([name, value]) => {
                    const input = document.createElement("input");
                    input.type = "hidden"; input.name = name; input.value = value; form.appendChild(input);
                  });
                  document.body.appendChild(form); form.submit();
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Unable to start checkout.");
                  setBusy(false);
                }
              }} style={{ background: busy ? "#DCE6EF" : "#087FAE", color: busy ? "#60758A" : "#fff", border: 0, padding: "14px 20px", borderRadius: 7, fontWeight: 800, width: "100%", cursor: busy ? "wait" : "pointer" }}>{busy ? "Connecting to PayFast…" : "Continue to PayFast Sandbox"}</button>
              <p style={{ color: "#60758A", fontSize: 11, lineHeight: 1.6, marginBottom: 0 }}>Sandbox test checkout only. No real money is collected. The first payment includes the R99 setup fee and first month; recurring billing is R{monthlyAmount.toFixed(2)} monthly.</p>
              {message && <p role="alert" style={{ color: "#A12D2D", fontSize: 12, lineHeight: 1.5 }}>{message}</p>}
            </div>
          </div>
        </section>

        <p style={{ color: "#60758A", fontSize: 11, lineHeight: 1.7, marginTop: 18 }}>Business Profile and basic business setup remain free. AI usage is included within plan quotas. The R99 setup fee is charged once, separately from the monthly subscription. Existing customer commitments will not be changed by this pricing preview.</p>
      </div>
    </main>
  );
}
