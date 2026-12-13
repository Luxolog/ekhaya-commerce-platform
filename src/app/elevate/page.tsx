import Link from "next/link";
import {
  ELEVATE_MODULES,
  ELEVATE_SETUP_FEE_ZAR,
  ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR,
} from "@/lib/elevate/subscriptions";

const modules = [
  { number: "01", name: "Business Profile", detail: "Your brand, business details, positioning and approved facts.", href: "/elevate/profile/", status: "Profile setup" },
  { number: "02", name: "AI Marketing Studio", detail: "Create on-brand social posts, captions and promotional drafts.", href: "/elevate/content/", status: "AI drafts" },
  { number: "03", name: "Products", detail: "Maintain verified product descriptions, prices and specifications.", href: "/elevate/products/", status: "Product records" },
  { number: "04", name: "Content Calendar", detail: "Plan dates, platforms and approval status for marketing drafts.", href: "/elevate/calendar/", status: "Planning workspace" },
  { number: "05", name: "Campaigns", detail: "Organise campaign objectives, audiences, budgets and timelines.", href: "/elevate/campaigns/", status: "Campaign records" },
  { number: "06", name: "Market Intelligence", detail: "Save research questions, findings and source notes.", href: "/elevate/intelligence/", status: "Research workspace" },
  { number: "07", name: "Contacts", detail: "Manage customer records with consent and opt-out safeguards.", href: "/elevate/contacts/", status: "Contact records" },
  { number: "08", name: "Automations", detail: "Configure proposed workflows. New automations remain paused.", href: "/elevate/automations/", status: "Paused by default" },
  { number: "09", name: "Analytics", detail: "Review first-party activity recorded by Ekhaya Elevate.", href: "/elevate/analytics/", status: "Activity overview" },
  { number: "10", name: "AI Usage", detail: "View monthly request allowance and token accounting.", href: "/elevate/usage/", status: "Usage controls" },
  { number: "13", name: "Website Intelligence", detail: "Audit public websites for SEO, accessibility, content and security signals.", href: "/elevate/website-intelligence/", status: "Website audits" },
  { number: "14", name: "Competitor Intelligence", detail: "Compare prospect websites with competitors using observed public evidence.", href: "/elevate/competitor-intelligence/", status: "Competitor comparisons" },
  { number: "15", name: "Website Tracking & Analytics", detail: "Set up consent-based tracking for prospect and merchant websites, then review measured activity.", href: "/elevate/tracking/", status: "Measured analytics" },
  { number: "12", name: "Prospect Pipeline", detail: "Track leads, sales stages, estimated value and follow-up dates.", href: "/elevate/prospects/", status: "Client acquisition" },
  { number: "11", name: "Google Integrations", detail: "Securely connect Google Business Profile and Google Analytics.", href: "/elevate/integrations/", status: "Optional connections" },
];

