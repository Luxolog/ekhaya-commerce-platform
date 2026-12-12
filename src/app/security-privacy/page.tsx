import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const section = { marginTop: 28 } as const;
const heading = { fontFamily: "Manrope,sans-serif", fontSize: 20, marginBottom: 8 } as const;
const paragraph = { color: "#40566B", lineHeight: 1.75, marginTop: 0 } as const;

export const metadata = {
  title: "Security & Privacy Centre",
  description: "How Ekhaya Technologies approaches merchant data protection, privacy requests and security reporting.",
};

export default function SecurityPrivacyPage() {
  return (
    <main style={{minHeight:"100vh",background:"#F4F8FC",padding:"24px clamp(20px,6vw,76px) 64px",fontFamily:"'DM Sans',sans-serif",color:"#071B31"}}>
      <SiteHeader active="privacy" />
      <section style={{maxWidth:900,margin:"56px auto 0",padding:"clamp(24px,4vw,44px)",background:"#fff",border:"1px solid #DCE8F1",borderRadius:16}}>
        <p style={{color:"#087FAE",fontWeight:800,fontSize:11,letterSpacing:2}}>EKHAYA TECHNOLOGIES</p>
        <h1 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(32px,5vw,46px)",letterSpacing:"-.04em",lineHeight:1.1,margin:"8px 0 14px"}}>Security & Privacy Centre</h1>
        <p style={{...paragraph,fontSize:16}}>Your business information and the personal information entrusted to your business deserve careful handling. This page explains our approach and how to contact us about privacy or security concerns.</p>
        <div style={{background:"#EFF9FE",border:"1px solid #CDEAF6",borderRadius:10,padding:16,marginTop:22}}>
          <strong>Our commitment</strong>
          <p style={{...paragraph,margin:"6px 0 0"}}>We design access controls to keep merchant workspaces separate, limit access to authorised users and protect information through technical and organisational safeguards. We continuously review and test these controls. No online service can promise zero risk or absolute security.</p>
        </div>
        <div style={section}>
          <h2 style={heading}>Services covered</h2>
          <p style={paragraph}>This centre covers Ekhaya Hub, Ekhaya POS, Ekhaya Price Checker and Ekhaya Elevate. The information each service handles depends on the features you use.</p>
        </div>
        <div style={section}>
          <h2 style={heading}>How we protect information</h2>
          <ul style={{...paragraph,paddingLeft:22}}>
            <li>Account authentication and permission checks for protected areas.</li>
            <li>Database access policies designed to restrict records to the relevant user or merchant workspace.</li>
            <li>Restricted access to operational information and payment-provider credentials.</li>
            <li>Secret scanning and software dependency/security checks in our development workflow.</li>
            <li>Review of security events and suspected unauthorised access.</li>
          </ul>
          <p style={paragraph}>These controls are subject to ongoing implementation and verification across all four services. A control in development or a configured scanner is not, by itself, proof that every live environment is secure.</p>
        </div>
        <div style={section}>
          <h2 style={heading}>Your responsibilities as a merchant</h2>
          <ul style={{...paragraph,paddingLeft:22}}>
            <li>Use a unique password and keep sign-in details confidential.</li>
            <li>Give staff only the access they need and remove access when their role ends.</li>
            <li>Do not upload identity documents, payment card details or other sensitive information unless a feature specifically requests it through an approved secure process.</li>
            <li>Tell us promptly if you suspect an account has been accessed without permission.</li>
          </ul>
        </div>
        <div style={section}>
          <h2 style={heading}>Privacy requests and POPIA</h2>
          <p style={paragraph}>Our handling of personal information is guided by the Protection of Personal Information Act 4 of 2013 (POPIA) and other applicable South African law. Depending on the processing activity, Ekhaya Technologies may act as a responsible party or as an operator processing information for a merchant. These roles and instructions should be documented for the relevant service.</p>
          <p style={paragraph}>You may contact us to ask about personal information, request access or correction, raise an objection, or request deletion where legally permitted. If you are a merchant receiving a request from one of your customers, contact us if you need help identifying the relevant data or process.</p>
          <p style={paragraph}>Read our <Link href="/privacy/" style={{color:"#087FAE",fontWeight:700}}>Privacy Notice</Link>.</p>
        </div>
        <div style={section}>
          <h2 style={heading}>Report a security or privacy concern</h2>
          <p style={paragraph}>If you suspect unauthorised access, loss or disclosure of information, contact us promptly. Please do not send passwords, access tokens, full payment details or unnecessary personal information in your report.</p>
          <p style={{...paragraph,marginBottom:6}}><strong>Ekhaya Technologies</strong></p>
          <p style={paragraph}>Email: <a href="mailto:hello@ekhayatech.co.za" style={{color:"#087FAE",fontWeight:700}}>hello@ekhayatech.co.za</a></p>
        </div>
        <div style={section}>
          <h2 style={heading}>Further information</h2>
          <p style={paragraph}>For information about South Africa&apos;s privacy regulator, visit the <a href="https://inforegulator.org.za/" target="_blank" rel="noreferrer" style={{color:"#087FAE",fontWeight:700}}>Information Regulator</a>.</p>
          <p style={paragraph}>For a technical vulnerability report, see our <a href="https://github.com/Luxolog/ekhaya-commerce-platform/blob/feature/popia-security-readiness/SECURITY.md" target="_blank" rel="noreferrer" style={{color:"#087FAE",fontWeight:700}}>Security Policy</a>.</p>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
