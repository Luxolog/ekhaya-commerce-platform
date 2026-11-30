import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/", label: "Home", key: "home" },
  { href: "/services/", label: "Services", key: "services" },
  { href: "/pricing/", label: "Plans & pricing", key: "pricing" },
  { href: "/ekhaya-hub/", label: "Ekhaya Hub", key: "ekhaya-hub" },
  { href: "/price-checker/", label: "Price Checker", key: "price-checker" },
];

export default function SiteHeader({ active = "" }: { active?: string }) {
  const assetPrefix = process.env.GITHUB_PAGES === "true" ? "/ekhaya-commerce-platform" : "";
  return (
    <header className="site-header">
      <Link href="/" aria-label="Ekhaya Technologies home" className="site-brand">
        <Image src={`${assetPrefix}/ekhaya-technologies-logo.svg`} alt="Ekhaya Technologies" width={230} height={190} priority />
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        {links.map((link) => <Link key={link.key} href={link.href} aria-current={active === link.key || (active === "" && link.key === "home") ? "page" : undefined}>{link.label}</Link>)}
        <a href="mailto:support@ekhayatech.co.za" className="site-nav-contact">Contact</a>
        <Link href="/account/" className="site-nav-account" aria-current={active === "account" ? "page" : undefined}>My account</Link>
      </nav>
    </header>
  );
}
