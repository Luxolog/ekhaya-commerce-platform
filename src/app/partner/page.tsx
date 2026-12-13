import Link from "next/link";

export default function PartnerPortalPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#F4F8FC", color: "#071B31", padding: "32px 20px", fontFamily: "Arial,sans-serif" }}>
      <header style={{ maxWidth: 1100, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, borderBottom: "1px solid #DCE8F1", paddingBottom: 18 }}>
        <Link href="/" style={{ color: "#079BD3", fontWeight: 900, letterSpacing: ".08em", textDecoration: "none" }}>EKHAYA TECHNOLOGIES</Link>
        <Link href="/partners/" style={{ color: "#079BD3", fontWeight: 700, textDecoration: "none" }}>Partner information</Link>
      </header>
      <section style={{ maxWidth: 620, margin: "76px auto", padding: "38px 28px", background: "#fff", border: "1px solid #DCE8F1", borderRadius: 16, textAlign: "center" }}>
        <p style={{ color: "#079BD3", fontSize: 11, fontWeight: 900, letterSpacing: ".16em" }}>EKHAYA TECHNOLOGIES</p>
        <h1 style={{ fontSize: 32, margin: "10px 0" }}>Partner Portal</h1>
        <p style={{ color: "#60758A", lineHeight: 1.7 }}>Sign in with the partner account approved by Ekhaya Technologies. Partner access is available only to authorised accounts.</p>
        <Link href="/account/?role=partner" style={{ display: "inline-block", marginTop: 12, background: "#079BD3", color: "#fff", padding: "13px 22px", borderRadius: 8, fontWeight: 800, textDecoration: "none" }}>Go to partner sign in</Link>
      </section>
    </main>
  );
}
