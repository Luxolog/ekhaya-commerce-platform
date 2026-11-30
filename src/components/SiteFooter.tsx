import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div><strong>Ekhaya Technologies</strong><span>Practical digital tools for growing businesses.</span></div>
      <nav aria-label="Footer navigation">
        <Link href="/privacy/">Privacy</Link>
        <a href="mailto:support@ekhayatech.co.za">Support</a>
      </nav>
      <small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small>
    </footer>
  );
}
