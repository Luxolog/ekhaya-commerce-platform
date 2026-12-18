import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const products = [
  { number: "01", name: "Ekhaya Digital", category: "WEBSITES & ONLINE STORES", description: "Build your business presence online with professional websites, ecommerce stores and practical business systems.", href: "https://digital.ekhayatech.co.za/", action: "Explore Digital", mark: "D" },
  { number: "02", name: "Ekhaya POS", category: "POINT OF SALE & OPERATIONS", description: "Bring everyday business activity together. Record sales, manage products and stock, and understand performance.", href: "/pos/", action: "Explore POS", mark: "P" },
  { number: "03", name: "Ekhaya Elevate", category: "BUSINESS GROWTH", description: "Strengthen your digital presence, organise prospect activity and turn more opportunities into meaningful business relationships.", href: "/elevate/", action: "Explore Elevate", mark: "E" },
  { number: "04", name: "Ekhaya Price Checker", category: "MARKETPLACE INTELLIGENCE", description: "Research products, compare marketplace prices and estimate selling costs before making your next move.", href: "/price-checker/", action: "Explore Price Checker", mark: "PC" },
];

const principles = [
  { number: "01", title: "Understand the work", text: "We start with the real needs, processes and ambitions of the business." },
  { number: "02", title: "Make technology useful", text: "We focus on clear, practical tools that make everyday work easier to manage." },
  { number: "03", title: "Build for progress", text: "We help businesses establish a stronger digital foundation and keep moving forward." },
];

