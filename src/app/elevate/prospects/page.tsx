"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Prospect = {
  id: string; name: string; website_url: string | null; email: string | null;
  phone: string | null; whatsapp?: string | null; contact_person?: string | null; industry: string | null; location: string | null;
  stage: string; lead_source: string | null; estimated_value: string | null;
  notes: string | null; next_follow_up_at: string | null; created_at: string;
};

const stages = ["new_lead","researching","audit_completed","report_sent","contacted","meeting_scheduled","proposal_sent","negotiation","converted","not_interested","lost"];
const empty = {name:"",website_url:"",email:"",phone:"",whatsapp:"",contact_person:"",industry:"",location:"",stage:"new_lead",lead_source:"",estimated_value:"",notes:"",next_follow_up_at:""};

export default function ElevateProspectsPage() {
  const [token,setToken]=useState("");
  const [items,setItems]=useState<Prospect[]>([]);
  const [form,setForm]=useState(empty);
  const [editing,setEditing]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [shareReports,setShareReports]=useState<Record<string,{id:string;created_at:string;expires_at:string}[]>>({});

  const load=useCallback(async(t:string)=>{
    const response=await fetch("/api/elevate/prospects",{headers:{Authorization:"Bearer "+t},cache:"no-store"});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"Could not load prospects.");
    setItems(Array.isArray(data.items)?data.items:[]);
  },[]);

  useEffect(()=>{
    try {
      const session=JSON.parse(localStorage.getItem("ekhaya_session")||"null");
      if(!session?.access_token){setError("Sign in with your Ekhaya account to manage prospects.");setLoading(false);return;}
      setToken(session.access_token);
      void load(session.access_token).catch(e=>setError(e instanceof Error?e.message:"Could not load prospects.")).finally(()=>setLoading(false));
    } catch { setError("Please sign in again.");setLoading(false); }
  },[load]);

  async function save(event:FormEvent){
    event.preventDefault();setSaving(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/elevate/prospects",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...form,id:editing||undefined})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not save prospect.");
      setForm(empty);setEditing("");await load(token);setNotice(editing?"Prospect updated.":"Prospect added.");
    }catch(e){setError(e instanceof Error?e.message:"Could not save prospect.");}finally{setSaving(false);}
  }

  async function remove(id:string){
    if(!window.confirm("Delete this prospect and its pipeline record?"))return;
    try{
      const response=await fetch("/api/elevate/prospects?id="+encodeURIComponent(id),{method:"DELETE",headers:{Authorization:"Bearer "+token}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not delete prospect.");
      await load(token);setNotice("Prospect deleted.");
    }catch(e){setError(e instanceof Error?e.message:"Could not delete prospect.");}
  }

  async function manageShares(item:Prospect){
    try{
      const response=await fetch("/api/elevate/prospects/"+item.id+"/share",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not load report links.");
      setShareReports(v=>({...v,[item.id]:Array.isArray(data.reports)?data.reports:[]}));
    }catch(e){setError(e instanceof Error?e.message:"Could not load report links.");}
  }
  async function revokeShare(item:Prospect,reportId:string){
    if(!window.confirm("Revoke this public report link immediately?"))return;
    try{
      const response=await fetch("/api/elevate/prospects/"+item.id+"/share?report_id="+encodeURIComponent(reportId),{method:"DELETE",headers:{Authorization:"Bearer "+token}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not revoke report link.");
      await manageShares(item);setNotice("Share link revoked.");
    }catch(e){setError(e instanceof Error?e.message:"Could not revoke report link.");}
  }

  function edit(item:Prospect){
    setForm({name:item.name,website_url:item.website_url||"",email:item.email||"",phone:item.phone||"",whatsapp:item.whatsapp||"",contact_person:item.contact_person||"",industry:item.industry||"",location:item.location||"",stage:item.stage,lead_source:item.lead_source||"",estimated_value:item.estimated_value||"",notes:item.notes||"",next_follow_up_at:item.next_follow_up_at?new Date(item.next_follow_up_at).toISOString().slice(0,16):""});
    setEditing(item.id);window.scrollTo({top:0,behavior:"smooth"});
  }

  const fieldStyle:React.CSSProperties={width:"100%",padding:11,border:"1px solid #C9D7E3",borderRadius:7,background:"#fff",color:"#071B31",boxSizing:"border-box"};
  const labelStyle:React.CSSProperties={display:"grid",gap:6,fontSize:12,fontWeight:700};
  const card:React.CSSProperties={background:"#fff",border:"1px solid #DCE6EF",borderRadius:10,padding:18};
  return <main style={{minHeight:"100vh",background:"#F3F7FB",color:"#071B31",padding:"28px 18px 70px"}}><div style={{maxWidth:1050,margin:"0 auto"}}>
    <Link href="/elevate/" style={{color:"#087FAE",fontWeight:800,textDecoration:"none"}}>← Ekhaya Elevate</Link>
    <h1 style={{fontSize:38,margin:"24px 0 8px"}}>Prospect Pipeline</h1>
    <p style={{color:"#60758A",lineHeight:1.7}}>Track potential clients, their contact details, sales stage and next follow-up. Records are private to your signed-in account.</p>
    {error&&<p role="alert" style={{background:"#FFF1F0",padding:12,color:"#9B2822"}}>{error}</p>}
    {notice&&<p role="status" style={{background:"#EAF7F0",padding:12,color:"#17643C"}}>{notice}</p>}
    <form onSubmit={save} style={{...card,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,marginTop:22}}>
      <label style={labelStyle}>Business / prospect name<input required maxLength={180} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Website URL<input type="url" value={form.website_url} onChange={e=>setForm(v=>({...v,website_url:e.target.value}))} style={fieldStyle} placeholder="https://example.co.za"/></label>
      <label style={labelStyle}>Email<input type="email" value={form.email} onChange={e=>setForm(v=>({...v,email:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Phone<input value={form.phone} onChange={e=>setForm(v=>({...v,phone:e.target.value}))} style={fieldStyle}/></label><label style={labelStyle}>WhatsApp<input value={form.whatsapp} onChange={e=>setForm(v=>({...v,whatsapp:e.target.value}))} style={fieldStyle}/></label><label style={labelStyle}>Contact person<input value={form.contact_person} onChange={e=>setForm(v=>({...v,contact_person:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Industry<input value={form.industry} onChange={e=>setForm(v=>({...v,industry:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Location<input value={form.location} onChange={e=>setForm(v=>({...v,location:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Pipeline stage<select value={form.stage} onChange={e=>setForm(v=>({...v,stage:e.target.value}))} style={fieldStyle}>{stages.map(stage=><option key={stage} value={stage}>{stage.replaceAll("_"," ")}</option>)}</select></label>
      <label style={labelStyle}>Lead source<input value={form.lead_source} onChange={e=>setForm(v=>({...v,lead_source:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Estimated value (ZAR)<input type="number" min="0" step="0.01" value={form.estimated_value} onChange={e=>setForm(v=>({...v,estimated_value:e.target.value}))} style={fieldStyle}/></label>
      <label style={labelStyle}>Next follow-up<input type="datetime-local" value={form.next_follow_up_at} onChange={e=>setForm(v=>({...v,next_follow_up_at:e.target.value}))} style={fieldStyle}/></label>
      <label style={{...labelStyle,gridColumn:"1 / -1"}}>Notes<textarea rows={3} value={form.notes} onChange={e=>setForm(v=>({...v,notes:e.target.value}))} style={fieldStyle}/></label>
      <div style={{gridColumn:"1 / -1",display:"flex",gap:8,flexWrap:"wrap"}}><button disabled={saving||!token} style={{background:"#071B31",color:"#fff",border:0,padding:"12px 18px",borderRadius:7,fontWeight:800}}>{saving?"Saving…":editing?"Update prospect":"Add prospect"}</button>{editing&&<button type="button" onClick={()=>{setForm(empty);setEditing("");}} style={{background:"#fff",border:"1px solid #C9D7E3",padding:"12px 18px",borderRadius:7}}>Cancel</button>}</div>
    </form>
    <h2 style={{marginTop:30}}>Prospects ({items.length})</h2>
    {loading?<p>Loading prospects…</p>:items.length===0?<p style={{color:"#60758A"}}>No prospects added yet.</p>:items.map(item=><article key={item.id} style={{...card,marginTop:10,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div style={{minWidth:220,flex:1}}><strong>{item.name}</strong><p style={{color:"#60758A",fontSize:12,margin:"6px 0"}}>{item.stage.replaceAll("_"," ")} · {[item.industry,item.location].filter(Boolean).join(" · ")}</p><p style={{fontSize:13,margin:"4px 0"}}>{item.website_url||item.email||item.phone||"No contact details yet"}</p>{item.next_follow_up_at&&<small>Follow-up: {new Date(item.next_follow_up_at).toLocaleString()}</small>}</div><div style={{display:"flex",gap:8,alignItems:"start"}}><Link href={"/elevate/prospects/"+item.id+"/"} style={{border:"1px solid #C9D7E3",background:"#fff",color:"#087FAE",padding:"8px 12px",borderRadius:6,textDecoration:"none"}}>Open CRM</Link><button onClick={()=>edit(item)} style={{border:"1px solid #C9D7E3",background:"#fff",color:"#087FAE",padding:"8px 12px",borderRadius:6}}>Edit</button><button onClick={()=>void (async()=>{try{const response=await fetch("/api/elevate/prospects/"+item.id+"/share",{method:"POST",headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not create report.");const url=window.location.origin+data.url;await navigator.clipboard.writeText(url);setNotice("Shareable report link copied. It expires in 30 days.");}catch(e){setError(e instanceof Error?e.message:"Could not create report.");}})()} style={{border:"1px solid #C9D7E3",background:"#fff",color:"#087FAE",padding:"8px 12px",borderRadius:6}}>Share report</button><button onClick={()=>void manageShares(item)} style={{border:"1px solid #C9D7E3",background:"#fff",color:"#087FAE",padding:"8px 12px",borderRadius:6}}>Manage links</button><button onClick={()=>void remove(item.id)} style={{border:"1px solid #E8C8C5",background:"#fff",color:"#9B2822",padding:"8px 12px",borderRadius:6}}>Delete</button></div>{shareReports[item.id]&&<div style={{width:"100%",borderTop:"1px solid #DCE6EF",paddingTop:10}}><strong>Share links</strong>{shareReports[item.id].length===0?<p>No active or historical links.</p>:shareReports[item.id].map(link=><div key={link.id} style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",padding:"7px 0",fontSize:12}}><span>Created {new Date(link.created_at).toLocaleString()} · Expires {new Date(link.expires_at).toLocaleString()}</span><button onClick={()=>void revokeShare(item,link.id)} style={{border:"1px solid #E8C8C5",background:"#fff",color:"#9B2822",padding:"6px 9px",borderRadius:6}}>Revoke</button></div>)}</div>}</article>)}
  </div></main>;
}
