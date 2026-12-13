import Link from "next/link";

const benefits = [
  { title: "Help members make better sourcing decisions", detail: "Introduce sellers to Ekhaya Price Checker for marketplace product research, listing and price comparisons, fee estimates and potential-profit analysis." },
  { title: "Connect members to a wider digital ecosystem", detail: "Help businesses discover Ekhaya online stores, digital commerce tools, business software and workflow automation as these services become available." },
  { title: "Dedicated referral attribution", detail: "Use an agreed partner referral link or code so introductions can be attributed and followed up transparently." },
  { title: "A partner performance dashboard", detail: "Access a dedicated workspace designed to show referred and registered sellers, active referred members, subscription activity summaries and referral performance." },
  { title: "Clear reporting and accountability", detail: "Review partner activity reports and statements, with a process to raise questions about referral records and reconciliations." },
  { title: "Joint member education and promotion", detail: "Collaborate on onboarding webinars, practical seller workshops, member communications, community campaigns and approved co-branded promotional materials." },
  { title: "A voice in product improvement", detail: "Share member feedback and insights with Ekhaya to help shape product improvements and future business tools." },
  { title: "A collaborative long-term relationship", detail: "Build an ongoing relationship through regular operational discussions, shared learning and opportunities to introduce relevant new services." },
];

export default function PartnersPage() {
  return <main style={{ minHeight: "100vh", background: "#F4F8FC", color: "#071B31", fontFamily: "Arial,sans-serif" }}>
    <header style={{ maxWidth: 1160, margin: "0 auto", padding: "26px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", borderBottom: "1px solid #DCE8F1" }}>
      <Link href="/" style={{ color: "#071B31", textDecoration: "none", fontWeight: 900, letterSpacing: ".08em" }}>EKHAYA TECHNOLOGIES</Link>
      <nav style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}><Link href="/partner/saechamber/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 700, fontSize: 13 }}>Partner dashboard</Link><Link href="/contact/" style={{ color: "#087FAE", textDecoration: "none", fontWeight: 700, fontSize: 13 }}>Contact us</Link></nav>
    </header>
    <section style={{ maxWidth: 1160, margin: "0 auto", padding: "clamp(60px,9vw,108px) 22px 72px" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".2em" }}>EKHAYA PARTNER PROGRAMME</p>
      <h1 style={{ maxWidth: 850, fontSize: "clamp(42px,7vw,76px)", lineHeight: 1.03, letterSpacing: "-.055em", margin: "16px 0" }}>Grow with Ekhaya. <span style={{ color: "#079BD3" }}>Create more opportunities for businesses.</span></h1>
      <p style={{ maxWidth: 720, color: "#60758A", fontSize: 17, lineHeight: 1.8 }}>Work with Ekhaya Technologies to connect South African sellers, entrepreneurs and small businesses with practical technology, digital commerce and business-growth opportunities. Help members discover useful tools, support their onboarding and share feedback that strengthens the ecosystem.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}><Link href="/contact/" style={{ background: "#071B31", color: "#fff", padding: "14px 20px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Enquire about partnering</Link><Link href="/partner/saechamber/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Open partner dashboard</Link></div>
    </section>
    <section style={{ maxWidth: 1160, margin: "0 auto", padding: "0 22px 82px" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>WHY PARTNER WITH US</p><h2 style={{ fontSize: "clamp(30px,4vw,44px)", letterSpacing: "-.04em", margin: "8px 0 26px" }}>How the partnership creates value</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 14 }}>
        {benefits.map((item,i)=><article key={item.title} style={{ background: "#fff", border: "1px solid #DCE8F1", borderRadius: 12, padding: 22 }}><span style={{ color: "#079BD3", fontSize: 11, fontWeight: 900 }}>0{i+1}</span><h3 style={{ fontSize: 19, margin: "15px 0 8px" }}>{item.title}</h3><p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.75, margin: 0 }}>{item.detail}</p></article>)}
      </div>
    </section>
    <section style={{ background: "#071B31", color: "#fff", padding: "58px 22px" }}><div style={{ maxWidth: 1160, margin: "0 auto" }}><h2 style={{ fontSize: "clamp(28px,4vw,40px)", margin: "0 0 12px" }}>A partnership built on practical support and transparency.</h2><p style={{ maxWidth: 720, color: "#C5D7E5", lineHeight: 1.8, fontSize: 14 }}>Approved partners receive a dedicated workspace for referral attribution, agreed performance reporting and partner activity. The partnership also creates opportunities for joint education, member engagement and feedback. Programme participation and any applicable arrangements are confirmed separately with Ekhaya.</p><div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}><Link href="/contact/" style={{ background: "#079BD3", color: "#fff", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontWeight: 800, fontSize: 13 }}>Become an Ekhaya partner</Link><Link href="/partner/saechamber/" style={{ color: "#fff", padding: "13px 18px", textDecoration: "none", fontWeight: 800, fontSize: 13 }}>Partner sign in →</Link></div></div></section>
    <footer style={{ maxWidth: 1160, margin: "0 auto", padding: "24px 22px 36px", color: "#60758A", fontSize: 12 }}>Ekhaya Technologies · Partner Programme</footer>
  </main>;
}
