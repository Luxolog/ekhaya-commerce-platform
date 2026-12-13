import Link from "next/link";

const benefits = [
  { title: "Grow your reach and network", detail: "Connect your organisation, business community or professional network with Ekhaya Technologies and its growing ecosystem of digital services." },
  { title: "Bring practical digital tools to businesses", detail: "Help entrepreneurs and organisations discover the right Ekhaya solutions for their needs, from launching an online store to managing sales and improving business operations." },
  { title: "Create meaningful collaboration", detail: "Explore joint initiatives, business-development opportunities, community programmes, events, workshops and knowledge-sharing activities." },
  { title: "Support onboarding and adoption", detail: "Help businesses understand available services, get started confidently and make better use of the tools relevant to them." },
  { title: "Access a dedicated partner workspace", detail: "Approved partners can use a separate workspace for their partner profile, agreed referrals, activity and programme information." },
  { title: "Gain visibility into partner activity", detail: "Use agreed reporting and referral attribution to understand introductions, engagement and outcomes while respecting customer privacy." },
  { title: "Share insight and shape solutions", detail: "Bring forward the needs and feedback of your network to help Ekhaya improve existing services and identify future opportunities." },
  { title: "Build a relationship that can evolve", detail: "Develop a long-term working relationship with opportunities shaped around your organisation's strengths, audience and areas of shared interest." },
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
      <p style={{ maxWidth: 720, color: "#60758A", fontSize: 17, lineHeight: 1.8 }}>We work with businesses, organisations, industry bodies, community networks, service providers and technology collaborators who want to help businesses grow. Partner with Ekhaya to create connections, introduce practical digital solutions, collaborate on initiatives and unlock opportunities across a growing technology ecosystem.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}><Link href="/contact/" style={{ background: "#071B31", color: "#fff", padding: "14px 20px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Enquire about partnering</Link><Link href="/partner/saechamber/" style={{ border: "1px solid #C8D7E4", color: "#071B31", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>Open partner dashboard</Link></div>
    </section>
    <section style={{ maxWidth: 1160, margin: "0 auto", padding: "0 22px 82px" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>WHY PARTNER WITH US</p><h2 style={{ fontSize: "clamp(30px,4vw,44px)", letterSpacing: "-.04em", margin: "8px 0 26px" }}>A broad ecosystem. Many ways to collaborate.</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 14 }}>
        {benefits.map((item,i)=><article key={item.title} style={{ background: "#fff", border: "1px solid #DCE8F1", borderRadius: 12, padding: 22 }}><span style={{ color: "#079BD3", fontSize: 11, fontWeight: 900 }}>0{i+1}</span><h3 style={{ fontSize: 19, margin: "15px 0 8px" }}>{item.title}</h3><p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.75, margin: 0 }}>{item.detail}</p></article>)}
      </div>
    </section>
    <section style={{ maxWidth: 1160, margin: "0 auto", padding: "0 22px 82px" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".18em" }}>THE EKHAYA ECOSYSTEM</p>
      <h2 style={{ fontSize: "clamp(30px,4vw,44px)", letterSpacing: "-.04em", margin: "8px 0 12px" }}>One partner network. Multiple solutions.</h2>
      <p style={{ maxWidth: 740, color: "#60758A", fontSize: 14, lineHeight: 1.8, marginBottom: 24 }}>Partners can collaborate across the Ekhaya Technologies ecosystem. The right opportunity depends on the partner's audience, expertise and shared objectives—not one product alone.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 12 }}>
        {[
          ["Ekhaya Hub","Online stores and digital storefronts for entrepreneurs and businesses."],
          ["Ekhaya POS","Tools to support everyday sales and business operations."],
          ["Ekhaya Elevate","Marketing support and tools to strengthen business visibility and growth."],
          ["Ekhaya Price Checker","Marketplace research and product-pricing insights for online sellers."],
          ["Future Ekhaya services","Further digital products, integrations and business solutions as the ecosystem grows."]
        ].map(([name,detail])=><article key={name} style={{ background: "#fff", border: "1px solid #DCE8F1", borderRadius: 12, padding: 20 }}><h3 style={{ fontSize: 17, margin: "0 0 8px" }}>{name}</h3><p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{detail}</p></article>)}
      </div>
    </section>
    <section style={{ background: "#071B31", color: "#fff", padding: "58px 22px" }}><div style={{ maxWidth: 1160, margin: "0 auto" }}><h2 style={{ fontSize: "clamp(28px,4vw,40px)", margin: "0 0 12px" }}>A partnership built on practical support and transparency.</h2><p style={{ maxWidth: 720, color: "#C5D7E5", lineHeight: 1.8, fontSize: 14 }}>Partner relationships are shaped around the value both sides can bring. Whether you support business communities, provide professional services, build technology, deliver training or connect organisations, we welcome conversations about practical ways to work together. Specific activities and access are agreed with Ekhaya before a partnership begins.</p><div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}><Link href="/contact/" style={{ background: "#079BD3", color: "#fff", padding: "13px 18px", borderRadius: 7, textDecoration: "none", fontWeight: 800, fontSize: 13 }}>Become an Ekhaya partner</Link><Link href="/partner/saechamber/" style={{ color: "#fff", padding: "13px 18px", textDecoration: "none", fontWeight: 800, fontSize: 13 }}>Partner sign in →</Link></div></div></section>
    <footer style={{ maxWidth: 1160, margin: "0 auto", padding: "24px 22px 36px", color: "#60758A", fontSize: 12 }}>Ekhaya Technologies · Partner Programme</footer>
  </main>;
}