export default function ElevatePage() {
  return (
    <main style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "0 clamp(18px, 5vw, 64px)" }}>
      <header style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <Link href="/" style={{ color: "#071B31", textDecoration: "none", fontWeight: 900, letterSpacing: ".08em" }}>EKHAYA TECHNOLOGIES</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}><a href="#pricing" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Plans & pricing ↓</a><Link href="/account/?role=elevate" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Elevate sign in →</Link></div>
      </header>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "clamp(54px, 9vw, 104px) 0 64px" }}>
        <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".2em", margin: "0 0 18px" }}>EKHAYA ELEVATE</p>
        <h1 style={{ maxWidth: 850, fontSize: "clamp(42px, 7vw, 76px)", lineHeight: 1.02, letterSpacing: "-.06em", margin: 0 }}>Make Your Brand <span style={{ color: "#079BD3" }}>Impossible to Ignore.</span></h1>
        <p style={{ maxWidth: 700, color: "#60758A", fontSize: 18, lineHeight: 1.8, margin: "24px 0 0" }}>One connected marketing workspace for South African businesses — from brand foundations and product facts to content planning, campaigns and measurable activity.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}>
          <Link href="/account/?role=elevate" style={{ background: "#071B31", color: "#fff", padding: "14px 20px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Sign in to Ekhaya Elevate</Link>
          <Link href="/elevate/profile/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Set up business profile</Link>
          <Link href="/elevate/content/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Open AI Marketing Studio</Link>
          <span style={{ border: "1px solid #C8D7E4", color: "#40566B", padding: "13px 18px", borderRadius: 7, fontSize: 13 }}>14-day free trial · No card to start</span>
        </div>
      </section>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "34px 0 80px", borderTop: "1px solid #D9E4ED" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 24, flexWrap: "wrap", alignItems: "end", marginBottom: 26 }}>
          <div><p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>ONE CONNECTED WORKSPACE</p><h2 style={{ fontSize: "clamp(30px, 4vw, 44px)", letterSpacing: "-.045em", margin: "8px 0 0" }}>Your marketing tools.</h2></div>
          <p style={{ color: "#60758A", maxWidth: 390, lineHeight: 1.7, fontSize: 14 }}>AI Marketing is a core Elevate capability — not a separate add-on. Select a workspace below to continue.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: 14 }}>
          {modules.map(module => <Link key={module.number} href={module.href} style={{ display: "block", background: "#fff", border: "1px solid #DCE6EF", borderRadius: 11, padding: 22, minHeight: 170, textDecoration: "none", color: "#071B31" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".12em" }}>{module.number} / MODULE</span><span style={{ color: "#60758A", fontSize: 10, fontWeight: 800, textAlign: "right" }}>{module.status}</span></div>
            <h3 style={{ margin: "25px 0 8px", fontSize: 21, letterSpacing: "-.03em" }}>{module.name} ↗</h3>
            <p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{module.detail}</p>
          </Link>)}
        </div>
      </section>

      <section id="pricing" style={{ maxWidth: 1180, margin: "0 auto", padding: "42px 0 76px", borderTop: "1px solid #D9E4ED", scrollMarginTop: 24 }}>
        <div style={{ maxWidth: 760, marginBottom: 28 }}>
          <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>CLEAR, FLEXIBLE PRICING</p>
          <h2 style={{ fontSize: "clamp(32px, 4.5vw, 48px)", letterSpacing: "-.05em", margin: "8px 0 12px" }}>Choose the tools your business needs.</h2>
          <p style={{ color: "#60758A", lineHeight: 1.8, fontSize: 15, margin: 0 }}>Start with one module at R49 per month, combine modules as you grow, or choose all three for one complete subscription.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 245px), 1fr))", gap: 16, alignItems: "stretch" }}>
          {ELEVATE_MODULES.map(module => <article key={module.code} style={{ display: "flex", flexDirection: "column", background: "#fff", border: "1px solid #DCE6EF", borderRadius: 13, padding: 24 }}>
            <h3 style={{ fontSize: 21, margin: 0 }}>{module.name}</h3>
            <p style={{ color: "#60758A", lineHeight: 1.7, fontSize: 13, minHeight: 66, margin: "10px 0 14px" }}>{module.description}</p>
            <ul style={{ color: "#344B60", fontSize: 13, lineHeight: 1.9, paddingLeft: 20, margin: "0 0 22px" }}>{module.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            <div style={{ marginTop: "auto", fontSize: 30, fontWeight: 900 }}>R{module.monthlyPrice}<span style={{ fontSize: 13, fontWeight: 600, color: "#60758A" }}> / month</span></div>
          </article>)}
          <article style={{ display: "flex", flexDirection: "column", background: "#071B31", color: "#fff", borderRadius: 13, padding: 24 }}>
            <p style={{ color: "#00A9E8", fontSize: 11, fontWeight: 900, letterSpacing: ".15em", margin: 0 }}>ALL THREE MODULES</p>
            <h3 style={{ fontSize: 26, margin: "12px 0 6px" }}>Elevate Complete</h3>
            <div style={{ fontSize: 42, fontWeight: 900 }}>R{ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR}<span style={{ fontSize: 14, color: "#C5D7E5" }}> / month</span></div>
            <p style={{ color: "#C5D7E5", lineHeight: 1.7, fontSize: 13 }}>All nine tools across Marketing & Content, Campaigns & Customers, and Intelligence & Insights — in one complete subscription.</p>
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