export default function HomePage() {
  return (
    <main className="ekhaya-home">
      <SiteHeader active="home" />
      <section className="ekhaya-hero">
        <div className="ekhaya-hero-copy">
          <span className="ekhaya-kicker"><i /> EKHAYA TECHNOLOGIES · SOUTH AFRICA</span>
          <h1>Technology that works for <em>business.</em></h1>
          <p className="ekhaya-hero-intro">We create practical digital products and business technology that help organisations build their presence, manage their work and make better decisions.</p>
          <div className="ekhaya-actions">
            <Link href="#products" className="ekhaya-button ekhaya-button-primary">Explore our products <span>↗</span></Link>
            <Link href="/contact/" className="ekhaya-button ekhaya-button-secondary">Talk to our team</Link>
          </div>
          <div className="ekhaya-hero-note"><span>BUILT AROUND REAL BUSINESS NEEDS</span><b /> <span>MADE FOR PROGRESS</span></div>
        </div>
        <div className="ekhaya-hero-art" aria-label="Four Ekhaya business technology products">
          <div className="ekhaya-art-topline"><span>THE EKHAYA ECOSYSTEM</span><span>01 — 04</span></div>
          <div className="ekhaya-art-grid">
            <div className="ekhaya-art-tile ekhaya-art-digital"><span className="ekhaya-art-number">01</span><b>D</b><strong>Digital</strong><small>Build your online presence</small></div>
            <div className="ekhaya-art-tile ekhaya-art-pos"><span className="ekhaya-art-number">02</span><b>P</b><strong>POS</strong><small>Manage daily operations</small></div>
            <div className="ekhaya-art-tile ekhaya-art-elevate"><span className="ekhaya-art-number">03</span><b>E</b><strong>Elevate</strong><small>Grow with direction</small></div>
            <div className="ekhaya-art-tile ekhaya-art-checker"><span className="ekhaya-art-number">04</span><b>PC</b><strong>Price Checker</strong><small>Make informed decisions</small></div>
          </div>
          <div className="ekhaya-art-caption">Four focused products. One technology company.</div>
        </div>
      </section>

      <section className="ekhaya-intro-band">
        <span className="ekhaya-kicker">WHO WE ARE</span>
        <p>Ekhaya Technologies develops digital tools that solve practical business challenges — from getting online and serving customers to managing operations and understanding the market.</p>
      </section>

      <section className="ekhaya-products" id="products">
        <div className="ekhaya-section-heading">
          <div><span className="ekhaya-kicker">OUR PRODUCTS</span><h2>Four ways to move<br />your business forward.</h2></div>
          <p>Each Ekhaya product has a clear purpose. Choose the one that meets the work you need to do.</p>
        </div>
        <div className="ekhaya-product-list">
          {products.map((product) => (
            <article className="ekhaya-product" key={product.number}>
              <span className="ekhaya-product-number">{product.number}</span>
              <div className="ekhaya-product-mark">{product.mark}</div>
              <div className="ekhaya-product-copy">
                <span className="ekhaya-product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p>{product.description}</p>
              </div>
              <Link href={product.href} className="ekhaya-product-link" target={product.href.startsWith("http") ? "_blank" : undefined} rel={product.href.startsWith("http") ? "noopener noreferrer" : undefined}>{product.action} <span>↗</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="ekhaya-approach">
        <div className="ekhaya-approach-heading"><span className="ekhaya-kicker">OUR APPROACH</span><h2>Technology should make<br /><em>work make sense.</em></h2><p>Good technology is not about adding complexity. It is about making important work clearer, simpler and more connected.</p></div>
        <div className="ekhaya-principles">
          {principles.map((item) => <article key={item.number}><span>{item.number}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}
        </div>
      </section>

      <section className="ekhaya-contact-callout">
        <div><span className="ekhaya-kicker">START A CONVERSATION</span><h2>Let's find the right<br />technology for your business.</h2><p>Tell us what you are working towards. We would be glad to hear from you.</p></div>
        <Link href="/contact/" className="ekhaya-button ekhaya-button-light">Contact Ekhaya <span>↗</span></Link>
      </section>
      <SiteFooter />

      <style>{`
        .ekhaya-home{min-height:100vh;padding:0 clamp(20px,5.5vw,82px);background:#F5F8FC;color:#071B31;overflow:hidden}
        .ekhaya-hero{max-width:1320px;margin:0 auto;min-height:570px;padding:82px 0 88px;display:grid;grid-template-columns:1fr .92fr;gap:clamp(35px,6vw,90px);align-items:center}
        .ekhaya-kicker{display:inline-flex;align-items:center;gap:9px;color:#078DBF;font-size:10px;font-weight:800;letter-spacing:.16em}
        .ekhaya-kicker i{width:7px;height:7px;border-radius:50%;background:#079BD3;box-shadow:0 0 0 5px #079BD31c}
        .ekhaya-hero h1{max-width:680px;margin:25px 0 20px;font:800 clamp(48px,6vw,78px)/1.04 Manrope,sans-serif;letter-spacing:-.065em;color:#071B31}
        .ekhaya-hero h1 em,.ekhaya-approach h2 em{font-style:normal;color:#078DBF}
        .ekhaya-hero-intro{max-width:590px;margin:0;color:#61758A;font-size:16px;line-height:1.85}
        .ekhaya-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:29px}
        .ekhaya-button{display:inline-flex;align-items:center;justify-content:center;gap:22px;padding:14px 18px;border-radius:6px;font-size:12px;font-weight:800;transition:transform .18s ease,box-shadow .18s ease}
        .ekhaya-button:hover,.ekhaya-product-link:hover{transform:translateY(-2px)}
        .ekhaya-button-primary{background:#071B31;color:#fff;box-shadow:0 8px 22px #071B311c}.ekhaya-button-primary span{color:#38BCEB}
        .ekhaya-button-secondary{border:1px solid #D4E0E9;color:#18344D;background:#ffffffa8}
        .ekhaya-hero-note{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:43px;color:#8A9AA8;font-size:9px;font-weight:800;letter-spacing:.12em}.ekhaya-hero-note b{width:3px;height:3px;border-radius:50%;background:#079BD3}
        .ekhaya-hero-art{padding:22px;border:1px solid #DCE7EF;border-radius:12px;background:#fff;box-shadow:0 22px 60px #071B310b}
        .ekhaya-art-topline{display:flex;justify-content:space-between;color:#91A1AF;font-size:9px;font-weight:800;letter-spacing:.14em;padding:3px 2px 17px}
        .ekhaya-art-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .ekhaya-art-tile{position:relative;min-height:155px;padding:17px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;border-radius:8px;overflow:hidden}
        .ekhaya-art-tile:after{content:"";position:absolute;width:115px;height:115px;border:1px solid currentColor;border-radius:50%;right:-45px;top:-45px;opacity:.13;box-shadow:0 0 0 17px currentColor,0 0 0 34px currentColor}
        .ekhaya-art-tile>b{display:grid;place-items:center;width:34px;height:34px;margin-bottom:auto;border:1px solid currentColor;border-radius:8px;font:800 12px Manrope}
        .ekhaya-art-tile strong{font:700 17px Manrope;letter-spacing:-.03em}.ekhaya-art-tile small{margin-top:5px;font-size:10px;opacity:.72}.ekhaya-art-number{position:absolute;top:15px;right:15px;font-size:9px;letter-spacing:.12em;opacity:.65}
        .ekhaya-art-digital{background:#E6F4F9;color:#174E69}.ekhaya-art-pos{background:#E9EFF7;color:#263F5D}.ekhaya-art-elevate{background:#EAF4EF;color:#315A49}.ekhaya-art-checker{background:#F0EDF8;color:#51436C}
        .ekhaya-art-caption{padding:16px 2px 1px;color:#8293A2;font-size:10px;letter-spacing:.04em}
        .ekhaya-intro-band{max-width:1320px;margin:0 auto;padding:30px 0 44px;border-top:1px solid #DCE7EF;display:grid;grid-template-columns:190px 1fr;gap:35px;align-items:start}
        .ekhaya-intro-band p{max-width:900px;margin:0;color:#344D63;font:500 clamp(18px,2.2vw,25px)/1.55 Manrope,sans-serif;letter-spacing:-.025em}
        .ekhaya-products{max-width:1320px;margin:0 auto;padding:65px 0 83px;border-top:1px solid #DCE7EF}
        .ekhaya-section-heading{display:flex;justify-content:space-between;align-items:end;gap:35px;margin-bottom:28px}
        .ekhaya-section-heading h2,.ekhaya-approach h2{margin:13px 0 0;font:700 clamp(34px,4.2vw,52px)/1.1 Manrope,sans-serif;letter-spacing:-.055em}
        .ekhaya-section-heading>p{max-width:360px;margin:0 0 5px;color:#687D90;font-size:13px;line-height:1.8}
        .ekhaya-product-list{border-top:1px solid #DCE7EF}
        .ekhaya-product{display:grid;grid-template-columns:45px 54px minmax(0,1fr) auto;gap:20px;align-items:center;padding:24px 8px;border-bottom:1px solid #DCE7EF;transition:background .18s ease}
        .ekhaya-product:hover{background:#ffffff8a}
        .ekhaya-product-number{align-self:start;padding-top:5px;color:#079BD3;font-size:10px;font-weight:900;letter-spacing:.1em}
        .ekhaya-product-mark{width:48px;height:48px;display:grid;place-items:center;border:1px solid #DCE7EF;border-radius:9px;background:#fff;color:#087FAE;font:800 14px Manrope}
        .ekhaya-product-category{color:#8293A2;font-size:9px;font-weight:800;letter-spacing:.13em}
        .ekhaya-product-copy h3{margin:6px 0;font:700 21px Manrope;letter-spacing:-.035em}
        .ekhaya-product-copy p{max-width:690px;margin:0;color:#687D90;font-size:12px;line-height:1.7}
        .ekhaya-product-link{display:inline-flex;align-items:center;gap:10px;color:#087FAE;font-size:11px;font-weight:900;white-space:nowrap;transition:transform .18s}
        .ekhaya-approach{max-width:1320px;margin:0 auto;padding:68px 0 76px;border-top:1px solid #DCE7EF;display:grid;grid-template-columns:.9fr 1.1fr;gap:clamp(40px,8vw,110px)}
        .ekhaya-approach-heading>p{max-width:390px;margin:19px 0 0;color:#687D90;font-size:13px;line-height:1.8}
        .ekhaya-principles{border-top:1px solid #DCE7EF}
        .ekhaya-principles article{display:grid;grid-template-columns:38px 1fr;gap:15px;padding:20px 0;border-bottom:1px solid #DCE7EF}
        .ekhaya-principles article>span{padding-top:3px;color:#079BD3;font-size:10px;font-weight:900}
        .ekhaya-principles h3{margin:0 0 6px;font:700 16px Manrope}.ekhaya-principles p{margin:0;color:#718397;font-size:12px;line-height:1.7}
        .ekhaya-contact-callout{max-width:1320px;margin:0 auto;padding:clamp(27px,5vw,48px);border-radius:12px;background:#0B2945;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:25px}
        .ekhaya-contact-callout .ekhaya-kicker{color:#56C4EA}.ekhaya-contact-callout h2{margin:12px 0;font:700 clamp(27px,3.8vw,41px)/1.1 Manrope;letter-spacing:-.05em}
        .ekhaya-contact-callout p{margin:0;color:#C1D0DC;font-size:12px;line-height:1.7}
        .ekhaya-button-light{background:#fff;color:#18344D;white-space:nowrap}.ekhaya-button-light span{color:#078DBF}
        @media(max-width:900px){.ekhaya-hero{grid-template-columns:1fr;padding:60px 0 65px;gap:40px}.ekhaya-hero-art{max-width:620px;width:100%;margin:auto}.ekhaya-section-heading{align-items:start;flex-direction:column}.ekhaya-approach{grid-template-columns:1fr;gap:32px}}
        @media(max-width:620px){.ekhaya-hero h1{font-size:clamp(43px,12vw,61px)}.ekhaya-intro-band{grid-template-columns:1fr;gap:12px}.ekhaya-product{grid-template-columns:28px 42px minmax(0,1fr);gap:12px;padding:20px 3px}.ekhaya-product-mark{width:40px;height:40px}.ekhaya-product-copy h3{font-size:18px}.ekhaya-product-copy p{font-size:11px}.ekhaya-product-link{grid-column:3;justify-self:start;margin-top:5px}.ekhaya-contact-callout{align-items:flex-start;flex-direction:column}.ekhaya-art-tile{min-height:135px;padding:13px}.ekhaya-art-tile strong{font-size:15px}}
      `}</style>
    </main>
  );
}
