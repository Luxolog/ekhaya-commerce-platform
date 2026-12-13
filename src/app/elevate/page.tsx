import Link from "next/link";

const modules = [
  { number: "01", name: "Business Profile", detail: "Set your brand story, audience, voice and approved business facts.", href: "/elevate/profile/", group: "Build your foundation", icon: "◈", accent: "#00A9E8" },
  { number: "02", name: "Marketing Studio", detail: "Create polished social posts, promotions and marketing drafts.", href: "/elevate/content/", group: "Create and market", icon: "✦", accent: "#168DD2" },
  { number: "03", name: "Products", detail: "Keep product details, prices and approved benefits organised.", href: "/elevate/products/", group: "Build your foundation", icon: "▣", accent: "#16A6A0" },
  { number: "04", name: "Content Calendar", detail: "Plan your content and keep upcoming activity on track.", href: "/elevate/calendar/", group: "Create and market", icon: "▦", accent: "#168DD2" },
  { number: "05", name: "Campaigns", detail: "Organise campaign goals, audiences, budgets and timelines.", href: "/elevate/campaigns/", group: "Create and market", icon: "➤", accent: "#168DD2" },
  { number: "06", name: "Market Intelligence", detail: "Explore business questions and save research findings.", href: "/elevate/intelligence/", group: "Understand and grow", icon: "⌕", accent: "#00A9E8" },
  { number: "07", name: "Contacts", detail: "Manage customer relationships and marketing consent.", href: "/elevate/contacts/", group: "Understand and grow", icon: "♧", accent: "#16A6A0" },
  { number: "08", name: "Automations", detail: "Set up proposed workflows. New rules stay paused until enabled.", href: "/elevate/automations/", group: "Understand and grow", icon: "⟳", accent: "#16A6A0" },
  { number: "09", name: "Analytics", detail: "Review activity recorded by your Ekhaya workspace.", href: "/elevate/analytics/", group: "Understand and grow", icon: "▥", accent: "#00A9E8" },
  { number: "10", name: "Elevate Usage", detail: "See your plan allowance and monthly usage.", href: "/elevate/usage/", group: "Manage your workspace", icon: "◷", accent: "#647B95" },
  { number: "11", name: "Google Integrations", detail: "Connect supported Google services when you choose.", href: "/elevate/integrations/", group: "Manage your workspace", icon: "G", accent: "#647B95" },
  { number: "12", name: "Prospect Pipeline", detail: "Organise potential customers, sales stages and follow-ups.", href: "/elevate/prospects/", group: "Understand and grow", icon: "⇢", accent: "#16A6A0" },
  { number: "13", name: "Website Intelligence", detail: "Audit public websites for performance and improvement opportunities.", href: "/elevate/website-intelligence/", group: "Understand and grow", icon: "◎", accent: "#00A9E8" },
  { number: "14", name: "Competitor Intelligence", detail: "Compare websites using available public evidence.", href: "/elevate/competitor-intelligence/", group: "Understand and grow", icon: "◇", accent: "#16A6A0" },
  { number: "15", name: "Website Tracking", detail: "Set up consent-based tracking and review measured activity.", href: "/elevate/tracking/", group: "Manage your workspace", icon: "⌁", accent: "#647B95" },
];
const groups = ["Build your foundation", "Create and market", "Understand and grow", "Manage your workspace"];

