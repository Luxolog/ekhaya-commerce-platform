import Image from "next/image";
import Link from "next/link";
import NavMenuBehavior from "@/components/NavMenuBehavior";

const primaryLinks = [
  { href: "/", label: "Home", key: "home" },
  { href: "https://hub.ekhayatech.co.za/", label: "Ekhaya Hub", key: "ekhaya-hub" },
  { href: "/pos/", label: "Ekhaya POS", key: "pos" },
  { href: "/elevate/", label: "Ekhaya Elevate", key: "elevate" },
  { href: "/price-checker/", label: "Price Checker", key: "price-checker" },
  { href: "/solutions/", label: "Our Services", key: "services" },
  { href: "/contact/", label: "Contact Us", key: "contact" },
  { href: "/partners/", label: "Become a Partner", key: "partners" },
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
          <Link className={`site-nav-link ${link.key === "services" ? "site-services-link" : ""}`} key={link.key} href={link.href} target={link.key === "ekhaya-hub" || link.key === "pos" || link.key === "elevate" || link.key === "price-checker" ? "_blank" : undefined} rel={link.key === "ekhaya-hub" || link.key === "pos" || link.key === "elevate" || link.key === "price-checker" ? "noopener noreferrer" : undefined} aria-current={active === link.key || (active === "" && link.key === "home") ? "page" : undefined}>
            {link.label}
          </Link>
        ))}

      </nav>
      <NavMenuBehavior />
    </header>
  );
}
