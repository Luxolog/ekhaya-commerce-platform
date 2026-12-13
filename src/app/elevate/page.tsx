import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ELEVATE_MODULES,
  ELEVATE_SETUP_FEE_ZAR,
  ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR,
} from "@/lib/elevate/subscriptions";

const workspaces = [
  {
    number: "01",
    name: "Business Profile",
    eyebrow: "YOUR FOUNDATION",
    description: "Set up your business once. Reuse approved brand facts across your marketing.",
    free: true,
    tools: [
      { name: "Business Profile", detail: "Brand, business details and positioning", href: "/elevate/profile/" },
    ],
  },
  {
    number: "02",
    name: "Marketing Studio",
    eyebrow: "CREATE CONTENT",
    description: "Create consistent marketing content using your business profile and verified product information.",
    tools: [
      { name: "AI Marketing Studio", detail: "Social posts, captions and promotions", href: "/elevate/content/" },
      { name: "Products & Services", detail: "Approved descriptions, prices and specifications", href: "/elevate/products/" },
    ],
  },
  {
    number: "03",
    name: "Marketing Planner",
    eyebrow: "PLAN YOUR WORK",
    description: "Keep campaigns and content plans together. Everything stays in draft until you approve it.",
    tools: [
      { name: "Content Calendar", detail: "Plan dates, platforms and draft approvals", href: "/elevate/calendar/" },
      { name: "Campaigns", detail: "Objectives, audiences, budgets and timelines", href: "/elevate/campaigns/" },
      { name: "Automations", detail: "Paused-by-default workflow suggestions", href: "/elevate/automations/" },
    ],
  },
  {
    number: "04",
    name: "Customers & Leads",
    eyebrow: "BUILD RELATIONSHIPS",
    description: "Keep customer contacts, consent and sales follow-ups in one simple place.",
    tools: [
      { name: "Contacts", detail: "Customer records, consent and opt-outs", href: "/elevate/contacts/" },
      { name: "Prospect Pipeline", detail: "Lead stages, estimated value and follow-ups", href: "/elevate/prospects/" },
    ],
  },
  {
    number: "05",
    name: "Business Intelligence",
    eyebrow: "RESEARCH & IMPROVE",
    description: "Understand your market and assess websites using public, observable information.",
    tools: [
      { name: "Market Intelligence", detail: "Research questions, findings and notes", href: "/elevate/intelligence/" },
      { name: "Website Intelligence", detail: "SEO, accessibility, content and security audits", href: "/elevate/website-intelligence/" },
      { name: "Competitor Intelligence", detail: "Evidence-based competitor comparisons", href: "/elevate/competitor-intelligence/" },
    ],
  },
  {
    number: "06",
    name: "Analytics",
    eyebrow: "MEASURE PROGRESS",
    description: "Review activity recorded by Elevate and consent-based tracking from connected websites.",
    tools: [
      { name: "Business Analytics", detail: "Your Elevate activity overview", href: "/elevate/analytics/" },
      { name: "Website Tracking", detail: "Consent-based website measurement", href: "/elevate/tracking/" },
    ],
  },
];

const utilityLinks = [
  { name: "Google Integrations", detail: "Connect optional Google services", href: "/elevate/integrations/" },
  { name: "Plans & Pricing", detail: "Compare subscriptions", href: "#pricing" },
];

const cardStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  background: "#fff",
  border: "1px solid #DCE6EF",
  borderRadius: 13,
  padding: 22,
  minWidth: 0,
};

