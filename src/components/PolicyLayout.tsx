import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PolicyLayout({ title, summary, children }: { title: string; summary: string; children: ReactNode }) {
  return (
    <main style={{ minHeight: "100vh", background: "#F4F8FC", color: "#071B31", padding: "24px clamp(20px,6vw,76px) 64px", fontFamily: "'DM Sans',sans-serif", lineHeight: 1.75 }}>
      <SiteHeader />
      <article style={{ maxWidth: 860, margin: "48px auto 0", padding: "clamp(24px,4vw,48px)", background: "#fff", border: "1px solid #DCE8F1", borderRadius: 14 }}>
        <p style={{ margin: "0 0 10px", color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase" }}>EKHAYA TECHNOLOGIES · CUSTOMER POLICY</p>
        <h1 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: "clamp(32px,5vw,48px)", lineHeight: 1.12, letterSpacing: "-.045em" }}>{title}</h1>
        <p style={{ color: "#60758A", fontSize: 13, margin: "12px 0 8px" }}>Reviewed 12 December 2026 · Effective from publication</p>
        <p style={{ color: "#52677B", fontSize: 16, lineHeight: 1.8, margin: "18px 0 30px" }}>{summary}</p>
        <div style={{ color: "#304B63", fontSize: 14, lineHeight: 1.8 }}>{children}</div>
        <p style={{ marginTop: 32, paddingTop: 18, borderTop: "1px solid #DCE8F1", color: "#60758A", fontSize: 13 }}>
          Questions? Contact <a href="mailto:hello@ekhayatech.co.za" style={{ color: "#087FAE", fontWeight: 700 }}>hello@ekhayatech.co.za</a>.
        </p>
      </article>
      <SiteFooter />
    </main>
  );
}
