import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <strong>Ekhaya Technologies</strong>
        <span>Practical digital tools for growing businesses.</span>
      </div>
      <nav aria-label="Legal and contact links">
        <Link href="/terms-and-conditions/">Terms &amp; Conditions</Link>
        <Link href="/refund-policy/">Refund Policy</Link>
        <Link href="/shipping-and-delivery/">Digital Delivery</Link>
        <Link href="/privacy/">Privacy Notice</Link>
        <a href="mailto:hello@ekhayatech.co.za">Contact</a>
      </nav>
      <small className="site-footer-bottom">© {new Date().getFullYear()} Ekhaya Technologies · South Africa <Link href="/owner/login/" className="site-footer-owner-link">Owner login</Link></small>
    </footer>
  );
}
