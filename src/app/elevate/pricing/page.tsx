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
  const [complete, setComplete] = useState(false);

  const selectedModules = useMemo(
    () => ELEVATE_MODULES.filter((module) => selected.includes(module.code)),
    [selected],
  );
  const isComplete = complete || selected.length === ELEVATE_MODULES.length;
  const monthlyAmount = isComplete
    ? ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR
    : selectedModules.reduce((sum, module) => sum + module.monthlyPrice, 0);

  function toggleModule(code: string, checked: boolean) {
    setComplete(false);
    setSelected((current) =>
      checked ? [...new Set([...current, code])] : current.filter((item) => item !== code),
    );
  }

  function chooseComplete() {
    setComplete(true);
    setSelected(ELEVATE_MODULES.map((module) => module.code));
  }

  return (
    <main className="elevate-workspace" style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "28px 18px 72px" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <Link href="/elevate/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 800 }}>← Back to Ekhaya Elevate</Link>

        <header style={{ padding: "44px 0 30px", maxWidth: 760 }}>
          <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>CLEAR, FLEXIBLE PRICING</p>
          <h1 style={{ fontSize: "clamp(34px, 6vw, 54px)", letterSpacing: "-.05em", lineHeight: 1.05, margin: "10px 0 14px" }}>The tools to move your business forward.</h1>
          <p style={{ color: "#60758A", lineHeight: 1.8, margin: 0 }}>Choose one area to start, combine the tools you need, or bring all nine Elevate tools together in one complete plan.</p>
        </header>

        <section aria-label="Elevate modules" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,290px),1fr))", gap: 16, alignItems: "stretch" }}>
          {ELEVATE_MODULES.map((module, index) => {
            const checked = selected.includes(module.code);
            return (
              <article key={module.code} style={{ background: "#fff", border: checked ? "2px solid #0789BA" : "1px solid #DCE6EF", borderRadius: 16, padding: 24, boxShadow: checked ? "0 12px 32px rgba(8,127,174,.09)" : "0 5px 20px rgba(7,27,49,.035)" }}>
                <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer" }}>
                  <input type="checkbox" checked={checked} onChange={(event) => toggleModule(module.code, event.target.checked)} style={{ marginTop: 5, width: 19, height: 19, accentColor: "#087FAE", flexShrink: 0 }} />
                  <span>
                    <span style={{ display: "block", color: "#079BD3", fontSize: 10, fontWeight: 900, letterSpacing: ".14em" }}>MODULE 0{index + 1}</span>
                    <strong style={{ display: "block", fontSize: 21, marginTop: 6 }}>{module.name}</strong>
                    <span style={{ display: "block", color: "#60758A", lineHeight: 1.7, fontSize: 13, marginTop: 8 }}>{module.description}</span>
                  </span>
                </label>
                <ul style={{ color: "#344B60", fontSize: 13, lineHeight: 1.9, paddingLeft: 22, margin: "18px 0 20px" }}>
                  {module.features.map((feature) => <li key={feature}>{feature}</li>)}
                </ul>
                <div style={{ borderTop: "1px solid #E8EEF4", paddingTop: 16 }}>
                  <strong style={{ fontSize: 30 }}>R{module.monthlyPrice}</strong>
                  <span style={{ color: "#60758A", fontSize: 13 }}> / month</span>
                </div>
              </article>
            );
          })}

          <article style={{ background: "#071B31", color: "#fff", border: complete ? "2px solid #35BCEB" : "1px solid #173B59", borderRadius: 16, padding: 25, display: "flex", flexDirection: "column" }}>
            <p style={{ color: "#48C7F2", fontSize: 10, fontWeight: 900, letterSpacing: ".16em", margin: 0 }}>BEST VALUE · FULL WORKSPACE</p>
            <h2 style={{ fontSize: 27, margin: "14px 0 4px" }}>Elevate Complete</h2>
            <div style={{ fontSize: 43, fontWeight: 900, letterSpacing: "-.04em" }}>R{ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR}<span style={{ fontSize: 14, color: "#C5D7E5", fontWeight: 600 }}> / month</span></div>
            <p style={{ color: "#C5D7E5", lineHeight: 1.75, fontSize: 13 }}>All three modules and all nine tools in one subscription.</p>
            <ul style={{ color: "#E3EEF6", fontSize: 13, lineHeight: 1.9, paddingLeft: 20, margin: "4px 0 22px" }}>
              {ELEVATE_MODULES.map((module) => <li key={module.code}>{module.name}</li>)}
            </ul>
            <button type="button" onClick={chooseComplete} style={{ marginTop: "auto", border: "1px solid #66D2F5", background: complete ? "#087FAE" : "transparent", color: "#fff", padding: 13, borderRadius: 8, fontWeight: 800, cursor: "pointer" }}>
              {complete ? "Complete plan selected" : "Choose Elevate Complete"}
            </button>
          </article>
        </section>

        <section aria-label="Your selected plan" style={{ background: "#fff", border: "1px solid #DCE6EF", borderRadius: 16, padding: 24, marginTop: 20, boxShadow: "0 8px 26px rgba(7,27,49,.04)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
            <div>
              <p style={{ color: "#60758A", fontSize: 10, fontWeight: 900, letterSpacing: ".14em", margin: 0 }}>YOUR SELECTION</p>
              <div style={{ fontSize: 38, fontWeight: 900, marginTop: 5, letterSpacing: "-.04em" }}>R{monthlyAmount.toFixed(2)} <span style={{ fontSize: 13, color: "#60758A", fontWeight: 600 }}>/ month</span></div>
              <p style={{ color: "#60758A", fontSize: 12, margin: "4px 0 0" }}>
                {selected.length === 0 ? "No modules selected yet." : isComplete ? "Elevate Complete · all 3 modules selected." : selected.length + " of 3 modules selected."}
              </p>
              <p style={{ color: "#344B60", fontSize: 13, margin: "12px 0 0" }}>Once-off setup fee: <strong>R{ELEVATE_SETUP_FEE_ZAR.toFixed(2)}</strong></p>
              <p style={{ color: "#60758A", fontSize: 11, margin: "4px 0 0" }}>The setup fee is separate from your monthly subscription.</p>
            </div>
            <div style={{ width: "min(100%,350px)" }}>
              <Link href="/elevate/" style={{ display: "block", textAlign: "center", background: "#087FAE", color: "#fff", textDecoration: "none", padding: "14px 18px", borderRadius: 8, fontWeight: 800 }}>
                Continue to Ekhaya Elevate
              </Link>
              <p style={{ color: "#60758A", fontSize: 11, lineHeight: 1.65, margin: "10px 0 0" }}>You can review your selection here. Online subscription payment is not enabled yet, so this page will not charge you.</p>
            </div>
          </div>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,250px),1fr))", gap: 14, marginTop: 18 }}>
          <div style={{ background: "#EAF4FA", borderRadius: 12, padding: 18 }}>
            <strong style={{ fontSize: 14 }}>Start with the basics</strong>
            <p style={{ color: "#526B80", fontSize: 12, lineHeight: 1.7, margin: "7px 0 0" }}>Business Profile and basic business setup remain free.</p>
          </div>
          <div style={{ background: "#EAF4FA", borderRadius: 12, padding: 18 }}>
            <strong style={{ fontSize: 14 }}>Your plan, your choice</strong>
            <p style={{ color: "#526B80", fontSize: 12, lineHeight: 1.7, margin: "7px 0 0" }}>Choose a module now and add more tools as your business grows.</p>
          </div>
          <div style={{ background: "#EAF4FA", borderRadius: 12, padding: 18 }}>
            <strong style={{ fontSize: 14 }}>Existing customers</strong>
            <p style={{ color: "#526B80", fontSize: 12, lineHeight: 1.7, margin: "7px 0 0" }}>Existing customer commitments will not be changed by this pricing page.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
