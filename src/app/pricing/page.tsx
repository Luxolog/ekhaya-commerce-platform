import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const destinations = [
  { title: "Ekhaya Hub", description: "Compare online store plans, product limits and included storefront capabilities.", href: "/ekhaya-hub/#plans", action: "VIEW HUB PLANS" },
  { title: "Ekhaya Price Checker", description: "Compare seller plans, monthly search allowances and the tools included with each plan.", href: "/price-checker/#plans", action: "VIEW PRICE CHECKER PLANS" },
  { title: "Tailored Business Solutions", description: "Custom applications, integrations and business systems are scoped around your requirements.", href: "/services/#tailored-solutions", action: "REQUEST A QUOTE" },
];

export default function PricingPage() {
  return <main style={{minHeight:"100vh",background:"#F4F8FC",color:"#071B31",padding:"0 clamp(20px,6vw,76px) 64px"}}>
    <SiteHeader active="pricing"/>
    <section style={{maxWidth:1120,margin:"0 auto",padding:"76px 0 48px"}}>
      <p style={{margin:"0 0 14px",color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".18em"}}>PRICING THAT MAKES SENSE</p>
      <h1 style={{maxWidth:820,margin:0,fontFamily:"Manrope,sans-serif",fontSize:"clamp(40px,6vw,66px)",lineHeight:1.06,letterSpacing:"-.055em"}}>Choose the solution <span style={{color:"#079BD3"}}>you need.</span></h1>
      <p style={{maxWidth:700,margin:"20px 0 0",color:"#60758A",fontSize:16,lineHeight:1.8}}>Each Ekhaya platform has its own plans and pricing, so you can compare the costs that apply to your business without unrelated services getting in the way.</p>
    </section>
    <section style={{maxWidth:1120,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:16}}>
      {destinations.map((item,i)=><article key={item.title} style={{padding:26,background:"#fff",border:"1px solid #DCE8F1",borderRadius:11,display:"flex",flexDirection:"column",minHeight:240}}>
        <span style={{color:"#079BD3",fontSize:11,fontWeight:800}}>0{i+1} / PRICING</span><h2 style={{fontFamily:"Manrope,sans-serif",fontSize:23,margin:"15px 0 8px"}}>{item.title}</h2><p style={{color:"#60758A",fontSize:13,lineHeight:1.75,margin:"0 0 22px"}}>{item.description}</p><Link href={item.href} style={{marginTop:"auto",color:"#087FAE",fontSize:11,fontWeight:800}}>{item.action} →</Link>
      </article>)}
    </section>
    <section aria-labelledby="payment-policy-heading" style={{maxWidth:1120,margin:"42px auto 0",padding:22,background:"#EAF7FC",border:"1px solid #B9E4F3",borderRadius:12}}>
      <h2 id="payment-policy-heading" style={{fontFamily:"Manrope,sans-serif",fontSize:20,margin:"0 0 8px",color:"#075477"}}>Payment and customer policy information</h2>
      <p style={{margin:0,color:"#40566B",fontSize:13,lineHeight:1.7}}>Before any online payment is enabled, customers will be shown the service description, total price and billing interval. The PayFast checkout flow will require customers to actively accept the <Link href="/terms-and-conditions/" style={{color:"#075477",fontWeight:800,textDecoration:"underline"}}>Terms and Conditions</Link> and acknowledge the <Link href="/refund-policy/" style={{color:"#075477",fontWeight:800,textDecoration:"underline"}}>Refund Policy</Link> before payment is initiated. Digital services are delivered electronically under our <Link href="/shipping-and-delivery/" style={{color:"#075477",fontWeight:800,textDecoration:"underline"}}>Digital Delivery Policy</Link>. No payment is collected from this pricing page.</p>
    </section>
    <SiteFooter/>
  </main>;
}
