import Image from "next/image";
import Link from "next/link";
import NavMenuBehavior from "@/components/NavMenuBehavior";

const primaryLinks = [
  { href: "/", label: "Home", key: "home" },
  { href: "/hub/", label: "Ekhaya Hub", key: "ekhaya-hub" },
  { href: "/pos/", label: "Ekhaya POS", key: "pos" },
  { href: "/elevate/", label: "Ekhaya Elevate", key: "elevate" },
  { href: "/price-checker/", label: "Price Checker", key: "price-checker" },
  { href: "/solutions/", label: "Our Services", key: "services" },
  { href: "/contact/", label: "Contact Us", key: "contact" },
];

export default function SiteHeader({ active = "" }: { active?: string }) {
  const productLogo = active === "hub" || active === "ekhaya-hub" ? "/ekhaya-hub-logo.svg" : active === "pos" ? "/ekhaya-pos-logo.svg" : active === "elevate" ? "/ekhaya-elevate-logo.svg" : active === "price-checker" ? "/ekhaya-price-checker-logo.svg" : null;
  const logoSrc = process.env.GITHUB_PAGES === "true"
    ? "/ekhaya-commerce-platform/ekhaya-technologies-logo.webp"
    : "/ekhaya-technologies-logo.webp";
  return (
    <header className="site-header">
      <Link href="https://ekhayatech.co.za/" aria-label="Ekhaya Technologies home" className="site-brand">
        <Image src={logoSrc} alt="Ekhaya Technologies — Digital Solutions. Built Around You." width={450} height={371} priority />
      </Link>
      {productLogo && <span className="site-product-brand"><Image src={productLogo} alt={`Ekhaya ${active} logo`} width={190} height={50} /></span>}
      <nav className="site-nav" aria-label="Main navigation">
        {primaryLinks.map((link) => (
          <Link className={`site-nav-link ${link.key === "services" ? "site-services-link" : ""}`} key={link.key} href={link.href} aria-current={active === link.key || (active === "" && link.key === "home") ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
        <details className="site-nav-menu">
          <summary className="site-nav-cta"><span>Price &amp; Plans</span><span className="site-nav-chevron" aria-hidden="true">⌄</span></summary>
          <div className="site-mega-panel site-plans-panel">
            <div className="site-mega-intro"><span className="site-mega-eyebrow">SIMPLE, TRANSPARENT OPTIONS</span><strong>Choose what you need.</strong><p>Each platform has its own plans, built around the way you work.</p></div>
            <Link className="site-mega-card" href="/hub/#plans"><span className="site-mega-icon">01</span><span><strong>Ekhaya Hub</strong><small>Plans for owning and running your online store</small></span><b aria-hidden="true">↗</b></Link>
            <Link className="site-mega-card" href="/pos/#plans"><span className="site-mega-icon">02</span><span><strong>Ekhaya POS</strong><small>Plans for sales and stock management</small></span><b aria-hidden="true">↗</b></Link>
            <Link className="site-mega-card" href="/elevate/#plans"><span className="site-mega-icon">03</span><span><strong>Ekhaya Elevate</strong><small>Plans for marketing and brand visibility</small></span><b aria-hidden="true">↗</b></Link>
            <Link className="site-mega-card" href="/price-checker/#plans"><span className="site-mega-icon">04</span><span><strong>Price Checker</strong><small>Plans for smarter marketplace research</small></span><b aria-hidden="true">↗</b></Link>
            <Link className="site-mega-footer" href="/solutions/#tailored-solutions">Need something different? Explore tailored solutions <span>→</span></Link>
          </div>
        </details>
        <details className="site-nav-menu">
          <summary className="site-nav-cta site-account-cta"><span>My Account</span><span className="site-nav-chevron" aria-hidden="true">⌄</span></summary>
          <div className="site-mega-panel site-account-panel">
            <div className="site-mega-intro"><span className="site-mega-eyebrow">YOUR EKHAYA WORKSPACE</span><strong>Welcome back.</strong><p>Choose the sign-in area for your role.</p></div>
            <Link className="site-account-option" href="/hub/login"><span className="site-account-symbol">H</span><span><strong>Hub merchant</strong><small>Manage your online store</small></span><b>→</b></Link>
            <Link className="site-account-option" href="/pos/"><span className="site-account-symbol">P</span><span><strong>POS merchant</strong><small>Manage sales, products and stock</small></span><b>→</b></Link>
            <Link className="site-account-option" href="/account/?role=seller"><span className="site-account-symbol">S</span><span><strong>Seller</strong><small>Access Price Checker</small></span><b>→</b></Link>
            <Link className="site-account-option" href="/account/?role=partner"><span className="site-account-symbol">A</span><span><strong>Partner</strong><small>Partner workspace</small></span><b>→</b></Link>
            <Link className="site-account-option" href="/account/?role=owner"><span className="site-account-symbol">O</span><span><strong>Owner</strong><small>Platform administration</small></span><b>→</b></Link>
          </div>
        </details>
      </nav>
      <NavMenuBehavior />
    </header>
  );
}
