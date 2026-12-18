import Image from "next/image";
import Link from "next/link";
import NavMenuBehavior from "@/components/NavMenuBehavior";

const primaryLinks = [
  { href: "/", label: "Home", key: "home" },
  { href: "https://digital.ekhayatech.co.za/", label: "Digital", key: "ekhaya-digital" },
  { href: "/pos/", label: "POS", key: "pos" },
  { href: "/elevate/", label: "Elevate", key: "elevate" },
  { href: "/price-checker/", label: "Price Checker", key: "price-checker" },
  { href: "/partners/", label: "Partners", key: "partners" },
  { href: "/contact/", label: "Contact", key: "contact" },
];

export default function SiteHeader({ active = "" }: { active?: string }) {
  const productLogo = active === "pos" ? "/ekhaya-pos-logo.svg" : active === "elevate" ? "/ekhaya-elevate-logo.svg" : null;
  const logoSrc = process.env.GITHUB_PAGES === "true"
    ? "/ekhaya-commerce-platform/ekhaya-technologies-logo.webp"
    : "/ekhaya-technologies-logo.webp";
  return (
    <header className="site-header">
      <Link href="https://ekhayatech.co.za/" aria-label="Ekhaya Technologies home" className="site-brand">
        <Image src={logoSrc} alt="Ekhaya Technologies" width={450} height={371} priority />
      </Link>
      {productLogo && <span className="site-product-brand"><Image src={productLogo} alt={`Ekhaya ${active} logo`} width={190} height={50} /></span>}
      <nav className="site-nav" aria-label="Main navigation">
        {primaryLinks.map((link) => (
          <Link className="site-nav-link" key={link.key} href={link.href}
            target={link.key === "ekhaya-digital" ? "_blank" : undefined}
            rel={link.key === "ekhaya-digital" ? "noopener noreferrer" : undefined}
            aria-current={active === link.key || (active === "" && link.key === "home") ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
      <NavMenuBehavior />
    </header>
  );
}
