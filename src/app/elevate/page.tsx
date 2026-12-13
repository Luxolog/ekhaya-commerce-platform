import Link from "next/link";

const modules = [
  { number: "01", name: "Business Profile", detail: "Your brand, business details, positioning and approved facts.", href: "/elevate/profile/", status: "Profile setup" },
  { number: "02", name: "Elevate Marketing Studio", detail: "Create on-brand social posts, captions and promotional drafts.", href: "/elevate/content/", status: "Marketing drafts" },
  { number: "03", name: "Products", detail: "Maintain verified product descriptions, prices and specifications.", href: "/elevate/products/", status: "Product records" },
  { number: "04", name: "Content Calendar", detail: "Plan dates, platforms and approval status for marketing drafts.", href: "/elevate/calendar/", status: "Planning workspace" },
  { number: "05", name: "Campaigns", detail: "Organise campaign objectives, audiences, budgets and timelines.", href: "/elevate/campaigns/", status: "Campaign records" },
  { number: "06", name: "Market Intelligence", detail: "Save research questions, findings and source notes.", href: "/elevate/intelligence/", status: "Research workspace" },
  { number: "07", name: "Contacts", detail: "Manage customer records with consent and opt-out safeguards.", href: "/elevate/contacts/", status: "Contact records" },
  { number: "08", name: "Automations", detail: "Configure proposed workflows. New automations remain paused.", href: "/elevate/automations/", status: "Paused by default" },
  { number: "09", name: "Analytics", detail: "Review first-party activity recorded by Ekhaya Elevate.", href: "/elevate/analytics/", status: "Activity overview" },
  { number: "10", name: "Elevate Usage", detail: "View monthly request allowance and token accounting.", href: "/elevate/usage/", status: "Usage controls" },
  { number: "13", name: "Website Intelligence", detail: "Audit public websites for SEO, accessibility, content and security signals.", href: "/elevate/website-intelligence/", status: "Website audits" },
  { number: "14", name: "Competitor Intelligence", detail: "Compare prospect websites with competitors using observed public evidence.", href: "/elevate/competitor-intelligence/", status: "Competitor comparisons" },
  { number: "15", name: "Website Tracking & Analytics", detail: "Set up consent-based tracking for prospect and merchant websites, then review measured activity.", href: "/elevate/tracking/", status: "Measured analytics" },
  { number: "12", name: "Prospect Pipeline", detail: "Track leads, sales stages, estimated value and follow-up dates.", href: "/elevate/prospects/", status: "Client acquisition" },
  { number: "11", name: "Google Integrations", detail: "Securely connect Google Business Profile and Google Analytics.", href: "/elevate/integrations/", status: "Optional connections" },
];

export default function ElevatePage() {
  return (
    <main className="elevate-workspace" style={{ minHeight: "100vh", background: "#F3F7FB", color: "#071B31", padding: "0 clamp(18px, 5vw, 64px)" }}>
      <header style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <Link href="/" style={{ color: "#071B31", textDecoration: "none", fontWeight: 900, letterSpacing: ".08em" }}>EKHAYA TECHNOLOGIES</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}><Link href="/elevate/pricing/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>View plans & pricing →</Link><Link href="/account/" style={{ color: "#087FAE", textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Ekhaya account →</Link></div>
      </header>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "clamp(54px, 9vw, 104px) 0 64px" }}>
        <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".2em", margin: "0 0 18px" }}>EKHAYA ELEVATE</p>
        <h1 style={{ maxWidth: 850, fontSize: "clamp(42px, 7vw, 76px)", lineHeight: 1.02, letterSpacing: "-.06em", margin: 0 }}>Make Your Brand <span style={{ color: "#079BD3" }}>Impossible to Ignore.</span></h1>
        <p style={{ maxWidth: 700, color: "#60758A", fontSize: 18, lineHeight: 1.8, margin: "24px 0 0" }}>One connected marketing workspace for South African businesses — from brand foundations and product facts to content planning, campaigns and measurable activity.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}>
          <Link href="/account/" style={{ background: "#071B31", color: "#fff", padding: "14px 20px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Sign in to your Ekhaya account</Link>
          <Link href="/elevate/profile/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Set up business profile</Link>
          <Link href="/elevate/content/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Open Elevate Marketing Studio</Link>
          <span style={{ border: "1px solid #C8D7E4", color: "#40566B", padding: "13px 18px", borderRadius: 7, fontSize: 13 }}>14-day free trial · No card to start</span>
        </div>
      </section>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "34px 0 80px", borderTop: "1px solid #D9E4ED" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 24, flexWrap: "wrap", alignItems: "end", marginBottom: 26 }}>
          <div><p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>ONE CONNECTED WORKSPACE</p><h2 style={{ fontSize: "clamp(30px, 4vw, 44px)", letterSpacing: "-.045em", margin: "8px 0 0" }}>Your marketing tools.</h2></div>
          <p style={{ color: "#60758A", maxWidth: 390, lineHeight: 1.7, fontSize: 14 }}>Everything works together in one connected Elevate workspace. Select a workspace below to continue.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: 14 }}>
          {modules.map(module => <Link key={module.number} href={module.href} style={{ display: "block", background: "#fff", border: "1px solid #DCE6EF", borderRadius: 11, padding: 22, minHeight: 170, textDecoration: "none", color: "#071B31" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".12em" }}>{module.number} / MODULE</span><span style={{ color: "#60758A", fontSize: 10, fontWeight: 800, textAlign: "right" }}>{module.status}</span></div>
            <h3 style={{ margin: "25px 0 8px", fontSize: 21, letterSpacing: "-.03em" }}>{module.name} ↗</h3>
            <p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{module.detail}</p>
          </Link>)}
        </div>
      </section>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "34px 0 72px", borderTop: "1px solid #D9E4ED", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: 24 }}>
        <div><p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>SIMPLE PRICING</p><h2 style={{ fontSize: 34, margin: "8px 0" }}>One plan. All the tools.</h2><p style={{ color: "#60758A", lineHeight: 1.7, fontSize: 14 }}>Start with a 14-day trial. Activate when you are ready. Recurring billing requires your explicit authorisation.</p></div>
        <div style={{ background: "#071B31", color: "#fff", borderRadius: 12, padding: 26 }}>
          <p style={{ color: "#00A9E8", fontSize: 11, fontWeight: 900, letterSpacing: ".16em" }}>EKHAYA ELEVATE</p>
          <div style={{ fontSize: 42, fontWeight: 900, letterSpacing: "-.05em" }}>R99 <span style={{ fontSize: 14, fontWeight: 600, color: "#C5D7E5" }}>/ month</span></div>
          <p style={{ color: "#C5D7E5", fontSize: 14, lineHeight: 1.7 }}>R199 once-off activation after your free trial. No payment details required to begin the 14-day trial.</p>
        </div>
      </section>
      <footer style={{ maxWidth: 1180, margin: "0 auto", borderTop: "1px solid #D9E4ED", padding: "24px 0 36px", color: "#60758A", fontSize: 12 }}>Ekhaya Technologies · Practical digital tools for growing businesses.</footer>
    </main>
  );
}
