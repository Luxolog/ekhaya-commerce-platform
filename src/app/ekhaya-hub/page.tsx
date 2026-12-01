import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const plans = [
  { name: "Free", price: "R0", detail: "Start your online store", features: ["1 online store", "Up to 5 products", "3 images per product", "Essential storefront themes", "Ekhaya Hub store address"] },
  { name: "Growth", price: "R89", detail: "More room to showcase and sell", features: ["1 online store", "Up to 30 products", "8 images per product", "Standard storefront themes", "Custom domain connection", "Discounts and sales insights"] },
  { name: "Business", price: "R149", detail: "A stronger customer experience", featured: true, features: ["1 online store", "Up to 100 products", "10 images per product", "Advanced storefront styling", "Custom domain connection", "Customer accounts and enhanced analytics"] },
  { name: "Scale", price: "R199", detail: "Multiple stores as you grow", features: ["Up to 3 online stores", "Up to 500 products total", "10 images per product", "Advanced marketing and reporting", "Up to 5 team members"] },
];

const journey = [
  ["01", "Create your account", "Register on Ekhaya and start your merchant setup."],
  ["02", "Choose your store plan", "Select the plan that matches your business and product catalogue."],
  ["03", "Set up your storefront", "Add your business name, logo, store details and preferred design."],
  ["04", "Add your products", "Upload product images, descriptions, prices and available stock."],
  ["05", "Configure your store", "Set up delivery, payment options and the essential store settings."],
  ["06", "Review and publish", "Check your storefront, publish it and share your store link with customers."],
  ["07", "Manage and grow", "Manage orders, update products and keep growing your online business."],
];

const features = [
  ["Your own storefront", "Create a branded online shop with products, collections and a mobile-friendly shopping experience."],
  ["Product management", "Add and organise products, images, digital items and catalogue information."],
  ["Orders in one place", "Keep customer orders and store activity organised in your merchant workspace."],
  ["Your domain, your brand", "Connect a domain you own on an eligible plan. Domain registration is separate."],
  ["Store themes", "Choose a storefront look and shape it around your business identity."],
  ["Room to grow", "Move between plans as your catalogue and business needs expand."],
];

