import Image from "next/image";
import Link from "next/link";

const products = [
  {
    title: "Ekhaya Hub",
    description: "Create your online store, manage products and orders, and build your business online.",
    href: "/ekhaya-hub/",
    label: "Visit Ekhaya Hub",
    mark: "01",
  },
  {
    title: "Ekhaya Price Checker",
    description: "Compare marketplace prices, estimate selling fees and make more informed sourcing decisions.",
    href: "/price-checker/",
    label: "Visit Price Checker",
    mark: "02",
  },
];

export default function HomePage() {
  const assetPrefix = process.env.GITHUB_PAGES === "true" ? "/ekhaya-commerce-platform" : "";
  return (
    <main style={{ minHeight: "100vh", background: "#fff", color: "#10243A" }}>
      <div style={{ width: "min(1120px, calc(100% - 48px))", margin: "0 auto" }}>
        <header style={{ minHeight: 88, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, borderBottom: "1px solid #E8EDF2" }}>
          <Link href="/" aria-label="Ekhaya Technologies home">
            <Image src={`${assetPrefix}/ekhaya-technologies-logo.svg`} alt="Ekhaya Technologies" width={230} height={190} priority style={{ width: 164, height: "auto" }} />
          </Link>
          <nav aria-label="Main navigation" style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
            <Link href="#platforms" style={{ color: "#526477", fontSize: 13, fontWeight: 600 }}>Platforms</Link>
            <Link href="/services/" style={{ color: "#526477", fontSize: 13, fontWeight: 600 }}>Services</Link>
            <a href="mailto:support@ekhayatech.co.za" style={{ color: "#526477", fontSize: 13, fontWeight: 600 }}>Contact</a>
            <Link href="/account/" style={{ background: "#10243A", color: "#fff", borderRadius: 5, padding: "12px 17px", fontSize: 12, fontWeight: 700 }}>My account</Link>
          </nav>
        </header>

        <section style={{ padding: "clamp(76px, 11vw, 132px) 0 clamp(72px, 9vw, 104px)", maxWidth: 790 }}>
          <p style={{ margin: "0 0 20px", color: "#078DBB", fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase" }}>EKHAYA TECHNOLOGIES · SOUTH AFRICA</p>
          <h1 style={{ margin: 0, fontFamily: "Manrope, Arial, sans-serif", fontSize: "clamp(42px, 7vw, 76px)", lineHeight: 1.08, letterSpacing: "-.055em", fontWeight: 650 }}>
            Simple technology.<br /><span style={{ color: "#078DBB" }}>Real business value.</span>
          </h1>
          <p style={{ maxWidth: 590, margin: "24px 0 0", color: "#637487", fontSize: "clamp(16px, 2vw, 18px)", lineHeight: 1.8 }}>
            We build practical digital tools and services that help businesses work smarter, reach customers and grow.
          </p>
          <Link href="#platforms" style={{ display: "inline-flex", alignItems: "center", gap: 18, marginTop: 32, background: "#10243A", color: "#fff", borderRadius: 5, padding: "15px 20px", fontSize: 13, fontWeight: 700 }}>
            Explore our platforms <span aria-hidden="true">↗</span>
          </Link>
        </section>

        <section id="platforms" style={{ borderTop: "1px solid #E8EDF2", padding: "34px 0 88px", scrollMarginTop: 24 }}>
          <p style={{ margin: "0 0 10px", color: "#078DBB", fontSize: 10, fontWeight: 800, letterSpacing: ".16em" }}>OUR PLATFORMS</p>
          <h2 style={{ margin: "0 0 26px", fontFamily: "Manrope, Arial, sans-serif", fontSize: "clamp(27px, 4vw, 36px)", letterSpacing: "-.04em", fontWeight: 650 }}>What would you like to do?</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 18 }}>
            {products.map((product) => (
              <article key={product.mark} style={{ border: "1px solid #E3EAF0", borderRadius: 8, padding: "clamp(24px, 3vw, 32px)", minHeight: 228, display: "flex", flexDirection: "column", background: "#FBFCFD" }}>
                <span style={{ color: "#078DBB", fontSize: 11, fontWeight: 800, letterSpacing: ".12em" }}>{product.mark}</span>
                <h3 style={{ margin: "22px 0 10px", fontFamily: "Manrope, Arial, sans-serif", fontSize: 24, letterSpacing: "-.03em", fontWeight: 700 }}>{product.title}</h3>
                <p style={{ margin: 0, color: "#637487", fontSize: 14, lineHeight: 1.75 }}>{product.description}</p>
                <Link href={product.href} style={{ marginTop: "auto", paddingTop: 26, color: "#087FAE", fontSize: 13, fontWeight: 800 }}>
                  {product.label} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section style={{ borderTop: "1px solid #E8EDF2", padding: "30px 0 48px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: "0 0 7px", fontFamily: "Manrope, Arial, sans-serif", fontSize: 21, letterSpacing: "-.025em" }}>Need something built for your business?</h2>
            <p style={{ margin: 0, color: "#637487", fontSize: 13, lineHeight: 1.7 }}>Talk to us about websites, applications and business systems.</p>
          </div>
          <Link href="/services/" style={{ color: "#087FAE", fontSize: 13, fontWeight: 800 }}>Explore our services →</Link>
        </section>

        <footer style={{ borderTop: "1px solid #E8EDF2", padding: "22px 0 28px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, color: "#7A8999", fontSize: 11 }}>
          <span>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</span>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            <Link href="/privacy/" style={{ color: "#60758A" }}>Privacy</Link>
            <a href="mailto:support@ekhayatech.co.za" style={{ color: "#60758A" }}>support@ekhayatech.co.za</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
