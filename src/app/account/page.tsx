"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

const supabaseUrl = "https://itxxnhcjjiynrmivexcb.supabase.co";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export default function AccountPage() {
  const [mode,setMode] = useState<"signin"|"signup"|"reset"|"new-password"|"accept-partner">("signin");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [name,setName] = useState("");
  const [privacyAccepted,setPrivacyAccepted] = useState(false);
  const [marketingOptIn,setMarketingOptIn] = useState(false);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [recoveryToken,setRecoveryToken] = useState("");
  const [referralCode,setReferralCode] = useState("");
  const [partnerInvitationId,setPartnerInvitationId] = useState("");
  const [partnerLinkCode,setPartnerLinkCode] = useState("SAECHAMBER");
  const [accountType,setAccountType] = useState<"merchant"|"seller"|"partner"|"owner"|"elevate">("seller");
  const [roleChosen,setRoleChosen] = useState(true);
  const [signedIn,setSignedIn] = useState(false);
  const [availableRoles,setAvailableRoles] = useState<string[]>([]);
  const [checkingAccess,setCheckingAccess] = useState(false);
  const destinations = { seller: "/price-checker/", partner: "/partner/saechamber/", owner: "/owner/", elevate: "/elevate/" } as const;
  async function loadAccountRoles(accessToken: string) {
    const headers={apikey:anonKey,Authorization:"Bearer "+accessToken};
    const userResponse=await fetch(supabaseUrl+"/auth/v1/user",{headers,cache:"no-store"});
    if(!userResponse.ok) throw new Error("Your sign-in session has expired. Please sign in again.");
    const user=await userResponse.json();
    const [profileResponse,partnerResponse]=await Promise.all([
      fetch(supabaseUrl+"/rest/v1/profiles?select=id&id=eq."+encodeURIComponent(user.id)+"&limit=1",{headers,cache:"no-store"}),
      fetch(supabaseUrl+"/rest/v1/partner_programs?select=id,status,login_blocked_at&partner_user_id=eq."+encodeURIComponent(user.id)+"&limit=1",{headers,cache:"no-store"})
    ]);
    if(!profileResponse.ok) throw new Error("Could not verify your Price Checker seller permissions.");
    if(!partnerResponse.ok) throw new Error("Could not verify your partner permissions. Please contact Ekhaya support.");
    const profiles=await profileResponse.json();
    const partners=await partnerResponse.json();
    const roles:string[]=[];
    // A Price Checker role exists only when this user has a seller profile.
    if(Array.isArray(profiles)&&profiles.length) roles.push("seller");
    // Partner access requires an active, unblocked partner assignment.
    if(Array.isArray(partners)&&partners.some((p:{status?:string;login_blocked_at?:string|null})=>p.status==="active"&&!p.login_blocked_at)) roles.push("partner");
    const app=user.app_metadata??{};
    // Owner and Elevate access are explicit server-managed grants, never inferred from authentication alone.
    if(app.role==="owner"||app.is_owner===true||Array.isArray(app.roles)&&app.roles.includes("owner")) roles.push("owner");
    if((app.role==="elevate"||Array.isArray(app.roles)&&app.roles.includes("elevate"))||(user.user_metadata?.product==="elevate"&&Boolean(user.email_confirmed_at))) roles.push("elevate");
    return roles;
  }
  useEffect(()=>{
    const requestedRole = new URLSearchParams(window.location.search).get("role");
    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    if (requestedMode === "signup" && (!requestedRole || requestedRole === "seller" || requestedRole === "elevate")) setMode("signup");
    if (requestedRole === "merchant") { window.location.replace("https://hub.ekhayatech.co.za/login"); return; }
    if (requestedRole === "seller" || requestedRole === "partner" || requestedRole === "owner" || requestedRole === "elevate") { setAccountType(requestedRole); setRoleChosen(true); if (requestedRole === "owner") setEmail("luxolog@ekhayatech.co.za"); } else { setAccountType("seller"); setRoleChosen(true); }
    const referral = new URLSearchParams(window.location.search).get("ref");
    if(referral) setReferralCode(referral.toUpperCase().replace(/[^A-Z0-9_-]/g,""));
    const params = new URLSearchParams(window.location.hash.replace(/^#/,""));
    const token = params.get("access_token");
    const inviteId = new URLSearchParams(window.location.search).get("partner_invite");
    if(params.get("type")==="invite" && token && inviteId){
      setRecoveryToken(token);
      setPartnerInvitationId(inviteId);
      setMode("accept-partner");
      setMessage("Welcome. Create your password and choose the unique code for your SA eChamber seller referral link.");
      window.history.replaceState({},document.title,window.location.pathname+window.location.search);
      return;
    }
    if(params.get("type")==="recovery" && token){
      setRecoveryToken(token);
      setMode("new-password");
      setPassword("");
      setMessage("Choose a new password for your seller account.");
      window.history.replaceState({},document.title,window.location.pathname+window.location.search);
    } else if(params.get("error_description")){
      setMessage((params.get("error_description") || "").replace(/\+/g," "));
    }
  },[]);
  useEffect(()=>{
    let active=true;
    try {
      const requestedRole = new URLSearchParams(window.location.search).get("role");
      const raw = requestedRole === "owner" ? sessionStorage.getItem("ekhaya_owner_session") : requestedRole === "elevate" ? localStorage.getItem("ekhaya_elevate_session") : localStorage.getItem("ekhaya_session");
      if(raw){
        const session=JSON.parse(raw);
        if(session?.access_token){
          setSignedIn(true); setMode("signin"); setCheckingAccess(true);
          loadAccountRoles(session.access_token).then(roles=>{if(active)setAvailableRoles(roles);})
            .catch(e=>{if(active)setMessage(e instanceof Error?e.message:"Could not verify account access.");})
            .finally(()=>{if(active)setCheckingAccess(false);});
        }
      }
    } catch { sessionStorage.removeItem("ekhaya_owner_session"); localStorage.removeItem("ekhaya_session"); }
    return ()=>{active=false;};
  },[]);
  async function submit() {
    setBusy(true); setMessage("");
    try {
      if(accountType==="merchant") throw new Error("Hub merchant sign-in is not connected to the unified account system yet. Do not enter merchant credentials here. Seller, partner and owner access remain separate.");
      if(!anonKey) throw new Error("Account services are not configured. Please contact Ekhaya support.");
      if(mode==="signup" && !privacyAccepted) throw new Error("Please read and acknowledge the Privacy Notice before creating an account.");
      if(mode==="reset"){
        const response=await fetch(supabaseUrl+"/auth/v1/recover?redirect_to="+encodeURIComponent(window.location.origin+"/account/?role="+accountType),{method:"POST",headers:{"Content-Type":"application/json","apikey":anonKey},body:JSON.stringify({email})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(data.msg??data.message??data.error_description??"Unable to send password reset email.");
        setMessage("If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.");
        return;
      }
      if(mode==="accept-partner"){
        if(!recoveryToken || !partnerInvitationId) throw new Error("Your invitation link is missing or expired. Ask Ekhaya to send another invitation.");
        if(password.length<8) throw new Error("Choose a password with at least 8 characters.");
        const passwordResponse=await fetch(supabaseUrl+"/auth/v1/user",{method:"PUT",headers:{"Content-Type":"application/json","apikey":anonKey,"Authorization":"Bearer "+recoveryToken},body:JSON.stringify({password})});
        const passwordData=await passwordResponse.json().catch(()=>({}));
        if(!passwordResponse.ok) throw new Error(passwordData.msg??passwordData.message??"Unable to set your password.");
        const acceptResponse=await fetch(supabaseUrl+"/functions/v1/accept-saechamber-partner-invitation",{method:"POST",headers:{"Content-Type":"application/json","apikey":anonKey,"Authorization":"Bearer "+recoveryToken},body:JSON.stringify({invitation_id:partnerInvitationId,referral_code:partnerLinkCode})});
        const accepted=await acceptResponse.json().catch(()=>({}));
        if(!acceptResponse.ok) throw new Error(accepted.error??"Unable to accept partner invitation.");
        const session={access_token:recoveryToken,token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:accepted.user};
        localStorage.setItem("ekhaya_session",JSON.stringify(session));
        setMessage("Your SA eChamber partner account is ready. Opening your partner dashboard…");
        window.location.href="/partner/saechamber/";
        return;
      }
      if(mode==="new-password"){
        if(!recoveryToken) throw new Error("Your password reset link is missing or expired. Request a new reset email.");
        const response=await fetch(supabaseUrl+"/auth/v1/user",{method:"PUT",headers:{"Content-Type":"application/json","apikey":anonKey,"Authorization":"Bearer "+recoveryToken},body:JSON.stringify({password})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.msg??data.message??data.error_description??"Unable to update password.");
        setRecoveryToken("");
        setPassword("");
        setMode("signin");
        setMessage("Your password has been updated. Sign in using your new password.");
        return;
      }
      const endpoint = mode === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
      const response = await fetch(supabaseUrl+endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":anonKey},body:JSON.stringify(mode==="signup"?{email,password,data:{display_name:name,product:accountType,privacy_notice_acknowledged_at:new Date().toISOString(),privacy_notice_version:"2026-11-16",marketing_opt_in:marketingOptIn,...(referralCode?{referral_code:referralCode}:{})}}:{email,password})});
      const data = await response.json();
      if(!response.ok) throw new Error(data.msg??data.message??data.error_description??"Unable to process your account request.");
      if(data.access_token) {
        const session={...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in??3600)};
        if(mode==="signin"){
          const roles=await loadAccountRoles(session.access_token);
          setAvailableRoles(roles);
          if(!roles.includes(accountType)) throw new Error("This login is not authorised for the selected "+(accountType==="owner"?"Admin/Owner":accountType)+" account. Contact Ekhaya support if you believe this is incorrect.");
          if (accountType === "owner") { sessionStorage.setItem("ekhaya_owner_session", JSON.stringify(session)); localStorage.removeItem("ekhaya_session"); localStorage.removeItem("ekhaya_elevate_session"); } else if (accountType === "elevate") { localStorage.setItem("ekhaya_elevate_session", JSON.stringify(session)); } else { localStorage.setItem("ekhaya_session", JSON.stringify(session)); }
          setSignedIn(true);
          window.location.href=destinations[accountType];
          return;
        }
        if (mode === "signup") {
          if (!session.user?.email_confirmed_at) {
            setMessage("Your account has been created. Check your email and verify your address before signing in to Ekhaya Elevate.");
            setMode("signin");
            return;
          }
          const roles = await loadAccountRoles(session.access_token);
          if (!roles.includes(accountType)) throw new Error("Your account was created, but Elevate access could not be confirmed. Please contact Ekhaya support.");
          if (accountType === "elevate") localStorage.setItem("ekhaya_elevate_session", JSON.stringify(session));
          else localStorage.setItem("ekhaya_session", JSON.stringify(session));
        }
        window.location.href=destinations[accountType];
        return;
      } else {
        setMessage("Account created. Check your email to confirm your address, then sign in.");
        setMode("signin");
      }
    } catch(e) { setMessage(e instanceof Error?e.message:"Account request failed."); }
    finally { setBusy(false); }
  }
  function signOut(){sessionStorage.removeItem("ekhaya_owner_session");localStorage.removeItem("ekhaya_session");localStorage.removeItem("ekhaya_elevate_session");setSignedIn(false);setAvailableRoles([]);setMessage("You have been signed out.");}
  return <main style={{minHeight:"100vh",background:"#F4F8FC",padding:"28px 5%",color:"#071B31",fontFamily:"Arial,sans-serif"}}>
    <SiteHeader active="account" />
    <section style={{maxWidth:480,margin:"70px auto",background:"#fff",border:"1px solid #DCE8F1",borderRadius:14,padding:28,boxShadow:"0 8px 30px #071b3108"}}>
      <p style={{color:"#079BD3",fontSize:10,fontWeight:800,letterSpacing:2}}>EKHAYA ACCOUNT ACCESS</p>
      <h1 style={{fontSize:30,fontWeight:700,margin:"8px 0 10px"}}>{signedIn?"Your Ekhaya accounts":mode==="signup"?(accountType==="elevate"?"Create your Ekhaya Elevate account":"Create your seller account"):mode==="reset"?"Reset your password":mode==="new-password"?"Choose a new password":mode==="accept-partner"?"Accept partner invitation":roleChosen?`Sign in to your ${accountType==="merchant"?"Hub merchant":accountType} account`:"Choose your account"}</h1>
      <p style={{color:"#60758A",fontSize:13,lineHeight:1.6}}>{signedIn?"Select an authorised workspace to continue.":roleChosen?(accountType==="merchant"?"Hub merchant access is not yet connected to this account page.":accountType==="seller"?"Access your Price Checker seller workspace.":accountType==="partner"?"Access your Ekhaya partner workspace.":accountType==="elevate"?"Access your Ekhaya Elevate marketing workspace.":"Restricted Ekhaya platform owner access."):"Select the account type you want to access."}</p>
      {!signedIn&&mode!=="accept-partner"&&mode!=="reset"&&mode!=="new-password"&&<p style={{fontSize:11,color:"#60758A",margin:"12px 0 18px"}}>{accountType==="seller"?"Price Checker seller access":accountType==="owner"?"Private platform owner access":accountType==="partner"?"Partner workspace access":"Ekhaya Elevate access"} · This sign-in is only for this service.</p>}

      {signedIn&&<div style={{background:"#F4F8FC",border:"1px solid #DCE8F1",borderRadius:10,padding:14,marginBottom:14}}>
        <strong style={{fontSize:13}}>Your available accounts</strong>
        {checkingAccess?<p style={{fontSize:12,color:"#60758A",marginBottom:0}}>Checking your account permissions…</p>:<div style={{display:"grid",gap:8,marginTop:10}}>
          {([{id:"seller",title:"Seller account",href:"/price-checker/"},{id:"partner",title:"Partner account",href:"/partner/saechamber/"},{id:"elevate",title:"Ekhaya Elevate",href:"/elevate/"},{id:"owner",title:"Admin / Owner account",href:"/owner/"}] as const).filter(item=>availableRoles.includes(item.id)).map(item=><Link key={item.id} href={item.href} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"#fff",border:"1px solid #DCE8F1",borderRadius:8,padding:"10px 12px",color:"#087EAC",fontSize:13,fontWeight:700,textDecoration:"none"}}>{item.title}<span>Open →</span></Link>)}
          {!availableRoles.length&&<p style={{fontSize:12,color:"#60758A",margin:0}}>Your account permissions could not be confirmed. Please sign in again.</p>}
        </div>}
      </div>}
      {!signedIn&&mode==="signup"&&(accountType==="seller"||accountType==="elevate")&&<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" style={field}/>}
      {!signedIn&&mode==="signup"&&(accountType==="seller"||accountType==="elevate")&&<div style={{fontSize:12,lineHeight:1.6,color:"#40566B",marginTop:14}}><label style={{display:"flex",gap:9,alignItems:"flex-start"}}><input type="checkbox" checked={privacyAccepted} onChange={e=>setPrivacyAccepted(e.target.checked)} style={{marginTop:3}}/><span>I have read and acknowledge the <Link href="/privacy/" target="_blank">Ekhaya Privacy Notice</Link>. I understand how my account information will be processed. *</span></label><label style={{display:"flex",gap:9,alignItems:"flex-start",marginTop:10}}><input type="checkbox" checked={marketingOptIn} onChange={e=>setMarketingOptIn(e.target.checked)} style={{marginTop:3}}/><span>Optional: Send me product news and offers. I can opt out at any time.</span></label></div>}
      {mode==="accept-partner"&&<><p style={{fontSize:13,color:"#40566B",lineHeight:1.6}}>Create your own secure password and choose a unique referral code. Your link will be yours to share with prospective sellers.</p><input value={partnerLinkCode} onChange={e=>setPartnerLinkCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,20))} placeholder="Your unique link code (5–20 letters/numbers)" style={field}/></>}
      {!signedIn&&accountType!=="merchant"&&mode!=="new-password"&&mode!=="accept-partner"&&<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" style={field}/>}
      {accountType!=="merchant"&&(!signedIn||mode==="new-password"||mode==="accept-partner")&&mode!=="reset"&&<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="new-password"?"New password (at least 8 characters)":"Password (at least 8 characters)"} style={field}/>}
      {!signedIn&&accountType==="merchant"&&<p role="status" style={{fontSize:12,lineHeight:1.7,color:"#76551A",background:"#FFF7E6",border:"1px solid #F2D9A6",padding:12,borderRadius:8}}>Hub merchant sign-in is not connected on this page yet. No merchant credentials should be entered here. Please return to the Ekhaya Hub page for current access information.</p> }
      {!signedIn&&accountType!=="merchant"&&<button onClick={submit} disabled={busy||(mode!=="new-password"&&mode!=="accept-partner"&&!email)||(mode!=="reset"&&password.length<8)||(mode==="accept-partner"&&partnerLinkCode.length<5)||(mode==="signup"&&accountType!=="seller"&&accountType!=="elevate")} style={{width:"100%",padding:14,background:"#079BD3",border:0,borderRadius:8,color:"#fff",fontWeight:700,marginTop:12,cursor:"pointer"}}>{busy?"Please wait…":mode==="signup"?(accountType==="elevate"?"Create Elevate account":"Create seller account"):mode==="reset"?"Send reset link":mode==="new-password"?"Update password":mode==="accept-partner"?"Accept invitation & create account":"Sign in"}</button>}
      {!signedIn&&accountType!=="merchant"&&mode==="signin"&&<button onClick={()=>{setMode("reset");setMessage("");}} style={{width:"100%",padding:10,background:"transparent",border:0,color:"#079BD3",fontWeight:700,cursor:"pointer"}}>Forgot password?</button>}
      {!signedIn&&(accountType==="seller"||accountType==="elevate")&&mode!=="accept-partner"&&<button onClick={()=>{setMode(mode==="signup"?"signin":mode==="signin"?"signup":"signin");setMessage("");}} style={{width:"100%",padding:12,background:"transparent",border:0,color:"#079BD3",fontWeight:700,cursor:"pointer"}}>{mode==="signup"?"Already registered? Sign in":mode==="reset"||mode==="new-password"?"Back to sign in":accountType==="elevate"?"New to Ekhaya Elevate? Create an account":"New to Ekhaya? Create a seller account"}</button>}
      {signedIn&&<button onClick={signOut} style={{width:"100%",padding:10,border:"1px solid #DCE8F1",borderRadius:8,background:"#fff",color:"#071B31"}}>Sign out</button>}
      {message&&<p role="status" style={{fontSize:12,lineHeight:1.6,color:"#304B63",background:"#F4F8FC",padding:12,borderRadius:8}}>{message}</p>}
      <p style={{fontSize:10,color:"#71869A",lineHeight:1.6,marginTop:16}}>Use a unique password. Ekhaya never asks for your marketplace Seller Central password here.</p>
    </section>
    <SiteFooter />
  </main>;
}
const field: React.CSSProperties = {boxSizing:"border-box",width:"100%",height:46,padding:"0 12px",border:"1px solid #DCE8F1",borderRadius:7,marginTop:10,fontSize:14};
