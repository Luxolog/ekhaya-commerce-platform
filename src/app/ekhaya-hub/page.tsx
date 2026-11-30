import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const plans = [
  { name: "Free", price: "R0", detail: "Start your online store", features: ["1 online store", "Up to 5 products", "3 images per product", "Essential storefront themes", "Ekhaya Hub store address"] },
  { name: "Growth", price: "R89", detail: "More room to showcase and sell", features: ["1 online store", "Up to 30 products", "8 images per product", "Standard storefront themes", "Custom domain connection", "Discounts and sales insights"] },
  { name: "Business", price: "R149", detail: "A stronger customer experience", featured: true, features: ["1 online store", "Up to 100 products", "10 images per product", "Advanced storefront styling", "Custom domain connection", "Customer accounts and enhanced analytics"] },
  { name: "Scale", price: "R199", detail: "Multiple stores as you grow", features: ["Up to 3 online stores", "Up to 500 products total", "10 images per product", "Advanced marketing and reporting", "Up to 5 team members"] },
];

const features = [
  ["Your own storefront", "Create a branded online shop with products, collections and a mobile-friendly shopping experience."],
  ["Product management", "Add and organise products, images, digital items and catalogue information."],
  ["Orders in one place", "Keep customer orders and store activity organised in your merchant workspace."],
  ["Your domain, your brand", "Connect a domain you own on an eligible plan. Domain registration is separate."],
  ["Store themes", "Choose a storefront look and shape it around your business identity."],
  ["Room to grow", "Move between plans as your catalogue and business needs expand."],
];

