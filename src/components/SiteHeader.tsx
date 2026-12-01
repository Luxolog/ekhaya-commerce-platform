import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/", label: "Home", key: "home" },
  { href: "/ekhaya-hub/", label: "Ekhaya Hub", key: "ekhaya-hub" },
  { href: "/price-checker/", label: "Price Checker", key: "price-checker" },
  { href: "/services/", label: "Our Services", key: "services" },
  { href: "/contact/", label: "Contact Us", key: "contact" },
];

export default function SiteHeader({ active = "" }: { active?: string }) {
  const assetPrefix = process.env.GITHUB_PAGES === "true" ? "/ekhaya-commerce-platform" : "";
  return (
    <header className="site-header">
      <Link href="/" aria-label="Ekhaya Technologies home" className="site-brand">
        <Image src={`${assetPrefix}/ekhaya-technologies-logo.svg`} alt="Ekhaya Technologies — Digital Solutions. Built Around You." width={190} height={250} priority />
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        {links.slice(0,4).map((link) => <Link key={link.key} href={link.href} aria-current={active === link.key || (active === "" && link.key === "home") ? "page" : undefined}>{link.label}{link.key === "services" ? " (Tailored Business Solutions)" : ""}</Link>)}
        <details className="site-nav-menu">
          <summary aria-label="Price and Plans">Price and Plans <span aria-hidden="true">⌄</span></summary>
          <div className="site-nav-dropdown">
            <Link href="/ekhaya-hub/#plans">Ekhaya Hub plans</Link>
            <Link href="/price-checker/#plans">Price Checker plans</Link>
            <Link href="/services/#tailored-solutions">Tailored solutions · Request a quote</Link>
          </div>
        </details>
        <Link href="/contact/" aria-current={active === "contact" ? "page" : undefined}>Contact Us</Link>
        <details className="site-nav-menu site-nav-account-menu">
          <summary>My Account <span aria-hidden="true">⌄</span></summary>
          <div className="site-nav-dropdown site-account-dropdown">
            <Link href="/ekhaya-hub/#merchant-access">Hub merchant login</Link>
            <Link href="/account/?role=seller">Seller login · Price Checker</Link>
            <Link href="/account/?role=partner">Partner login</Link>
            <Link href="/account/?role=owner">Owner login</Link>
          </div>
        </details>
      </nav>
    </header>
  );
}
