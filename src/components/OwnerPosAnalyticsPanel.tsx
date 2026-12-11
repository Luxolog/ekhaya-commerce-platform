"use client";

import { DEMO_POS_ANALYTICS as report } from "@/lib/pos-demo-analytics";

const money = (value: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 2 }).format(value);
const number = (value: number) => new Intl.NumberFormat("en-ZA").format(value);
const panel: React.CSSProperties = { background: "#fff", border: "1px solid #DDE6EF", borderRadius: 14, padding: 18 };
const muted: React.CSSProperties = { color: "#64778A", fontSize: 12 };

export default function OwnerPosAnalyticsPanel() {
  const maxRevenue = Math.max(...report.dailySales.map(day => day.revenueZar), 1);
  const maxProductUnits = Math.max(...report.topProducts.map(product => product.unitsSold), 1);
  return <section style={{ display: "grid", gap: 14 }}>
    <div style={{ ...panel, borderColor: "#E8C77E", background: "#FFFCF3" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div><div style={{ color: "#9A650B", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>EKHAYA POS · ANALYTICS PREVIEW</div><h3 style={{ margin: "5px 0 3px", fontSize: 18 }}>POS business performance</h3><p style={{ ...muted, margin: 0 }}>Illustrative sample figures · {report.periodLabel}</p></div>
        <span style={{ border: "1px solid #D6A94D", color: "#865706", background: "#FFF2CF", borderRadius: 20, padding: "7px 11px", fontSize: 11, fontWeight: 900 }}>DEMO DATA — NOT LIVE</span>
      </div>
      <p style={{ margin: "12px 0 0", color: "#785A25", fontSize: 12, lineHeight: 1.5 }}>These figures are fictional examples for dashboard layout and integration testing. They are not merchant sales, actual customer payments, or verified subscription revenue. No sample transactions have been written to the POS database.</p>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10 }}>
      {[
        ["POS businesses", number(report.businesses), "Illustrative registered businesses"],
        ["Active subscriptions", number(report.activeSubscriptions), "At R29/month in this sample"],
        ["Monthly recurring revenue", money(report.monthlyRecurringRevenueZar), "Demo estimate only"],
        ["Paid sales", number(report.paidTransactions), "Customer payments recorded by merchants"],
        ["Sales value", money(report.grossSalesZar), "Sample paid sales only"],
        ["Average sale", money(report.averageSaleZar), "Sample sales value ÷ transactions"],
        ["Units sold", number(report.unitsSold), "Sample completed sale line items"],
        ["Low-stock products", number(report.lowStockProducts), "Sample stock alerts"]
      ].map(([label,value,detail]) => <article key={label} style={panel}><div style={muted}>{label}</div><div style={{ fontSize: 24, fontWeight: 850, color: "#10243A", margin: "8px 0 4px", overflowWrap: "anywhere" }}>{value}</div><div style={muted}>{detail}</div></article>)}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12 }}>
      <article style={panel}>
        <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Daily sales trend</h4><p style={{ ...muted, margin: "0 0 14px" }}>Sample sales value by day</p>
        <div style={{ display: "grid", gap: 10 }}>{report.dailySales.map(day => <div key={day.date} style={{ display: "grid", gridTemplateColumns: "34px 1fr auto", alignItems: "center", gap: 9, fontSize: 12 }}><span style={muted}>{day.label}</span><div style={{ height: 10, background: "#EDF2F7", borderRadius: 10, overflow: "hidden" }}><div style={{ width: (day.revenueZar / maxRevenue * 100) + "%", height: "100%", background: "#078FC4", borderRadius: 10 }} /></div><b>{money(day.revenueZar)}</b></div>)}</div>
      </article>
      <article style={panel}>
        <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Payment methods</h4><p style={{ ...muted, margin: "0 0 14px" }}>How merchants marked customer payments received</p>
        {report.paymentMix.map(item => <div key={item.method} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid #EDF1F5", fontSize: 13 }}><span style={{ textTransform: "uppercase", fontWeight: 700 }}>{item.method}</span><span>{number(item.transactions)} sales</span><b>{money(item.revenueZar)}</b></div>)}
      </article>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12 }}>
      <article style={panel}>
        <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Top-selling products</h4><p style={{ ...muted, margin: "0 0 14px" }}>Sample units sold</p>
        {report.topProducts.map(product => <div key={product.name} style={{ padding: "9px 0", borderTop: "1px solid #EDF1F5" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12 }}><b>{product.name}</b><span>{number(product.unitsSold)} units</span></div><div style={{ height: 7, background: "#EDF2F7", borderRadius: 10, marginTop: 7, overflow: "hidden" }}><div style={{ height: "100%", width: (product.unitsSold / maxProductUnits * 100) + "%", background: "#16835D", borderRadius: 10 }} /></div><div style={{ ...muted, marginTop: 4 }}>{money(product.revenueZar)}</div></div>)}
      </article>
      <article style={{ ...panel, overflowX: "auto" }}>
        <h4 style={{ margin: "0 0 4px", fontSize: 15 }}>Recent POS transactions</h4><p style={{ ...muted, margin: "0 0 12px" }}>Fictional sample invoices</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 440 }}><thead><tr>{["Invoice","Business","Method","Total"].map(label => <th key={label} style={{ textAlign: "left", background: "#10243A", color: "#fff", padding: 8 }}>{label}</th>)}</tr></thead><tbody>{report.recentSales.map(sale => <tr key={sale.invoice}><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5" }}>{sale.invoice}</td><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5" }}>{sale.business}</td><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5" }}>{sale.paymentMethod}</td><td style={{ padding: 8, borderBottom: "1px solid #EDF1F5", whiteSpace: "nowrap" }}>{money(sale.totalZar)}</td></tr>)}</tbody></table>
      </article>
    </div>
    <div style={{ ...panel, background: "#F5F8FB" }}>
      <h4 style={{ margin: "0 0 6px", fontSize: 14 }}>Live integration contract</h4>
      <p style={{ ...muted, margin: 0, lineHeight: 1.6 }}>When POS workflows are implemented, replace this fixture with an owner-authenticated, read-only reporting endpoint over the separate POS Neon database. The report shape is already defined: business and subscription counts, paid sales totals, transaction counts, stock alerts, daily trend, product performance, payment method mix and recent invoices. Customer payment records are offline payments entered by merchants; they are not payments collected by Ekhaya.</p>
    </div>
  </section>;
}
