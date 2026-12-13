import Link from "next/link";

const benefits = [
  ["01", "Reach more businesses", "Connect your organisation and network with entrepreneurs and businesses looking for practical digital solutions."],
  ["02", "Create shared opportunities", "Explore business development, community initiatives, events, workshops and knowledge-sharing with Ekhaya."],
  ["03", "Make technology accessible", "Help businesses discover, understand and adopt tools that support their day-to-day work and growth."],
  ["04", "Work as one ecosystem", "Collaborate across multiple Ekhaya services, not just one product or customer segment."],
  ["05", "Track your engagement", "Approved partners receive a dedicated workspace with referral attribution and relevant activity reporting."],
  ["06", "Shape what comes next", "Share the needs and feedback of your network to help inform future improvements and opportunities."],
];

const services = [
  { name: "Ekhaya Hub", category: "DIGITAL STOREFRONTS", detail: "Help businesses establish their online presence and sell through their own digital stores.", accent: "#12A9D6", href: "https://hub.ekhayatech.co.za/" },
  { name: "Ekhaya POS", category: "SALES OPERATIONS", detail: "Introduce tools that help businesses manage sales and everyday retail activity.", accent: "#28A58B", href: "/pos/" },
  { name: "Ekhaya Elevate", category: "MARKETING & GROWTH", detail: "Connect businesses with tools and support to strengthen visibility and marketing.", accent: "#8667D8", href: "/elevate/" },
  { name: "Ekhaya Price Checker", category: "MARKETPLACE INSIGHTS", detail: "Support online sellers with product research, marketplace comparisons and pricing insights.", accent: "#E2A33A", href: "/price-checker/" },
];

const partnerTypes = ["Business associations & chambers", "Entrepreneur and community networks", "Professional service providers", "Technology & integration partners", "Training and education organisations", "Marketing and distribution collaborators"];

const styles = {
  eyebrow: { color: "#079BD3", fontSize: 11, fontWeight: 900 as const, letterSpacing: ".19em" },
  sectionTitle: { fontSize: "clamp(30px,4vw,46px)", lineHeight: 1.08, letterSpacing: "-.045em", margin: "10px 0 14px", color: "#071B31" },
  body: { color: "#61758A", fontSize: 15, lineHeight: 1.8 },
};

