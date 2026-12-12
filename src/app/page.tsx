import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const platforms = [
  { number: "01", name: "Ekhaya Hub", tag: "Online stores", description: "Launch and manage your own online store, products and customer orders from one workspace.", href: "/hub/", action: "Explore Ekhaya Hub" },
  { number: "02", name: "Ekhaya POS", tag: "Sales & stock management", description: "Manage products, record in-person sales, keep stock under control and give your business clear, organised sales records.", href: "/pos/", action: "Explore Ekhaya POS" },
  { number: "03", name: "Ekhaya Price Checker", tag: "Marketplace intelligence", description: "Research marketplace prices, estimate selling costs and assess potential product profitability.", href: "/price-checker/", action: "Explore Price Checker" },
  { number: "04", name: "Ekhaya Elevate", tag: "AI marketing & brand growth", description: "Build your brand presence with business profiles, AI-assisted content, campaigns, a content calendar and marketing insights.", href: "/elevate/", action: "Explore Ekhaya Elevate" },
];
const capabilities = [
  ["Custom applications", "Web and mobile applications shaped around the way your organisation works."],
  ["Business systems", "Connected workflows that organise information and reduce repetitive tasks."],
  ["E-commerce solutions", "Online stores, marketplace tools and practical digital selling infrastructure."],
];
export default function HomePage() {
  return <main className="site-page" style={{minHeight:"100vh",background:"#F4F8FC",color:"#071B31",padding:"0 clamp(20px,6vw,76px)"}}>
    <SiteHeader active="home" />
    <section style={{maxWidth:1240,margin:"0 auto",padding:"clamp(76px,10vw,128px) 0 94px"}}>
      <p style={{margin:"0 0 20px",color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".19em",textTransform:"uppercase"}}>DIGITAL SOLUTIONS. BUILT AROUND YOU. · SOUTH AFRICA</p>
      <h1 style={{maxWidth:1000,margin:0,fontFamily:"Manrope,sans-serif",fontSize:"clamp(44px,7.6vw,88px)",lineHeight:1.02,letterSpacing:"-.065em",fontWeight:800}}>Digital solutions <span style={{color:"#079BD3"}}>built around you.</span></h1>
      <p style={{maxWidth:680,margin:"28px 0 0",color:"#60758A",fontSize:"clamp(17px,2vw,20px)",lineHeight:1.8}}>Ekhaya Technologies brings together practical digital platforms and tailored business solutions — helping entrepreneurs and organisations build, manage and grow with technology that fits their needs.</p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:34}}><Link href="#platforms" style={{display:"inline-flex",padding:"15px 21px",background:"#071B31",color:"#fff",borderRadius:7,fontSize:13,fontWeight:800}}>Explore our platforms <span style={{marginLeft:14}}>↗</span></Link><Link href="/solutions/" style={{display:"inline-flex",alignItems:"center",padding:"14px 20px",border:"1px solid #C9D8E5",borderRadius:7,color:"#071B31",fontSize:13,fontWeight:800}}>What we do</Link></div>
    </section>
    <section id="platforms" style={{maxWidth:1240,margin:"0 auto",padding:"38px 0 92px",borderTop:"1px solid #DCE8F1",scrollMarginTop:25}}>
      <p style={{margin:"0 0 10px",color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".18em"}}>OUR DIGITAL PLATFORMS</p>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:24,flexWrap:"wrap",marginBottom:28}}><h2 style={{maxWidth:600,margin:0,fontFamily:"Manrope,sans-serif",fontSize:"clamp(30px,4.4vw,48px)",lineHeight:1.12,letterSpacing:"-.045em"}}>Tools built to solve real business needs.</h2><p style={{maxWidth:390,margin:0,color:"#60758A",fontSize:14,lineHeight:1.7}}>Choose a platform to learn more, or speak to us about a solution for your organisation.</p></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:18}}>{platforms.map(p=><article key={p.number} style={{minHeight:300,display:"flex",flexDirection:"column",padding:"clamp(25px,3.5vw,38px)",background:"#fff",border:"1px solid #DCE8F1",borderRadius:12,boxShadow:"0 14px 40px rgba(7,27,49,.035)"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:11,fontWeight:800,letterSpacing:".16em",color:"#079BD3"}}>{p.number} / PLATFORM</span><span style={{fontSize:11,color:"#60758A"}}>{p.tag}</span></div><h3 style={{margin:"35px 0 12px",fontFamily:"Manrope,sans-serif",fontSize:"clamp(25px,3vw,32px)",letterSpacing:"-.04em"}}>{p.name}</h3><p style={{margin:0,color:"#60758A",fontSize:15,lineHeight:1.8}}>{p.description}</p><Link href={p.href} style={{marginTop:"auto",paddingTop:28,color:"#087FAE",fontSize:13,fontWeight:800}}>{p.action} →</Link></article>)}</div>
    </section>
    <section style={{maxWidth:1240,margin:"0 auto",padding:"38px 0 82px",borderTop:"1px solid #DCE8F1"}}>
      <p style={{margin:"0 0 10px",color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".18em"}}>WHAT WE DO</p><h2 style={{margin:"0 0 28px",fontFamily:"Manrope,sans-serif",fontSize:"clamp(30px,4vw,44px)",letterSpacing:"-.045em"}}>Technology services for growing businesses.</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,250px),1fr))",gap:24}}>{capabilities.map(([title,description],i)=><article key={title} style={{paddingTop:18,borderTop:"2px solid #079BD3"}}><span style={{fontSize:11,color:"#079BD3",fontWeight:800}}>0{i+1}</span><h3 style={{margin:"13px 0 8px",fontFamily:"Manrope,sans-serif",fontSize:20}}>{title}</h3><p style={{margin:0,color:"#60758A",fontSize:14,lineHeight:1.8}}>{description}</p></article>)}</div>
      <Link href="/solutions/" style={{display:"inline-flex",marginTop:32,color:"#087FAE",fontSize:13,fontWeight:800}}>View all services →</Link>
    </section>
    <section style={{maxWidth:1240,margin:"0 auto",padding:"clamp(28px,5vw,48px)",background:"#071B31",color:"#fff",borderRadius:14,display:"flex",justifyContent:"space-between",alignItems:"center",gap:24,flexWrap:"wrap"}}><div><p style={{margin:"0 0 9px",color:"#00A9E8",fontSize:11,fontWeight:800,letterSpacing:".16em"}}>LET&apos;S BUILD SOMETHING USEFUL</p><h2 style={{margin:0,fontFamily:"Manrope,sans-serif",fontSize:"clamp(25px,3.5vw,38px)",letterSpacing:"-.04em"}}>Have a business challenge to solve?</h2><p style={{margin:"10px 0 0",color:"#C5D7E5",fontSize:14,lineHeight:1.7}}>Tell us what you need. We&apos;ll help you explore a practical solution.</p></div><Link href="/contact/" style={{padding:"14px 19px",background:"#079BD3",borderRadius:7,color:"#fff",fontSize:12,fontWeight:800}}>CONTACT OUR TEAM →</Link></section>
    <SiteFooter />
  </main>;
}
