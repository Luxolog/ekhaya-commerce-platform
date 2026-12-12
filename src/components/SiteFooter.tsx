import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div><strong>Ekhaya Technologies</strong><span>Practical digital tools for growing businesses.</span></div>
      <nav aria-label="Footer navigation">
        <Link href="/privacy/">Privacy</Link>
        <Link href="/security-privacy/">Security & Privacy</Link>
        <Link href="/contact/">Support</Link>
      </nav>
      <small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small>
    </footer>
  );
}
