"use client";
import ElevateWorkspaceNav from "@/components/ElevateWorkspaceNav";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

const config: Record<string, {title:string; fields:string[]; readOnly?:boolean; description:string}> = {
 products:{title:"Products",description:"Maintain verified product facts for accurate marketing content.",fields:["product_name","product_description","category","selling_price","verified_specifications","approved_benefits"]},
 campaigns:{title:"Campaigns",description:"Plan campaigns without triggering spend or external messages.",fields:["campaign_name","objective","target_audience","channel","budget_zar","starts_at","ends_at","status","product_id","performance_metrics"]},
 contacts:{title:"Contacts",description:"Manage contacts and consent. Unknown consent is never permission to market.",fields:["full_name","email","phone","consent_status","consent_basis","tags","contact_source","notes"]},
 calendar:{title:"Content Calendar",description:"Plan and approve content internally. Nothing is published automatically.",fields:["title","platform","scheduled_for","status","notes","content_draft_id","campaign_id","product_id"]},
 automations:{title:"Automations",description:"Set up internal reminders and workflow rules. Rules remain paused until a supported execution workflow is enabled.",fields:["rule_name","trigger_type","action_type","status"]},
 intelligence:{title:"Market Intelligence",description:"Research your market using your business profile and supplied evidence. Keep findings and sources organised in one report.",fields:["query","report_type","source_notes"]},
 analytics:{title:"Analytics",description:"Ekhaya first-party recorded activity only; not external platform reach or engagement.",fields:[],readOnly:true},
};
const label=(key:string)=>key.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
export default function ElevateModulePage(){
 const {module}=useParams<{module:string}>();
 const meta=config[module];
 const [token,setToken]=useState("");
 const [items,setItems]=useState<Record<string,unknown>[]>([]);
 const [runs,setRuns]=useState<Record<string,unknown>[]>([]);
 const [summary,setSummary]=useState<Record<string,unknown>|null>(null);
 const [form,setForm]=useState<Record<string,string>>({});
 const [editingId,setEditingId]=useState("");
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[generatingPlan,setGeneratingPlan]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState("");
 const load=useCallback(async (t:string)=>{
  const res=await fetch("/api/elevate/"+module,{headers:{Authorization:"Bearer "+t},cache:"no-store"});
  const data=await res.json(); if(!res.ok) throw new Error(data.error||"Unable to load module.");
  if(meta?.readOnly) setSummary(data.analytics||data.usage||{});
  else {setItems(Array.isArray(data.items)?data.items:[]);if(module==="automations")setRuns(Array.isArray(data.runs)?data.runs:[]);}
 },[module,meta]);
 useEffect(()=>{if(!meta){setLoading(false);return;}try{const s=JSON.parse(localStorage.getItem("elevate_session")||"null");if(!s?.access_token){setError("Sign in with your Ekhaya seller account.");setLoading(false);return;}setToken(s.access_token);void load(s.access_token).catch(e=>setError(e.message||"Unable to load module.")).finally(()=>setLoading(false));}catch{setError("Please sign in again.");setLoading(false);}},[load,meta]);
 async function save(e:FormEvent){e.preventDefault();setSaving(true);setError("");setNotice("");try{
  const payload:Record<string,unknown>={...form};
  if(module==="automations"){payload.trigger_config={type:form.trigger_type||"manual"};payload.action_config={type:form.action_type||"create_reminder"};delete payload.trigger_type;delete payload.action_type;delete payload.status;}
  if(editingId) payload.id=editingId;
  for(const k of ["verified_specifications","findings","sources","performance_metrics"]){if(form[k]){try{payload[k]=JSON.parse(form[k]);}catch{throw new Error("Invalid JSON in "+label(k));}}}
  for(const k of ["approved_benefits","tags"]){if(form[k])payload[k]=form[k].split(",").map(v=>v.trim()).filter(Boolean);}
  for(const k of ["selling_price","budget_zar"]){if(form[k])payload[k]=Number(form[k]);}
  for(const k of ["starts_at","ends_at","scheduled_for"]){if(form[k])payload[k]=new Date(form[k]).toISOString();}
  const res=await fetch("/api/elevate/"+module,{method:editingId?"PATCH":"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(payload)});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to save record.");
  setForm({});setEditingId("");await load(token);setNotice(editingId?"Record updated.":"Record saved.");
 }catch(e){setError(e instanceof Error?e.message:"Unable to save record.");}finally{setSaving(false);}}
 function edit(item:Record<string,unknown>){
  const next:Record<string,string>={};
  for(const key of meta?.fields||[]){const value=item[key];next[key]=Array.isArray(value)?value.join(", "):value&&typeof value==="object"?JSON.stringify(value,null,2):["starts_at","ends_at","scheduled_for"].includes(key)&&value?new Date(String(value)).toISOString().slice(0,16):String(value??"");}
  if(module==="automations"){
   const trigger=item.trigger_config&&typeof item.trigger_config==="object"?item.trigger_config as Record<string,unknown>:{};
   const action=item.action_config&&typeof item.action_config==="object"?item.action_config as Record<string,unknown>:{};
   next.trigger_type=String(trigger.type||"manual");
   next.action_type=String(action.type||"create_reminder");
   next.status="paused";
  }
  if(module==="intelligence"){
   const findings=item.findings&&typeof item.findings==="object"?item.findings as Record<string,unknown>:{};
   next.source_notes=String(findings.notes||findings.source_notes||"");
  }
  setForm(next);setEditingId(String(item.id||""));window.scrollTo({top:0,behavior:"smooth"});
 }
 async function analyzeMarket(){
  setSaving(true);setError("");setNotice("");
  try{const res=await fetch("/api/elevate/intelligence/analyze",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({query:form.query||"",source_notes:form.source_notes||form.findings||""})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to analyse this market topic.");await load(token);setNotice("Market research report saved. Review the supplied evidence before relying on findings.");}
  catch(e){setError(e instanceof Error?e.message:"Unable to analyse market topic.");}finally{setSaving(false);}
 }
 async function weeklyPlan(){
  setGeneratingPlan(true);setError("");setNotice("");
  try{const res=await fetch("/api/elevate/calendar/weekly-plan",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to generate weekly plan.");await load(token);setNotice("Seven-day plan created as drafts. Review each entry before use.");}
  catch(e){setError(e instanceof Error?e.message:"Unable to generate weekly plan.");}finally{setGeneratingPlan(false);}
 }
 async function remove(id:string){if(!window.confirm("Delete this record?"))return;try{const res=await fetch("/api/elevate/"+module+"?id="+encodeURIComponent(id),{method:"DELETE",headers:{Authorization:"Bearer "+token}});const d=await res.json();if(!res.ok)throw new Error(d.error||"Delete failed.");await load(token);setNotice("Record deleted.");}catch(e){setError(e instanceof Error?e.message:"Delete failed.");}}
 if(!meta)return <main style={{padding:30}}>Module not found. <Link href="/elevate/">Return to Elevate</Link>
      <ElevateWorkspaceNav /></main>;
 const field=(key:string)=>{const type=key.includes("description")||["objective","target_audience","notes","consent_basis","query","source_notes"].includes(key)?"textarea":key.includes("price")||key.includes("budget")?"number":key.endsWith("_at")||key==="scheduled_for"?"datetime-local":key==="email"?"email":"text";const options:Record<string,string[]>={status:module==="automations"?["paused","cancelled"]:["draft","planned","active","paused","completed","pending_approval","approved","cancelled"],consent_status:["unknown","consented","withdrawn"],trigger_type:["manual","date_reminder","new_contact","campaign_due","content_due"],action_type:["create_reminder","create_content_draft","flag_for_review"],report_type:["market_research","competitor_review","customer_insights","keyword_ideas"]};return <label key={key} style={{display:"grid",gap:6,fontSize:12,fontWeight:700}}>{label(key)}{options[key]?<select value={form[key]||(key==="status"&&module==="automations"?"paused":key==="consent_status"?"unknown":options[key][0])} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))} style={inputStyle}>{options[key].map(option=><option key={option} value={option}>{label(option)}</option>)}</select>:type==="textarea"?<textarea rows={4} value={form[key]||""} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))} style={inputStyle} placeholder={key==="source_notes"?"Add research notes, links or observations":"Enter details"}/>:<input type={type} value={form[key]||""} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))} style={inputStyle}/>}</label>};
 return <main style={{minHeight:"100vh",background:"#F3F7FB",color:"#071B31",padding:"28px 18px 70px"}}><div style={{maxWidth:1050,margin:"0 auto"}}>
 <Link href="/elevate/" style={{color:"#087FAE",fontWeight:800,textDecoration:"none"}}>← Ekhaya Elevate</Link>
 <h1 style={{fontSize:38,margin:"24px 0 8px"}}>{meta.title}</h1><p style={{color:"#60758A",lineHeight:1.7}}>{meta.description}</p>
 <nav style={{display:"flex",flexWrap:"wrap",gap:8,margin:"20px 0"}}>{Object.entries(config).map(([k,v])=><Link key={k} href={"/elevate/"+k+"/"} style={{background:k===module?"#071B31":"#fff",color:k===module?"#fff":"#087FAE",padding:"7px 10px",borderRadius:20,textDecoration:"none",fontSize:12}}>{v.title}</Link>)}</nav>
 {error&&<p role="alert" style={{background:"#FFF1F0",padding:12,color:"#9B2822"}}>{error}</p>}{notice&&<p role="status" style={{background:"#EAF7F0",padding:12,color:"#17643C"}}>{notice}</p>}
 {loading?<p>Loading…</p>:!token?<Link href="/elevate/account/">Sign in</Link>:meta.readOnly?<section style={{display:"grid",gap:14}}><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>{Object.entries(summary||{}).filter(([k,v])=>k!=="daily_activity"&&k!=="measurement_note"&&typeof v!=="object").map(([k,v])=><article key={k} style={cardStyle}><small>{label(k)}</small><h2 style={{fontSize:28,margin:"8px 0"}}>{String(v??"0")}</h2></article>)}</div><article style={cardStyle}><h2 style={{marginTop:0}}>Activity over the last 7 days</h2>{Array.isArray(summary?.daily_activity)&&summary.daily_activity.length?summary.daily_activity.map((entry:unknown,index:number)=>{const row=entry as Record<string,unknown>;return <p key={index} style={{borderBottom:"1px solid #E5EDF3",paddingBottom:8}}><strong>{String(row.day||"")}</strong> · {label(String(row.event_type||"activity"))}: {String(row.count||0)}</p>}):<p style={{color:"#60758A"}}>No recorded activity yet. Activity will appear here as you create and approve content.</p>}<p style={{fontSize:11,color:"#60758A"}}>{String(summary?.measurement_note||"")}</p></article></section>:<>
 {module==="calendar"&&<button type="button" disabled={generatingPlan} onClick={()=>void weeklyPlan()} style={{marginBottom:12,background:"#087FAE",color:"#fff",border:0,padding:13,borderRadius:7,fontWeight:800}}>{generatingPlan?"Creating seven-day plan…":"Create 7-day content plan"}</button>}<form onSubmit={save} style={{...cardStyle,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>{meta.fields.map(field)}<button disabled={saving} style={{background:"#071B31",color:"#fff",border:0,padding:13,borderRadius:7,fontWeight:800}}>{saving?"Saving…":editingId?"Update record":"Save "+meta.title.slice(0,-1)}</button>{module==="intelligence"&&<button type="button" disabled={saving} onClick={()=>void analyzeMarket()} style={{background:"#087FAE",color:"#fff",border:0,padding:13,borderRadius:7,fontWeight:800}}>Create market research report</button>}{editingId&&<button type="button" onClick={()=>{setForm({});setEditingId("");}} style={{background:"#fff",border:"1px solid #C9D7E3",padding:13,borderRadius:7}}>Cancel edit</button>}</form>
 <h2 style={{marginTop:28}}>Saved {meta.title}</h2>{items.length===0?<p style={{color:"#60758A"}}>No records yet.</p>:items.map(item=><article key={String(item.id)} style={{...cardStyle,marginTop:10,display:"flex",justifyContent:"space-between",gap:12}}><div><strong>{String(item.product_name||item.campaign_name||item.full_name||item.rule_name||item.title||item.query||item.id)}</strong><p style={{color:"#60758A",fontSize:12}}>{String(item.status||item.consent_status||item.evidence_type||item.category||"")}</p></div><div style={{display:"flex",gap:8}}><button onClick={()=>edit(item)} style={{border:"1px solid #C9D7E3",background:"#fff",color:"#087FAE",padding:"8px 12px",borderRadius:6}}>Edit</button><button onClick={()=>void remove(String(item.id))} style={{border:"1px solid #E8C8C5",background:"#fff",color:"#9B2822",padding:"8px 12px",borderRadius:6}}>Delete</button></div></article>)}
 {module==="automations"&&<section style={{marginTop:28}}><h2>Execution history</h2>{runs.length===0?<p style={{color:"#60758A"}}>No executions recorded. Rules are configuration-only; no automation worker or external action runner is enabled.</p>:runs.map(run=><article key={String(run.id)} style={{...cardStyle,marginTop:8}}><strong>{String(run.status||"run")}</strong><p>{String(run.trigger_summary||"")}</p><small>{String(run.created_at||"")}</small></article>)}</section>}
 </>}
 </div></main>;
}
const inputStyle:React.CSSProperties={width:"100%",padding:11,border:"1px solid #C9D7E3",borderRadius:7,background:"#fff",color:"#071B31",boxSizing:"border-box"};
const cardStyle:React.CSSProperties={background:"#fff",border:"1px solid #DCE6EF",borderRadius:10,padding:18};