export default function EkhayaHubPage() {
  return <main style={{ minHeight: "100vh", padding: "0 clamp(20px,6vw,76px) 64px", color: "#071B31", background: "#F4F8FC" }}>
    <SiteHeader active="ekhaya-hub" />
    <section style={{ maxWidth: 1120, margin: "0 auto", padding: "78px 0 60px" }}>
      <p style={{ color: "#079BD3", fontSize: 11, letterSpacing: ".18em", fontWeight: 800 }}>AN EKHAYA TECHNOLOGIES PLATFORM</p>
      <h1 style={{ maxWidth: 900, fontFamily: "Manrope,sans-serif", fontSize: "clamp(42px,6.5vw,76px)", lineHeight: 1.05, letterSpacing: "-.055em", margin: "18px 0" }}>Your business deserves <span style={{ color: "#079BD3" }}>its own online store.</span></h1>
      <p style={{ color: "#60758A", fontSize: 17, lineHeight: 1.85, maxWidth: 740 }}>Ekhaya Hub is our online store platform for South African businesses. Build your storefront, manage products and organise your online selling from one workspace.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
        <Link href="https://hub.ekhayatech.co.za/signup" style={{ padding: "14px 20px", background: "#071B31", color: "#fff", borderRadius: 7, fontSize: 12, fontWeight: 800 }}>CREATE YOUR STORE →</Link>
        <Link href="https://hub.ekhayatech.co.za/login" style={{ padding: "13px 19px", border: "1px solid #C9D8E5", color: "#071B31", borderRadius: 7, fontSize: 12, fontWeight: 800 }}>MERCHANT LOGIN</Link>
      </div>
    </section>
    <section style={{ maxWidth: 1120, margin: "0 auto", padding: "35px 0 64px", borderTop: "1px solid #DCE8F1" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".16em" }}>THE PLATFORM</p>
      <h2 style={{ fontFamily: "Manrope,sans-serif", fontSize: "clamp(30px,4vw,44px)", letterSpacing: "-.045em", margin: "8px 0 26px" }}>The essentials to run your store.</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,270px),1fr))", gap: 14 }}>
        {features.map(([title, desc], i) => <article key={title} style={{ padding: 23, background: "#fff", border: "1px solid #DCE8F1", borderRadius: 10 }}><span style={{ color: "#079BD3", fontSize: 11, fontWeight: 800 }}>0{i + 1}</span><h3 style={{ margin: "13px 0 8px", fontFamily: "Manrope,sans-serif", fontSize: 19 }}>{title}</h3><p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.75, margin: 0 }}>{desc}</p></article>)}
      </div>
    </section>
    <section style={{ maxWidth: 1120, margin: "0 auto", padding: "35px 0 64px", borderTop: "1px solid #DCE8F1" }}>
      <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".16em" }}>SIMPLE MONTHLY PLANS</p>
      <h2 style={{ fontFamily: "Manrope,sans-serif", fontSize: "clamp(30px,4vw,44px)", letterSpacing: "-.045em", margin: "8px 0" }}>Choose the space your business needs.</h2>
      <p style={{ color: "#60758A", fontSize: 13, lineHeight: 1.7, margin: "0 0 26px" }}>All prices are in South African rand. Start free and upgrade as your business grows.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,235px),1fr))", gap: 14, alignItems: "stretch" }}>
        {plans.map(plan => <article key={plan.name} style={{ display: "flex", flexDirection: "column", padding: 23, background: plan.featured ? "#071B31" : "#fff", color: plan.featured ? "#fff" : "#071B31", border: plan.featured ? "1px solid #071B31" : "1px solid #DCE8F1", borderRadius: 11 }}>
          {plan.featured && <span style={{ alignSelf: "flex-start", padding: "5px 8px", background: "#079BD3", borderRadius: 4, color: "#fff", fontSize: 9, fontWeight: 800, letterSpacing: ".12em", marginBottom: 12 }}>MOST POPULAR</span>}
          <h3 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: 20 }}>{plan.name}</h3><p style={{ margin: "5px 0 0", color: plan.featured ? "#C5D7E5" : "#60758A", fontSize: 12 }}>{plan.detail}</p>
          <p style={{ margin: "19px 0", fontSize: 38, fontWeight: 800, letterSpacing: "-.05em" }}>{plan.price}<span style={{ fontSize: 11, fontWeight: 500, letterSpacing: 0, color: plan.featured ? "#C5D7E5" : "#60758A" }}>/ month</span></p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 22px", display: "grid", gap: 10 }}>{plan.features.map(f => <li key={f} style={{ display: "flex", gap: 8, fontSize: 12, lineHeight: 1.5, color: plan.featured ? "#E1EAF1" : "#52677B" }}><span style={{ color: "#079BD3" }}>✓</span>{f}</li>)}</ul>
          <Link href="https://hub.ekhayatech.co.za/signup" style={{ marginTop: "auto", display: "block", textAlign: "center", padding: "12px 14px", background: plan.featured ? "#079BD3" : "#071B31", color: "#fff", borderRadius: 6, fontSize: 11, fontWeight: 800 }}>GET STARTED →</Link>
        </article>)}
      </div>
      <p style={{ marginTop: 18, color: "#60758A", fontSize: 11, lineHeight: 1.7 }}>Payment gateway checkout and some advanced features are still being finalised. Custom domain registration and external email-provider charges may be billed separately. Confirm feature availability before purchasing.</p>
    </section>
    <section style={{ maxWidth: 1120, margin: "0 auto", padding: "32px clamp(22px,4vw,36px)", background: "#071B31", color: "#fff", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <div><p style={{ margin: "0 0 8px", color: "#00A9E8", fontSize: 10, fontWeight: 800, letterSpacing: ".16em" }}>NEED A HAND?</p><h2 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: 25 }}>Talk to Ekhaya Technologies.</h2><p style={{ margin: "8px 0 0", color: "#C5D7E5", fontSize: 13 }}>We can help you choose the right starting point.</p></div>
      <Link href="/contact/" style={{ padding: "13px 18px", background: "#079BD3", color: "#fff", borderRadius: 7, fontSize: 11, fontWeight: 800 }}>CONTACT OUR TEAM →</Link>
    </section>
    <SiteFooter />
  </main>;
}
