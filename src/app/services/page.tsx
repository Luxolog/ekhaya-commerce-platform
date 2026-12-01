import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const services = [
  ["01","Custom web and mobile applications","Purpose-built digital products designed around your organisation’s workflows, users and goals."],
  ["02","E-commerce websites and online stores","Customer-ready online shopping experiences, product catalogues and connected selling tools."],
  ["03","Business management systems","Practical systems for managing information, operations, customers and everyday business processes."],
  ["04","Business process automation","Connected workflows that reduce repetitive administration and help teams work more efficiently."],
  ["05","Systems integration and API development","Bring existing platforms and services together so information can move reliably between them."],
  ["06","Business intelligence and dashboards","Clear reporting and operational visibility to support informed business decisions."],
  ["07","Hosting, maintenance and technical support","Ongoing technical care, updates and support for the digital services your business relies on."],
  ["08","Tailored digital transformation","A considered approach to improving the way your organisation uses technology."],
];

export default function ServicesPage() {
  return <main style={{minHeight:"100vh",padding:"0 clamp(20px,6vw,76px) 64px",color:"#071B31",background:"#F4F8FC"}}>
    <SiteHeader active="services"/>
    <section style={{maxWidth:1120,margin:"0 auto",padding:"76px 0 52px"}}>
      <p style={{color:"#079BD3",fontSize:11,letterSpacing:".18em",fontWeight:800}}>OUR SERVICES · TAILORED BUSINESS SOLUTIONS</p>
      <h1 style={{maxWidth:920,fontFamily:"Manrope,sans-serif",fontSize:"clamp(42px,6.5vw,76px)",lineHeight:1.05,letterSpacing:"-.055em",margin:"18px 0"}}>Digital solutions <span style={{color:"#079BD3"}}>built around your business.</span></h1>
      <p style={{color:"#60758A",fontSize:17,lineHeight:1.85,maxWidth:780}}>Every business has different challenges. We work with you to understand what you need and deliver practical technology that helps your organisation operate effectively, serve customers and grow.</p>
    </section>
    <section style={{maxWidth:1120,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",gap:14}}>
      {services.map(([number,title,description])=><article key={number} style={{padding:24,background:"#fff",border:"1px solid #DCE8F1",borderRadius:11}}>
        <span style={{color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".14em"}}>{number} / SERVICE</span><h2 style={{fontFamily:"Manrope,sans-serif",fontSize:19,margin:"13px 0 8px"}}>{title}</h2><p style={{color:"#60758A",fontSize:13,lineHeight:1.75,margin:0}}>{description}</p>
      </article>)}
    </section>
    <section id="tailored-solutions" style={{maxWidth:1120,margin:"54px auto 0",padding:"clamp(26px,5vw,46px)",background:"#071B31",color:"#fff",borderRadius:13,scrollMarginTop:24}}>
      <p style={{color:"#00A9E8",fontSize:10,letterSpacing:".16em",fontWeight:800}}>A SOLUTION THAT FITS</p>
      <h2 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(27px,4vw,40px)",margin:"10px 0"}}>Let’s shape the right solution for your business.</h2>
      <p style={{color:"#C5D7E5",fontSize:14,lineHeight:1.8,maxWidth:720}}>Tell us about your goals, current systems and the challenge you want to solve. We’ll discuss the scope, practical options, delivery stages and an appropriate quotation before work begins.</p>
      <Link href="/contact/?service=tailored" style={{display:"inline-block",marginTop:10,padding:"13px 19px",background:"#079BD3",color:"#fff",borderRadius:7,fontWeight:800,fontSize:11}}>REQUEST A TAILORED SOLUTION →</Link>
    </section>
    <SiteFooter/>
  </main>;
}
