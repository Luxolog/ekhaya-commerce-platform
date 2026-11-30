import Image from "next/image";
import Link from "next/link";

const products = [
  {
    number: "01",
    title: "Ekhaya Hub",
    description: "Launch and manage an online store with the tools to manage products, orders and customers.",
    href: "/ekhaya-hub/",
    action: "Explore Ekhaya Hub",
  },
  {
    number: "02",
    title: "Price Checker",
    description: "Compare marketplace listings and understand estimated fees and product profitability before you buy.",
    href: "/price-checker/",
    action: "Explore Price Checker",
  },
];

const services = [
  ["Custom applications", "Purpose-built web and mobile applications for the way your organisation works."],
  ["Websites & e-commerce", "Professional websites and online shopping experiences for growing businesses."],
  ["Business systems & integrations", "Connected workflows that make everyday operations simpler."],
];

export default function HomePage() {
  return (
    <main style={{ background: "#F7F9FC", color: "#0A1B2E", minHeight: "100vh" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 clamp(22px, 5vw, 72px)" }}>
        <header style={{ minHeight: 92, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 28, borderBottom: "1px solid #E3EAF1" }}>
          <Link href="/" aria-label="Ekhaya Technologies home">
            <Image src="/ekhaya-technologies-logo.svg" alt="Ekhaya Technologies" width={230} height={190} priority style={{ width: 174, height: "auto" }} />
          </Link>
          <nav aria-label="Main navigation" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px 26px", flexWrap: "wrap" }}>
            {[
              ["/#products", "Products"],
              ["/services/", "Services"],
              ["/affiliates-partnerships/", "Partnerships"],
              ["/account/", "My account"],
            ].map(([href, label]) => <Link key={href} href={href} style={{ color: "#43566B", textDecoration: "none", fontSize: 12, fontWeight: 650 }}>{label}</Link>)}
          </nav>
        </header>

        <section style={{ padding: "clamp(76px, 10vw, 128px) 0 clamp(68px, 8vw, 100px)", maxWidth: 900 }}>
          <p style={{ margin: "0 0 22px", color: "#078FC2", fontSize: 11, fontWeight: 800, letterSpacing: ".2em", textTransform: "uppercase" }}>Ekhaya Technologies · South Africa</p>
          <h1 style={{ margin: 0, maxWidth: 850, fontFamily: "Manrope, Arial, sans-serif", fontSize: "clamp(42px, 7vw, 78px)", lineHeight: 1.06, letterSpacing: "-.055em", fontWeight: 650 }}>
            Thoughtful technology.<br /><span style={{ color: "#079BD3" }}>Practical solutions.</span>
          </h1>
          <p style={{ maxWidth: 640, margin: "26px 0 0", color: "#65768A", fontSize: "clamp(16px, 2vw, 19px)", lineHeight: 1.85 }}>
            We create digital products and business solutions that help people work smarter, serve customers and grow with confidence.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 34 }}>
            <a href="#products" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 22px", borderRadius: 5, background: "#071B31", color: "#fff", textDecoration: "none", fontSize: 12, fontWeight: 750 }}>Explore our products <span aria-hidden="true" style={{ marginLeft: 12 }}>↗</span></a>
            <Link href="/services/" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 22px", border: "1px solid #CAD6E1", borderRadius: 5, color: "#30465C", textDecoration: "none", fontSize: 12, fontWeight: 700 }}>Our services</Link>
          </div>
        </section>

        <section id="products" style={{ padding: "34px 0 86px", borderTop: "1px solid #E3EAF1", scrollMarginTop: 30 }}>
          <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 20, marginBottom: 28 }}>
            <div>
              <p style={{ margin: "0 0 10px", color: "#079BD3", fontSize: 10, fontWeight: 800, letterSpacing: ".18em" }}>OUR PRODUCTS</p>
              <h2 style={{ margin: 0, fontFamily: "Manrope, Arial, sans-serif", fontSize: "clamp(27px, 4vw, 38px)", letterSpacing: "-.035em", fontWeight: 650 }}>Choose what you need.</h2>
            </div>
            <span style={{ color: "#8A98A8", fontSize: 11 }}>Digital tools by Ekhaya</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 18 }}>
            {products.map((product) => (
              <article key={product.number} style={{ background: "#fff", border: "1px solid #E1E8EF", borderRadius: 8, padding: "clamp(24px, 3vw, 34px)", minHeight: 218, display: "flex", flexDirection: "column", boxShadow: "0 12px 34px rgba(7, 27, 49, .035)" }}>
                <span style={{ color: "#079BD3", fontSize: 10, fontWeight: 800, letterSpacing: ".16em" }}>{product.number} / PRODUCT</span>
                <h3 style={{ margin: "20px 0 10px", fontFamily: "Manrope, Arial, sans-serif", fontSize: 25, letterSpacing: "-.03em", fontWeight: 650 }}>{product.title}</h3>
                <p style={{ margin: 0, color: "#65768A", fontSize: 14, lineHeight: 1.75, maxWidth: 460 }}>{product.description}</p>
                <Link href={product.href} style={{ marginTop: "auto", paddingTop: 24, color: "#087FAE", textDecoration: "none", fontSize: 12, fontWeight: 800 }}>{product.action} <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        </section>

        <section style={{ padding: "0 0 82px" }}>
          <div style={{ borderTop: "1px solid #E3EAF1", paddingTop: 34, display: "grid", gridTemplateColumns: "minmax(220px, .85fr) minmax(0, 1.5fr)", gap: "28px 64px" }}>
            <div>
              <p style={{ margin: "0 0 10px", color: "#079BD3", fontSize: 10, fontWeight: 800, letterSpacing: ".18em" }}>WHAT WE DO</p>
              <h2 style={{ margin: 0, fontFamily: "Manrope, Arial, sans-serif", fontSize: 30, letterSpacing: "-.04em" }}>Digital solutions, made useful.</h2>
              <Link href="/services/" style={{ display: "inline-block", marginTop: 22, color: "#087FAE", textDecoration: "none", fontSize: 12, fontWeight: 800 }}>View all services →</Link>
            </div>
            <div>
              {services.map(([title, description], index) => (
                <div key={title} style={{ display: "grid", gridTemplateColumns: "34px 1fr", gap: 14, padding: "0 0 20px", marginBottom: 20, borderBottom: index === services.length - 1 ? 0 : "1px solid #E3EAF1" }}>
                  <span style={{ color: "#079BD3", fontSize: 11, fontWeight: 800 }}>0{index + 1}</span>
                  <div><h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 750 }}>{title}</h3><p style={{ margin: 0, color: "#65768A", fontSize: 13, lineHeight: 1.7 }}>{description}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <footer style={{ borderTop: "1px solid #E3EAF1", padding: "24px 0 30px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, color: "#7A8999", fontSize: 11 }}>
          <span>© {new Date().getFullYear()} Ekhaya Technologies</span>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            <Link href="/privacy/" style={{ color: "#60758A", textDecoration: "none" }}>Privacy notice</Link>
            <Link href="/affiliates-partnerships/" style={{ color: "#60758A", textDecoration: "none" }}>Partnerships</Link>
            <a href="mailto:support@ekhayatech.co.za" style={{ color: "#60758A", textDecoration: "none" }}>Contact</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