export default function EkhayaHubPage() {
  return <main style={{minHeight:"100vh",padding:"0 clamp(20px,6vw,76px) 64px",color:"#071B31",background:"#F4F8FC"}}>
    <SiteHeader active="ekhaya-hub"/>
    <section style={{maxWidth:1120,margin:"0 auto",padding:"76px 0 58px"}}>
      <p style={{color:"#079BD3",fontSize:11,letterSpacing:".18em",fontWeight:800}}>YOUR BUSINESS. YOUR STORE. YOUR WAY.</p>
      <h1 style={{maxWidth:950,fontFamily:"Manrope,sans-serif",fontSize:"clamp(42px,6.5vw,76px)",lineHeight:1.05,letterSpacing:"-.055em",margin:"18px 0"}}>Own your own online store in <span style={{color:"#079BD3"}}>a few simple steps.</span></h1>
      <p style={{color:"#60758A",fontSize:17,lineHeight:1.85,maxWidth:760}}>Turn your business idea into an online store. Create your account, set up your storefront, add your products and get ready to welcome customers — all through one connected platform.</p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:28}}>
        <Link href="/account/?role=merchant" style={{padding:"14px 20px",background:"#071B31",color:"#fff",borderRadius:7,fontSize:12,fontWeight:800}}>START MY ONLINE STORE →</Link>
        <Link href="#merchant-access" style={{padding:"13px 19px",border:"1px solid #C9D8E5",color:"#071B31",borderRadius:7,fontSize:12,fontWeight:800}}>ALREADY HAVE A STORE? SIGN IN</Link>
      </div>
    </section>
    <section style={{maxWidth:1120,margin:"0 auto",padding:"36px 0 66px",borderTop:"1px solid #DCE8F1"}}>
      <p style={{color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".16em"}}>YOUR JOURNEY TO OWNING AN ONLINE STORE</p>
      <h2 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(30px,4vw,44px)",letterSpacing:"-.045em",margin:"8px 0 28px"}}>From idea to your first online order.</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,245px),1fr))",gap:14}}>
        {journey.map(([number,title,description])=><article key={number} style={{padding:23,background:"#fff",border:"1px solid #DCE8F1",borderRadius:10}}>
          <span style={{color:"#079BD3",fontSize:12,fontWeight:800,letterSpacing:".12em"}}>STEP {number}</span><h3 style={{margin:"12px 0 8px",fontFamily:"Manrope,sans-serif",fontSize:18}}>{title}</h3><p style={{margin:0,color:"#60758A",fontSize:13,lineHeight:1.75}}>{description}</p>
        </article>)}
      </div>
    </section>
    <section style={{maxWidth:1120,margin:"0 auto",padding:"35px 0 64px",borderTop:"1px solid #DCE8F1"}}>
      <p style={{color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".16em"}}>THE PLATFORM</p>
      <h2 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(30px,4vw,44px)",letterSpacing:"-.045em",margin:"8px 0 26px"}}>Everything you need to manage your store.</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,270px),1fr))",gap:14}}>
        {features.map(([title,desc],i)=><article key={title} style={{padding:23,background:"#fff",border:"1px solid #DCE8F1",borderRadius:10}}><span style={{color:"#079BD3",fontSize:11,fontWeight:800}}>0{i+1}</span><h3 style={{margin:"13px 0 8px",fontFamily:"Manrope,sans-serif",fontSize:19}}>{title}</h3><p style={{color:"#60758A",fontSize:13,lineHeight:1.75,margin:0}}>{desc}</p></article>)}
      </div>
    </section>
    <section id="plans" style={{maxWidth:1120,margin:"0 auto",padding:"35px 0 64px",borderTop:"1px solid #DCE8F1",scrollMarginTop:24}}>
      <p style={{color:"#079BD3",fontSize:11,fontWeight:800,letterSpacing:".16em"}}>EKHAYA HUB PLANS</p>
      <h2 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(30px,4vw,44px)",letterSpacing:"-.045em",margin:"8px 0"}}>Choose the space your business needs.</h2>
      <p style={{color:"#60758A",fontSize:13,lineHeight:1.7,margin:"0 0 26px"}}>Monthly plan prices shown in South African rand. Review the included limits before choosing a plan.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,235px),1fr))",gap:14,alignItems:"stretch"}}>
        {plans.map(plan=><article key={plan.name} style={{display:"flex",flexDirection:"column",padding:23,background:plan.featured?"#071B31":"#fff",color:plan.featured?"#fff":"#071B31",border:plan.featured?"1px solid #071B31":"1px solid #DCE8F1",borderRadius:11}}>
          {plan.featured&&<span style={{alignSelf:"flex-start",padding:"5px 8px",background:"#079BD3",borderRadius:4,color:"#fff",fontSize:9,fontWeight:800,letterSpacing:".12em",marginBottom:12}}>POPULAR PLAN</span>}
          <h3 style={{margin:0,fontFamily:"Manrope,sans-serif",fontSize:20}}>{plan.name}</h3><p style={{margin:"5px 0 0",color:plan.featured?"#C5D7E5":"#60758A",fontSize:12}}>{plan.detail}</p>
          <p style={{margin:"19px 0",fontSize:38,fontWeight:800,letterSpacing:"-.05em"}}>{plan.price}<span style={{fontSize:11,fontWeight:500,letterSpacing:0,color:plan.featured?"#C5D7E5":"#60758A"}}>/ month</span></p>
          <ul style={{listStyle:"none",padding:0,margin:"0 0 22px",display:"grid",gap:10}}>{plan.features.map(f=><li key={f} style={{display:"flex",gap:8,fontSize:12,lineHeight:1.5,color:plan.featured?"#E1EAF1":"#52677B"}}><span style={{color:"#079BD3"}}>✓</span>{f}</li>)}</ul>
          <Link href="/account/?role=merchant" style={{marginTop:"auto",display:"block",textAlign:"center",padding:"12px 14px",background:plan.featured?"#079BD3":"#071B31",color:"#fff",borderRadius:6,fontSize:11,fontWeight:800}}>GET STARTED →</Link>
        </article>)}
      </div>
      <p style={{marginTop:18,color:"#60758A",fontSize:11,lineHeight:1.7}}>Some advanced capabilities, payment processing, domain registration and external email services may require separate configuration or charges. Confirm current feature availability before purchasing.</p>
    </section>
    <section id="merchant-access" style={{maxWidth:1120,margin:"0 auto",padding:"30px clamp(22px,4vw,36px)",background:"#071B31",color:"#fff",borderRadius:12,scrollMarginTop:24}}>
      <p style={{margin:"0 0 8px",color:"#00A9E8",fontSize:10,fontWeight:800,letterSpacing:".16em"}}>EXISTING MERCHANTS</p>
      <h2 style={{margin:0,fontFamily:"Manrope,sans-serif",fontSize:25}}>Your store, all in one place.</h2>
      <p style={{margin:"8px 0 16px",color:"#C5D7E5",fontSize:13,lineHeight:1.7}}>Merchant sign-in is being consolidated into this unified platform. The previous standalone Hub sign-in is intentionally not linked from this new site.</p>
      <Link href="/account/?role=merchant" style={{display:"inline-flex",padding:"12px 17px",background:"#079BD3",color:"#fff",borderRadius:7,fontSize:11,fontWeight:800}}>MERCHANT ACCOUNT ACCESS →</Link>
    </section>
    <SiteFooter/>
  </main>;
}