export default function ElevatePage() {
  return (
    <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "0 clamp(18px, 5vw, 64px)" }}>
      <header style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <Link href="/" style={{ color: "#071B31", textDecoration: "none", fontWeight: 900, letterSpacing: ".08em" }}>EKHAYA TECHNOLOGIES</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <a href="#pricing" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Plans & pricing ↓</a>
          <Link href="/account/?role=elevate" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Elevate sign in →</Link>
        </div>
      </header>

      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "clamp(54px, 9vw, 104px) 0 64px" }}>
        <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".2em", margin: "0 0 18px" }}>EKHAYA ELEVATE</p>
        <h1 style={{ maxWidth: 850, fontSize: "clamp(42px, 7vw, 76px)", lineHeight: 1.02, letterSpacing: "-.06em", margin: 0 }}>Make Your Brand <span style={{ color: "#079BD3" }}>Impossible to Ignore.</span></h1>
        <p style={{ maxWidth: 700, color: "#60758A", fontSize: 18, lineHeight: 1.8, margin: "24px 0 0" }}>One connected marketing workspace for South African businesses — from brand foundations and product facts to content planning, customer relationships and measurable activity.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}>
          <Link href="/account/?role=elevate&mode=signup" style={{ background: "#071B31", color: "#fff", padding: "14px 20px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Create your free account</Link>\n          <Link href="/account/?role=elevate" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Sign in</Link>
          <Link href="/account/?role=elevate&mode=signup" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Start your free business profile</Link>
          <span style={{ border: "1px solid #C8D7E4", color: "#40566B", padding: "13px 18px", borderRadius: 7, fontSize: 13 }}>14-day free trial · No card to start</span>
        </div>
      </section>

      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "34px 0 58px", borderTop: "1px solid #D9E4ED" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 24, flexWrap: "wrap", alignItems: "end", marginBottom: 26 }}>
          <div>
            <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em", margin: 0 }}>SIX CLEAR WORKSPACES</p>
            <h2 style={{ fontSize: "clamp(30px, 4vw, 44px)", letterSpacing: "-.045em", margin: "8px 0 0" }}>Everything in its place.</h2>
          </div>
          <p style={{ color: "#60758A", maxWidth: 390, lineHeight: 1.7, fontSize: 14, margin: 0 }}>Related tools are grouped together, so you can focus on the work instead of navigating a long list of modules.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 16, alignItems: "stretch" }}>
          {workspaces.map((workspace) => (
            <article key={workspace.number} style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".13em" }}>{workspace.number} / WORKSPACE</span>
                {workspace.free && <span style={{ background: "#E8F6EF", color: "#17643C", borderRadius: 20, padding: "5px 9px", fontSize: 10, fontWeight: 800 }}>FREE</span>}
              </div>
              <p style={{ color: "#71869A", fontSize: 9, fontWeight: 900, letterSpacing: ".15em", margin: "22px 0 7px" }}>{workspace.eyebrow}</p>
              <h3 style={{ fontSize: 22, letterSpacing: "-.035em", margin: 0 }}>{workspace.name}</h3>
              <p style={{ color: "#60758A", fontSize: 12, lineHeight: 1.7, margin: "9px 0 18px", minHeight: 42 }}>{workspace.description}</p>
              <div style={{ display: "grid", gap: 8, marginTop: "auto" }}>
                {workspace.tools.map((tool) => (
                  <Link key={tool.href} href={tool.href} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, border: "1px solid #E5EDF3", borderRadius: 8, padding: "11px 12px", textDecoration: "none", color: "#071B31", background: "#FBFDFF" }}>
                    <span>
                      <strong style={{ display: "block", fontSize: 12 }}>{tool.name}</strong>
                      <small style={{ display: "block", color: "#71869A", fontSize: 10, lineHeight: 1.5, marginTop: 3 }}>{tool.detail}</small>
                    </span>
                    <span aria-hidden="true" style={{ color: "#079BD3", fontSize: 17, flexShrink: 0 }}>↗</span>
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>

        <section aria-label="Additional settings" style={{ marginTop: 20, padding: "18px 20px", border: "1px solid #DCE6EF", borderRadius: 11, background: "#EAF3F8" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <strong style={{ fontSize: 13 }}>Account & connected services</strong>
              <p style={{ margin: "4px 0 0", color: "#60758A", fontSize: 11 }}>Optional settings and usage information — not extra workspaces.</p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {utilityLinks.map((item) => (
                <Link key={item.name} href={item.href} title={item.detail} style={{ color: "#087FAE", fontSize: 11, fontWeight: 800, textDecoration: "none", padding: "8px 10px", borderRadius: 7, background: "#fff", border: "1px solid #D5E4ED" }}>{item.name} →</Link>
              ))}
            </div>
          </div>
        </section>
      </section>

      <section id="pricing" style={{ maxWidth: 1180, margin: "0 auto", padding: "42px 0 76px", borderTop: "1px solid #D9E4ED", scrollMarginTop: 24 }}>
        <div style={{ maxWidth: 760, marginBottom: 28 }}>
          <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>CLEAR, FLEXIBLE PRICING</p>
          <h2 style={{ fontSize: "clamp(32px, 4.5vw, 48px)", letterSpacing: "-.05em", margin: "8px 0 12px" }}>Choose the tools your business needs.</h2>
          <p style={{ color: "#60758A", lineHeight: 1.8, fontSize: 15, margin: 0 }}>Start with one subscription group at R49 per month, combine groups as you grow, or choose all three for one complete subscription.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 245px), 1fr))", gap: 16, alignItems: "stretch" }}>
          {ELEVATE_MODULES.map(module => (
            <article key={module.code} style={{ display: "flex", flexDirection: "column", background: "#fff", border: "1px solid #DCE6EF", borderRadius: 13, padding: 24 }}>
              <h3 style={{ fontSize: 21, margin: 0 }}>{module.name}</h3>
              <p style={{ color: "#60758A", lineHeight: 1.7, fontSize: 13, minHeight: 66, margin: "10px 0 14px" }}>{module.description}</p>
              <ul style={{ color: "#344B60", fontSize: 13, lineHeight: 1.9, paddingLeft: 20, margin: "0 0 22px" }}>{module.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
              <div style={{ marginTop: "auto", fontSize: 30, fontWeight: 900 }}>R{module.monthlyPrice}<span style={{ fontSize: 13, fontWeight: 600, color: "#60758A" }}> / month</span></div>
            </article>
          ))}
          <article style={{ display: "flex", flexDirection: "column", background: "#071B31", color: "#fff", borderRadius: 13, padding: 24 }}>
            <p style={{ color: "#00A9E8", fontSize: 11, fontWeight: 900, letterSpacing: ".15em", margin: 0 }}>ALL THREE SUBSCRIPTION GROUPS</p>
            <h3 style={{ fontSize: 26, margin: "12px 0 6px" }}>Elevate Complete</h3>
            <div style={{ fontSize: 42, fontWeight: 900 }}>R{ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR}<span style={{ fontSize: 14, color: "#C5D7E5" }}> / month</span></div>
            <p style={{ color: "#C5D7E5", lineHeight: 1.7, fontSize: 13 }}>All nine included tools across Marketing & Content, Campaigns & Customers, and Intelligence & Insights — organised into six simple workspaces.</p>
            <Link href="/account/?role=elevate" style={{ display: "block", textAlign: "center", marginTop: "auto", border: "1px solid #6BCBF0", color: "#fff", textDecoration: "none", padding: 13, borderRadius: 7, fontWeight: 800 }}>Get started →</Link>
          </article>
        </div>
        <div style={{ background: "#E8F4FA", border: "1px solid #D3E7F1", borderRadius: 10, padding: "18px 20px", marginTop: 18 }}>
          <p style={{ color: "#071B31", fontSize: 13, lineHeight: 1.7, margin: 0 }}><strong>Once-off setup fee: R{ELEVATE_SETUP_FEE_ZAR}.</strong> This is charged once, separately from your monthly subscription. Business Profile and basic business setup remain free. AI usage is included within plan quotas.</p>
        </div>
        <p style={{ color: "#60758A", fontSize: 11, lineHeight: 1.7, marginTop: 14 }}>A 14-day free trial is available. Subscription checkout and recurring billing will only be enabled when payment setup is ready and you explicitly authorise a payment.</p>
      </section>
      <footer style={{ maxWidth: 1180, margin: "0 auto", borderTop: "1px solid #D9E4ED", padding: "24px 0 36px", color: "#60758A", fontSize: 12 }}>Ekhaya Technologies · Practical digital tools for growing businesses.</footer>
    </main>
  );
}