export default function PartnersPage() {
  return <main style={{ minHeight: "100vh", background: "#F4F8FC", color: "#071B31", fontFamily: "Arial,sans-serif" }}>
    <header style={{ background: "#fff", borderBottom: "1px solid #E2EAF1" }}>
      <div style={{ maxWidth: 1220, margin: "0 auto", padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
        <Link href="/" style={{ textDecoration: "none", color: "#071B31", display: "flex", alignItems: "center", gap: 11 }}>
          <span style={{ width: 38, height: 38, borderRadius: 11, background: "#071B31", color: "#fff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 19 }}>E</span>
          <span style={{ fontWeight: 900, letterSpacing: ".09em", fontSize: 13 }}>EKHAYA <span style={{ color: "#079BD3" }}>TECHNOLOGIES</span><small style={{ display: "block", fontSize: 8, letterSpacing: ".2em", color: "#73869A", marginTop: 3 }}>DIGITAL SOLUTIONS. BUILT AROUND YOU.</small></span>
        </Link>
        <nav style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap", fontSize: 13, fontWeight: 700 }}>
          <Link href="/" style={{ color: "#53677B", textDecoration: "none" }}>Home</Link>
          <a href="#ecosystem" style={{ color: "#53677B", textDecoration: "none" }}>Our ecosystem</a>
          <a href="#benefits" style={{ color: "#53677B", textDecoration: "none" }}>Partner benefits</a>
          <Link href="/partner/saechamber/" style={{ color: "#079BD3", textDecoration: "none" }}>Partner sign in</Link>
        </nav>
      </div>
    </header>

    <section style={{ background: "linear-gradient(118deg,#06172B 0%,#0A2C4B 58%,#075C7C 100%)", color: "#fff", overflow: "hidden", position: "relative" }}>
      <div style={{ position: "absolute", width: 440, height: 440, borderRadius: "50%", border: "1px solid rgba(91,205,238,.18)", right: "-90px", top: "-170px", boxShadow: "0 0 0 48px rgba(91,205,238,.035),0 0 0 96px rgba(91,205,238,.025)" }} />
      <div style={{ maxWidth: 1220, margin: "0 auto", padding: "clamp(66px,9vw,112px) 24px 86px", position: "relative" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 9, border: "1px solid rgba(95,207,239,.35)", background: "rgba(7,155,211,.12)", color: "#79D8F2", padding: "9px 13px", borderRadius: 30, fontSize: 10, fontWeight: 900, letterSpacing: ".18em" }}><span style={{ width: 7, height: 7, background: "#36C6E8", borderRadius: 9 }} /> EKHAYA PARTNER PROGRAMME</div>
        <h1 style={{ maxWidth: 900, fontSize: "clamp(44px,7.4vw,82px)", lineHeight: .99, letterSpacing: "-.065em", margin: "26px 0 22px", color: "#fff" }}>Let’s build more <span style={{ color: "#45C7E8" }}>possibilities</span> for business.</h1>
        <p style={{ maxWidth: 700, color: "#C8D8E6", fontSize: "clamp(15px,2vw,18px)", lineHeight: 1.85, margin: 0 }}>We partner with organisations, business networks, professionals and innovators to connect more South African businesses with useful technology, stronger capabilities and new opportunities.</p>
        <div style={{ display: "flex", gap: 13, flexWrap: "wrap", marginTop: 32 }}>
          <Link href="/contact/" style={{ background: "#079BD3", color: "#fff", padding: "15px 22px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 900, boxShadow: "0 8px 24px rgba(7,155,211,.24)" }}>Explore a partnership <span aria-hidden>→</span></Link>
          <a href="#ecosystem" style={{ border: "1px solid rgba(255,255,255,.3)", color: "#fff", padding: "14px 20px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Discover Ekhaya</a>
        </div>
        <div style={{ display: "flex", gap: 28, flexWrap: "wrap", marginTop: 54, paddingTop: 22, borderTop: "1px solid rgba(255,255,255,.14)", color: "#AFC3D4", fontSize: 11, letterSpacing: ".06em" }}>
          <span><b style={{ color: "#fff" }}>COLLABORATE</b> across industries</span><span><b style={{ color: "#fff" }}>CONNECT</b> with business communities</span><span><b style={{ color: "#fff" }}>GROW</b> the digital ecosystem</span>
        </div>
      </div>
    </section>

    <section style={{ maxWidth: 1220, margin: "0 auto", padding: "76px 24px 84px" }}>
      <div style={{ maxWidth: 760 }}><p style={styles.eyebrow}>A PARTNERSHIP WITH PURPOSE</p><h2 style={styles.sectionTitle}>Different strengths. Shared progress.</h2><p style={styles.body}>There is no single type of Ekhaya partner. Whether you bring a business community, specialist expertise, technology, training or access to new markets, we want to explore how our strengths can work together.</p></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 14, marginTop: 32 }}>
        {benefits.map(([n,title,detail],i)=><article key={n} style={{ background: "#fff", border: "1px solid #E0E9F1", borderRadius: 14, padding: 24, boxShadow: "0 8px 28px rgba(10,39,65,.035)" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}><span style={{ color: "#079BD3", fontSize: 12, fontWeight: 900 }}>{n}</span><span style={{ width: 30, height: 3, borderRadius: 3, background: i%2===0?"#079BD3":"#42BFA8" }} /></div><h3 style={{ fontSize: 19, margin: "20px 0 9px", letterSpacing: "-.02em" }}>{title}</h3><p style={{ color: "#63778B", fontSize: 13, lineHeight: 1.8, margin: 0 }}>{detail}</p></article>)}
      </div>
    </section>

    <section id="ecosystem" style={{ background: "#EAF2F8", padding: "78px 0 84px" }}>
      <div style={{ maxWidth: 1220, margin: "0 auto", padding: "0 24px" }}>
        <div style={{ maxWidth: 760 }}><p style={styles.eyebrow}>THE EKHAYA TECHNOLOGIES ECOSYSTEM</p><h2 style={styles.sectionTitle}>One network. A range of business solutions.</h2><p style={styles.body}>Our partners can engage with the parts of the ecosystem that best serve their communities and objectives. Price Checker is one solution within a broader platform.</p></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,245px),1fr))", gap: 15, marginTop: 34 }}>
          {services.map((service,i)=><article key={service.name} style={{ background: "#fff", borderRadius: 14, border: "1px solid #DCE7F0", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ height: 6, background: service.accent }} />
            <div style={{ padding: 23, flex: 1 }}>
              <div style={{ color: service.accent, fontSize: 9, letterSpacing: ".16em", fontWeight: 900 }}>{service.category}</div>
              <h3 style={{ fontSize: 23, letterSpacing: "-.035em", margin: "13px 0 10px" }}>{service.name}</h3>
              <p style={{ color: "#63778B", fontSize: 13, lineHeight: 1.8, margin: 0 }}>{service.detail}</p>
            </div>
            <div style={{ padding: "0 23px 22px" }}><Link href={service.href} target="_blank" rel="noopener noreferrer" style={{ color: "#087FAE", fontSize: 12, fontWeight: 900, textDecoration: "none" }}>Explore service ↗</Link></div>
          </article>)}
        </div>
      </div>
    </section>

    <section style={{ maxWidth: 1220, margin: "0 auto", padding: "78px 24px 82px", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))", gap: 50 }}>
      <div><p style={styles.eyebrow}>WHO CAN PARTNER WITH US</p><h2 style={styles.sectionTitle}>Bring what you do best.</h2><p style={styles.body}>We welcome conversations with partners who share an interest in practical business enablement and a stronger digital economy.</p></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, alignContent: "start" }}>{partnerTypes.map((item,i)=><div key={item} style={{ display: "flex", alignItems: "center", gap: 12, background: "#fff", border: "1px solid #E0E9F1", borderRadius: 9, padding: "15px 16px", fontSize: 13, fontWeight: 700 }}><span style={{ color: "#079BD3", fontSize: 16 }}>✦</span>{item}</div>)}</div>
    </section>

    <section id="benefits" style={{ padding: "0 24px 84px" }}>
      <div style={{ maxWidth: 1220, margin: "0 auto", background: "linear-gradient(120deg,#071B31,#0A4565)", borderRadius: 18, padding: "clamp(30px,5vw,58px)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 30, flexWrap: "wrap" }}>
        <div style={{ maxWidth: 700 }}><p style={{ color: "#5ED0EC", fontSize: 10, fontWeight: 900, letterSpacing: ".2em" }}>LET’S START A CONVERSATION</p><h2 style={{ fontSize: "clamp(29px,4vw,43px)", lineHeight: 1.08, letterSpacing: "-.04em", margin: "12px 0" }}>Your network. Our technology. Shared opportunity.</h2><p style={{ color: "#C5D8E6", fontSize: 14, lineHeight: 1.8, margin: 0 }}>Tell us about your organisation and the kind of collaboration you have in mind. We’ll explore the next steps together.</p></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 190 }}><Link href="/contact/" style={{ background: "#079BD3", color: "#fff", padding: "15px 20px", borderRadius: 8, textAlign: "center", textDecoration: "none", fontWeight: 900, fontSize: 13 }}>Enquire about partnering →</Link><Link href="/partner/saechamber/" style={{ color: "#D6E7F2", textAlign: "center", textDecoration: "none", fontWeight: 700, fontSize: 12 }}>Already a partner? Sign in</Link></div>
      </div>
    </section>

    <footer style={{ background: "#06172B", color: "#9CB2C5", padding: "26px 24px" }}><div style={{ maxWidth: 1220, margin: "0 auto", display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", fontSize: 11 }}><span>© {new Date().getFullYear()} Ekhaya Technologies. All rights reserved.</span><span>Digital solutions. Built around you.</span></div></footer>
  </main>;
}
