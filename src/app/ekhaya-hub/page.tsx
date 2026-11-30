import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function EkhayaHubPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "24px clamp(20px,6vw,88px) 64px", color: "#071B31", background: "#F7F9FC" }}>
      <SiteHeader active="ekhaya-hub" />
      <section style={{ maxWidth: 980, margin: "86px auto 70px" }}>
        <p style={{ color: "#079BD3", fontSize: 11, letterSpacing: ".18em", fontWeight: 800 }}>EKHAYA TECHNOLOGIES · E-COMMERCE</p>
        <h1 style={{ fontFamily: "Manrope,Arial,sans-serif", fontSize: "clamp(42px,6vw,68px)", lineHeight: 1.08, letterSpacing: "-.05em", margin: "18px 0" }}>Your business deserves <span style={{ color: "#079BD3" }}>its own online store.</span></h1>
        <p style={{ color: "#65768A", fontSize: 17, lineHeight: 1.85, maxWidth: 720 }}>Ekhaya Hub gives businesses the tools to create an online storefront, manage products and handle customer orders in one place.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,210px),1fr))", gap: 14, margin: "42px 0" }}>
          {[
            ["Your storefront", "Present your products through a professional online shop."],
            ["Product management", "Organise products, images, collections and stock information."],
            ["Orders & fulfilment", "Manage customer orders and keep delivery details together."],
          ].map(([title, description]) => <article key={title} style={{ background: "#fff", border: "1px solid #E1E8EF", borderRadius: 8, padding: 22 }}><h2 style={{ fontSize: 16, margin: "0 0 9px" }}>{title}</h2><p style={{ color: "#65768A", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{description}</p></article>)}
        </div>
        <div style={{ borderTop: "1px solid #E1E8EF", paddingTop: 28 }}>
          <p style={{ color: "#65768A", fontSize: 13, lineHeight: 1.7 }}>Ready to build your store? Create your Ekhaya Hub workspace and choose a plan inside the Hub platform.</p>
          <Link href="https://hub.ekhayatech.co.za/signup" style={{ display: "inline-flex", marginTop: 10, padding: "13px 20px", background: "#071B31", color: "#fff", textDecoration: "none", borderRadius: 5, fontSize: 12, fontWeight: 750 }}>Get started with Ekhaya Hub →</Link>
          <p style={{ marginTop: 22, fontSize: 12 }}><Link href="/" style={{ color: "#087FAE", textDecoration: "none" }}>← Back to Ekhaya Technologies</Link></p>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