export default function ElevatePage() {
  return (
    <main className="elevate-workspace" style={{ minHeight: "100vh", color: "#071B31" }}>
      <header style={{ background: "#fff", borderBottom: "1px solid #DCE8F1" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "17px clamp(18px,4vw,48px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none", color: "#071B31" }}>
            <span style={{ width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: 11, background: "#071B31", color: "#00C1F2", fontSize: 22, fontWeight: 900 }}>E</span>
            <span><strong style={{ display: "block", fontSize: 16, letterSpacing: "-.03em" }}>EKHAYA TECHNOLOGIES</strong><small style={{ color: "#60758A", fontSize: 11 }}>Ekhaya Elevate</small></span>
          </Link>
          <nav style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <Link href="/elevate/pricing/" style={{ color: "#087FAE", fontSize: 13, fontWeight: 800 }}>Plans & pricing</Link>
            <Link href="/account/" style={{ background: "#071B31", color: "#fff", padding: "11px 16px", borderRadius: 9, fontSize: 13, fontWeight: 800 }}>Sign in / Get started</Link>
          </nav>
        </div>
      </header>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "clamp(22px,4vw,44px) clamp(18px,4vw,48px) 72px" }}>
        <section style={{ position: "relative", overflow: "hidden", borderRadius: 22, padding: "clamp(28px,5vw,58px)", color: "#fff", background: "linear-gradient(115deg,#071B31 0%,#0A3156 68%,#087FAE 100%)", boxShadow: "0 18px 42px rgba(7,27,49,.14)" }}>
          <div style={{ position: "absolute", width: 310, height: 310, borderRadius: "50%", right: -80, top: -140, border: "1px solid rgba(0,193,242,.28)", boxShadow: "0 0 0 32px rgba(0,193,242,.045),0 0 0 68px rgba(0,193,242,.035)" }} />
          <div style={{ position: "relative", maxWidth: 760 }}>
            <p style={{ margin: "0 0 14px", color: "#56D9F7", fontSize: 11, fontWeight: 900, letterSpacing: ".2em" }}>EKHAYA ELEVATE · YOUR BUSINESS WORKSPACE</p>
            <h1 style={{ margin: 0, maxWidth: 720, color: "#fff", fontSize: "clamp(34px,5.4vw,62px)", lineHeight: 1.04, letterSpacing: "-.055em" }}>Grow your business with clarity and confidence.</h1>
            <p style={{ maxWidth: 640, margin: "18px 0 0", color: "#D4E7F4", fontSize: "clamp(14px,1.6vw,17px)", lineHeight: 1.75 }}>Bring your brand, marketing, customers and business insights together. Choose a tool, take one clear next step, and keep everything organised in one place.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 11, marginTop: 26 }}>
              <Link href="/elevate/profile/" style={{ background: "#00B7E8", color: "#06223A", borderRadius: 9, padding: "13px 18px", fontSize: 13, fontWeight: 900 }}>Set up your business profile <span aria-hidden="true">→</span></Link>
              <Link href="/elevate/content/" style={{ border: "1px solid rgba(255,255,255,.38)", color: "#fff", borderRadius: 9, padding: "12px 17px", fontSize: 13, fontWeight: 800 }}>Open Marketing Studio</Link>
            </div>
          </div>
        </section>
        <section style={{ marginTop: 34 }}>
          <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
            <div><p style={{ margin: 0, color: "#087FAE", fontSize: 10, fontWeight: 900, letterSpacing: ".18em" }}>YOUR WORKSPACE</p><h2 style={{ margin: "7px 0 0", fontSize: "clamp(24px,3vw,34px)", letterSpacing: "-.04em" }}>Everything you need, in one place.</h2></div>
            <p style={{ margin: 0, maxWidth: 350, color: "#60758A", fontSize: 13, lineHeight: 1.65 }}>Start with your business profile, then explore the tools as your business grows.</p>
          </div>
          {groups.map(group => <section key={group} style={{ marginTop: 26 }}>
            <h3 style={{ margin: "0 0 13px", fontSize: 16, color: "#29445B" }}>{group}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,245px),1fr))", gap: 13 }}>
              {modules.filter(m => m.group === group).map(module => <Link key={module.number} href={module.href} className="elevate-module-card" style={{ display: "flex", flexDirection: "column", minHeight: 174, padding: 19, border: "1px solid #DCE8F1", borderRadius: 15, background: "#fff", color: "#071B31", textDecoration: "none", boxShadow: "0 5px 18px rgba(7,27,49,.035)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 12, background: module.accent + "18", color: module.accent, fontSize: 22, fontWeight: 900 }}>{module.icon}</span>
                  <span style={{ color: "#8A9BAB", fontSize: 10, fontWeight: 900, letterSpacing: ".12em" }}>{module.number}</span>
                </div>
                <h4 style={{ margin: "17px 0 6px", fontSize: 17, letterSpacing: "-.025em" }}>{module.name}</h4>
                <p style={{ margin: 0, color: "#60758A", fontSize: 12, lineHeight: 1.65, flex: 1 }}>{module.detail}</p>
                <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, color: "#087FAE", fontSize: 12, fontWeight: 900 }}>Open workspace <span aria-hidden="true">↗</span></span>
              </Link>)}
            </div>
          </section>)}
        </section>
        <section style={{ marginTop: 38, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 14 }}>
          <div style={{ padding: 23, border: "1px solid #DCE8F1", borderRadius: 15, background: "#fff" }}>
            <p style={{ margin: 0, color: "#087FAE", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>A GOOD PLACE TO START</p>
            <h3 style={{ margin: "8px 0", fontSize: 21 }}>Tell Elevate about your business.</h3>
            <p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.7 }}>Your business profile helps keep your marketing drafts and business insights grounded in the information you approve.</p>
            <Link href="/elevate/profile/" style={{ display: "inline-block", marginTop: 7, color: "#087FAE", fontWeight: 900, fontSize: 13 }}>Complete business profile →</Link>
          </div>
          <div style={{ padding: 23, borderRadius: 15, color: "#fff", background: "linear-gradient(135deg,#092746,#07547A)" }}>
            <p style={{ margin: 0, color: "#5ADCF8", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>SIMPLE PRICING</p>
            <h3 style={{ margin: "8px 0", color: "#fff", fontSize: 21 }}>Choose a plan that suits your business.</h3>
            <p style={{ color: "#D4E7F4", fontSize: 13, lineHeight: 1.7 }}>Review the current Elevate plans, allowances and activation details before subscribing.</p>
            <Link href="/elevate/pricing/" style={{ display: "inline-block", marginTop: 7, color: "#5ADCF8", fontWeight: 900, fontSize: 13 }}>View plans and pricing →</Link>
          </div>
        </section>
        <footer style={{ marginTop: 38, paddingTop: 20, borderTop: "1px solid #DCE8F1", color: "#718397", fontSize: 12 }}>Ekhaya Technologies · Practical digital tools for growing South African businesses.</footer>
      </div>
    </main>
  );
}
