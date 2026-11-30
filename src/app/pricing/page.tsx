import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";

const checkerPlans = [
  { name: "Starter", price: "R49", searches: "15", description: "A simple starting point for product research." },
  { name: "Growth", price: "R99", searches: "50", description: "For sellers who compare products regularly.", featured: true },
  { name: "Pro", price: "R149", searches: "100", description: "More room for growing product research." },
];

const services = [
  { title: "Online store", price: "R99", unit: "/ month", description: "Online store service. Hosting and domain are arranged and paid for separately." },
  { title: "Web hosting + 2 business emails", price: "R99", unit: "/ month", description: "Website hosting with two business email accounts included." },
  { title: "Custom business applications", price: "Custom quote", description: "Scoped around agreed features, integrations and delivery milestones." },
  { title: "Business systems & integrations", price: "Custom quote", description: "Pricing based on the workflows, systems and support required." },
  { title: "Business intelligence & analytics", price: "Custom quote", description: "Reporting, dashboards and data tools scoped to your organisation." },
];

export default function PricingPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#F4F8FC", color: "#071B31", padding: "0 clamp(20px,6vw,76px) 64px" }}>
      <SiteHeader active="pricing" />

      <section style={{ maxWidth: 1120, margin: "0 auto", padding: "76px 0 54px" }}>
        <p style={{ margin: "0 0 14px", color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".18em" }}>STRAIGHTFORWARD PRICING</p>
        <h1 style={{ maxWidth: 760, margin: 0, fontFamily: "Manrope,sans-serif", fontSize: "clamp(40px,6vw,66px)", lineHeight: 1.06, letterSpacing: "-.055em" }}>The right tools.<br /><span style={{ color: "#079BD3" }}>A clear monthly price.</span></h1>
        <p style={{ maxWidth: 660, margin: "20px 0 0", color: "#60758A", fontSize: 16, lineHeight: 1.8 }}>Choose an Ekhaya Price Checker plan, or explore our technology services for your business.</p>
      </section>

      <section id="price-checker-plans" style={{ maxWidth: 1120, margin: "0 auto", padding: "34px 0 66px", borderTop: "1px solid #DCE8F1", scrollMarginTop: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 18, flexWrap: "wrap", marginBottom: 26 }}>
          <div>
            <p style={{ margin: "0 0 8px", color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".16em" }}>01 / EKHAYA PRICE CHECKER</p>
            <h2 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: "clamp(29px,4vw,42px)", letterSpacing: "-.045em" }}>Choose your search plan</h2>
          </div>
          <p style={{ maxWidth: 390, margin: 0, color: "#60758A", fontSize: 13, lineHeight: 1.7 }}>Every plan is for one seller account. Your search allowance renews monthly.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,250px),1fr))", gap: 16, alignItems: "stretch" }}>
          {checkerPlans.map((plan) => (
            <article key={plan.name} style={{ position: "relative", display: "flex", flexDirection: "column", minHeight: 310, padding: "28px 26px", background: plan.featured ? "#071B31" : "#FFFFFF", color: plan.featured ? "#FFFFFF" : "#071B31", border: plan.featured ? "1px solid #071B31" : "1px solid #DCE8F1", borderRadius: 12, boxShadow: plan.featured ? "0 18px 42px rgba(7,27,49,.12)" : "0 8px 26px rgba(7,27,49,.035)" }}>
              {plan.featured && <span style={{ alignSelf: "flex-start", marginBottom: 16, padding: "6px 9px", borderRadius: 4, background: "#079BD3", color: "#FFFFFF", fontSize: 9, fontWeight: 800, letterSpacing: ".12em" }}>MOST POPULAR</span>}
              {!plan.featured && <span style={{ marginBottom: 16, color: "#079BD3", fontSize: 10, fontWeight: 800, letterSpacing: ".14em" }}>PRICE CHECKER PLAN</span>}
              <h3 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: 22 }}>{plan.name}</h3>
              <p style={{ display: "flex", alignItems: "baseline", gap: 5, margin: "18px 0 4px" }}><strong style={{ fontFamily: "Manrope,sans-serif", fontSize: 44, letterSpacing: "-.05em" }}>{plan.price}</strong><span style={{ color: plan.featured ? "#B9C9D7" : "#60758A", fontSize: 12 }}>/ month</span></p>
              <p style={{ margin: "8px 0 0", color: "#079BD3", fontSize: 15, fontWeight: 800 }}>{plan.searches} product searches</p>
              <p style={{ margin: "12px 0 0", color: plan.featured ? "#C5D7E5" : "#60758A", fontSize: 13, lineHeight: 1.7 }}>{plan.description}</p>
              <div style={{ height: 1, margin: "22px 0 16px", background: plan.featured ? "rgba(255,255,255,.16)" : "#E6EDF3" }} />
              <p style={{ margin: 0, color: plan.featured ? "#D7E4ED" : "#52677B", fontSize: 12, lineHeight: 1.7 }}>Monthly search allowance · One seller account</p>
            </article>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18, flexWrap: "wrap", marginTop: 20, padding: "20px 22px", background: "#EAF3F9", border: "1px solid #DCE8F1", borderRadius: 10 }}>
          <div>
            <strong style={{ display: "block", fontSize: 14 }}>Need a different search allowance?</strong>
            <span style={{ display: "block", marginTop: 4, color: "#60758A", fontSize: 12 }}>Talk to us about a custom arrangement.</span>
          </div>
          <a href="mailto:support@ekhayatech.co.za?subject=Ekhaya%20Price%20Checker%20Custom%20Plan" style={{ color: "#087FAE", fontSize: 12, fontWeight: 800 }}>DISCUSS A CUSTOM PLAN →</a>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,260px),1fr))", gap: 14, marginTop: 18 }}>
          <div style={{ padding: 18, background: "#FFFFFF", border: "1px solid #DCE8F1", borderRadius: 9 }}>
            <strong style={{ fontSize: 13 }}>5 free welcome searches</strong>
            <p style={{ margin: "6px 0 0", color: "#60758A", fontSize: 12, lineHeight: 1.7 }}>New accounts receive five free searches once per account.</p>
          </div>
          <div style={{ padding: 18, background: "#FFFFFF", border: "1px solid #DCE8F1", borderRadius: 9 }}>
            <strong style={{ fontSize: 13 }}>How search allowances work</strong>
            <p style={{ margin: "6px 0 0", color: "#60758A", fontSize: 12, lineHeight: 1.7 }}>Each successful product search uses one search. Searches with no product results do not use an allowance.</p>
          </div>
        </div>
        <p role="note" style={{ margin: "16px 0 0", padding: "14px 16px", background: "#FFF7E6", border: "1px solid #F2D9A6", borderRadius: 8, color: "#76551A", fontSize: 12, lineHeight: 1.7 }}>Paid-plan online checkout is not enabled yet. Contact Ekhaya Technologies to request paid-plan activation. Do not send payment details by email or use unofficial payment links.</p>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginTop: 20 }}>
          <Link href="/account/" style={{ display: "inline-flex", padding: "13px 19px", background: "#079BD3", color: "#FFFFFF", borderRadius: 7, fontSize: 12, fontWeight: 800 }}>CREATE SELLER ACCOUNT →</Link>
          <Link href="/price-checker/" style={{ color: "#087FAE", fontSize: 12, fontWeight: 800 }}>EXPLORE PRICE CHECKER</Link>
        </div>
      </section>

      <section id="business-services" style={{ maxWidth: 1120, margin: "0 auto", padding: "42px 0 0", borderTop: "1px solid #DCE8F1", scrollMarginTop: 24 }}>
        <p style={{ margin: "0 0 8px", color: "#079BD3", fontSize: 11, fontWeight: 800, letterSpacing: ".16em" }}>02 / EKHAYA TECHNOLOGIES</p>
        <h2 style={{ maxWidth: 720, margin: 0, fontFamily: "Manrope,sans-serif", fontSize: "clamp(29px,4vw,42px)", letterSpacing: "-.045em" }}>Business services</h2>
        <p style={{ maxWidth: 650, margin: "12px 0 26px", color: "#60758A", fontSize: 14, lineHeight: 1.8 }}>Practical digital services for businesses. Clear monthly pricing where available; tailored quotations for custom work.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 12 }}>
          {services.map((service, index) => (
            <article key={service.title} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, padding: "20px 21px", background: "#FFFFFF", border: "1px solid #DCE8F1", borderRadius: 9 }}>
              <div style={{ minWidth: 0 }}>
                <span style={{ color: "#079BD3", fontSize: 10, fontWeight: 800, letterSpacing: ".12em" }}>0{index + 1}</span>
                <h3 style={{ margin: "7px 0 6px", fontFamily: "Manrope,sans-serif", fontSize: 16 }}>{service.title}</h3>
                <p style={{ margin: 0, color: "#60758A", fontSize: 12, lineHeight: 1.7 }}>{service.description}</p>
              </div>
              <div style={{ flex: "0 0 auto", textAlign: "right", paddingTop: 15 }}>
                <strong style={{ display: "block", color: "#071B31", fontSize: service.price === "Custom quote" ? 12 : 23, whiteSpace: "nowrap" }}>{service.price}</strong>
                {service.unit && <span style={{ color: "#60758A", fontSize: 10 }}>{service.unit}</span>}
              </div>
            </article>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap", marginTop: 26, padding: "26px clamp(22px,4vw,36px)", background: "#071B31", color: "#FFFFFF", borderRadius: 12 }}>
          <div>
            <p style={{ margin: "0 0 8px", color: "#00A9E8", fontSize: 10, fontWeight: 800, letterSpacing: ".16em" }}>LET&apos;S TALK ABOUT YOUR PROJECT</p>
            <h2 style={{ margin: 0, fontFamily: "Manrope,sans-serif", fontSize: "clamp(21px,3vw,28px)" }}>Have a business challenge to solve?</h2>
            <p style={{ margin: "8px 0 0", color: "#C5D7E5", fontSize: 13, lineHeight: 1.7 }}>Tell us what you need. We&apos;ll help you scope a practical solution.</p>
          </div>
          <a href="mailto:support@ekhayatech.co.za?subject=Ekhaya%20Technologies%20Enquiry" style={{ padding: "13px 18px", background: "#079BD3", borderRadius: 7, color: "#FFFFFF", fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>CONTACT OUR TEAM →</a>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
