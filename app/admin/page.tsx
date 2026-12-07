"use client";

import { useEffect, useState } from "react";

const answerSections = [{"title":"Your Business","keys":["main_goal_choice","wholesale_growth_priorities","wholesale_growth_details","awareness_priorities","awareness_details","story_goal_details","goal_guidance","main_goal","success"]},{"title":"Products & Shopping","keys":["new_products","new_products_details","top_products","inventory","inventory_details"]},{"title":"Your Story & Content","keys":["brand_story_interest","brand_story","brand_message","photos","brand_assets","product_details","reviews_available","reviews"]},{"title":"Customer Experience","keys":["ideal_customer","fulfillment","shipping","shipping_rates","returns_policy","returns","contact","support","support_expectation"]},{"title":"Design & Next Steps","keys":["design_style","design","social","social_other","platform_known","platform"]}];
const answerLabels: Record<string,string> = {"main_goal_choice":"Primary website goal","wholesale_growth_priorities":"Wholesale growth priorities","wholesale_growth_details":"Wholesale growth details","awareness_priorities":"Brand awareness priorities","awareness_details":"Target audiences","story_goal_details":"Story priorities","goal_guidance":"Website planning priorities","main_goal":"Additional goals","ideal_customer":"Customers and what they care about","success":"Three-month success","new_products":"Upcoming products","new_products_details":"Upcoming product details","top_products":"Priority products","inventory":"Inventory management","inventory_details":"Inventory details","brand_story_interest":"Company story section","brand_story":"Company story","brand_message":"Brand message","photos":"Available photos and videos","brand_assets":"Uploaded brand assets","product_details":"Product details","reviews_available":"Customer testimonials","reviews":"Testimonial sources","fulfillment":"Order fulfillment","shipping":"Shipping process","shipping_rates":"Shipping rates and destinations","returns_policy":"Return policy status","returns":"Return / exchange policy","contact":"Customer contact information","support":"Customer support owner","support_expectation":"Support expectations","design_style":"Visual direction","design":"Design preferences","social":"Social and marketing integrations","social_other":"Other integrations","platform_known":"Current website platform","platform":"Platform details"};

type Submission = {
  id: string;
  answers: Record<string,string>;
  current_section: number;
  status: "draft" | "submitted";
  created_at?: string;
  updated_at?: string;
};

export default function AdminPage() {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [checking,setChecking] = useState(true);
  const [isAdmin,setIsAdmin] = useState(false);
  const [message,setMessage] = useState("");
  const [submissions,setSubmissions] = useState<Submission[]>([]);
  const [newLink,setNewLink] = useState("");
  const [busy,setBusy] = useState(false);
  const [showEmpty,setShowEmpty] = useState(false);

  async function refreshSubmissions() {
    const response = await fetch("/api/admin/submissions");
    if (!response.ok) { setMessage("Your admin session expired. Please sign in again."); setIsAdmin(false); return; }
    const data = await response.json();
    setSubmissions(data.submissions || []);
  }

  useEffect(() => {
    fetch("/api/admin/session").then(r=>r.json()).then(async data=>{
      if(data.isAdmin){setIsAdmin(true);await refreshSubmissions();}
    }).catch(()=>{}).finally(()=>setChecking(false));
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");
    const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
    const data=await response.json();
    if(!response.ok){setMessage(data.error || "We couldn't sign you in.");setBusy(false);return;}
    setIsAdmin(true);setPassword("");await refreshSubmissions();setBusy(false);
  }

  async function createLink() {
    setBusy(true);setMessage("");
    const response=await fetch("/api/admin/submissions",{method:"POST"});
    const data=await response.json();
    if(!response.ok || !data.access_token){setMessage(data.error || "Link creation failed.");}
    else {setNewLink(window.location.origin+"/?token="+encodeURIComponent(data.access_token));await refreshSubmissions();}
    setBusy(false);
  }
  async function copyLink(){if(!newLink)return;await navigator.clipboard.writeText(newLink);setMessage("Private questionnaire link copied.");}
  async function handleSignOut(){await fetch("/api/admin/session",{method:"DELETE"});setIsAdmin(false);setSubmissions([]);setNewLink("");}
  const answerCount=(submission: Submission)=>answerSections.reduce((total,group)=>total+group.keys.filter(key=>String(submission.answers?.[key]||"").trim()).length,0);
  const isEmptyDraft=(submission: Submission)=>submission.status!=="submitted"&&answerCount(submission)===0;
  const sortedSubmissions=[...submissions].sort((a,b)=>(a.status===b.status?0:a.status==="submitted"?-1:1)||(new Date(b.updated_at||b.created_at||0).getTime()-new Date(a.updated_at||a.created_at||0).getTime()));
  const emptyCount=sortedSubmissions.filter(isEmptyDraft).length;
  const shownSubmissions=showEmpty?sortedSubmissions:sortedSubmissions.filter(submission=>!isEmptyDraft(submission));
  if(checking)return <main className="planner"><section className="form-card"><p className="save-status">Opening the private dashboard…</p></section></main>;

  return <main className="planner">
    <header className="hero"><div className="brand-mark">SB</div><p className="eyebrow">SWAN BROTHERS OUTDOORS</p><h1>Project Planner Admin</h1><p className="hero-description">Private access for managing website planning questionnaires.</p><div className="hero-line"/></header>
    {!isAdmin ? <section className="form-card">
      <div className="section-heading"><h2>Administrator Sign In</h2><p>Sign in with your Swan Brothers planner admin credentials.</p></div>
      <form className="questions" onSubmit={handleLogin}>
        <div className="question"><label htmlFor="admin-email">Email address</label><input id="admin-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
        <div className="question"><label htmlFor="admin-password">Password</label><input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></div>
        {message&&<p className="save-status" role="alert">{message}</p>}
        <div className="form-actions"><button className="continue-button" type="submit" disabled={busy}>{busy?"Signing in…":"Sign In"}</button></div>
      </form>
    </section>:<section className="form-card">
      <div className="section-heading"><h2>Questionnaires</h2><p>Create a private link for the Swan Brothers team, then review their answers here.</p></div>
      <div className="form-actions"><button className="continue-button" type="button" onClick={createLink} disabled={busy}>{busy?"Please wait…":"Create Private Questionnaire Link"}</button><button className="back-button" type="button" onClick={handleSignOut}>Sign Out</button></div>
      {newLink&&<div className="review-section"><h3>New private link</h3><p className="review-note">Send this link only to the person completing the questionnaire. It grants access to that questionnaire.</p><input aria-label="New private questionnaire link" readOnly value={newLink}/><div className="form-actions"><button className="continue-button" type="button" onClick={copyLink}>Copy Link</button></div></div>}
      {message&&<p className="save-status" role="status">{message}</p>}
      <div className="review-section"><div className="review-title"><h3>All submissions</h3><button className="edit-button" type="button" onClick={refreshSubmissions}>Refresh</button></div>
        <div className="form-actions" style={{margin:"14px 0"}}><a className="continue-button" href="/api/admin/submissions/csv" style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download all as CSV</a></div>
        <p className="review-note">Click a row to open it and read the answers. Submitted questionnaires are listed first and open automatically.</p>
        {shownSubmissions.length===0?<p className="review-note">No answers have been saved yet.</p>:shownSubmissions.map(submission=><details className="review-answer" key={submission.id} open={submission.status==="submitted"}>
          <summary style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",flexWrap:"wrap"}}>
            <span><strong>{submission.status==="submitted"?"Submitted":"In progress"}</strong> · {answerCount(submission)} answers · {submission.id.slice(0,8)} · Updated {(submission.updated_at||submission.created_at)?new Date((submission.updated_at||submission.created_at) as string).toLocaleString():""}</span>
            <span className="form-actions" onClick={event=>event.stopPropagation()} style={{margin:0,display:"flex",flexWrap:"wrap",gap:"8px"}}>
              <a className="continue-button" href={"/api/admin/submissions/"+submission.id+"/print"} target="_blank" rel="noreferrer" onClick={event=>event.stopPropagation()} style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download whole submission (PDF)</a>
              <a className="back-button" href={"/api/admin/submissions/"+submission.id+"/csv"} onClick={event=>event.stopPropagation()} style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download whole submission (CSV)</a>
            </span>
          </summary>
          {answerCount(submission)===0&&<p className="review-note">No answers saved in this session yet.</p>}
          {answerSections.map(group=>{const entries=group.keys.filter(key=>String(submission.answers?.[key]||"").trim());if(!entries.length)return null;return <div className="review-section" key={group.title}><h3>{group.title}</h3>{entries.map(key=><div key={key} className="admin-answer"><p><strong>{answerLabels[key]||key}:</strong> {key==="brand_assets"?"Files attached":(submission.answers[key]||"").split("|||").filter(Boolean).join(", ")}</p>
            {key==="brand_assets"&&(submission.answers[key]||"").split("|||").filter(Boolean).map(path=><p key={path}><a href={"/api/admin/file?path="+encodeURIComponent(path)} target="_blank" rel="noreferrer">{path.split("/").pop()?.replace(/^[^-]+-/,"")||"Open file"} · Open file</a></p>)}
          </div>)}</div>})}
        </details>)}
        {emptyCount>0&&<div className="form-actions"><button className="back-button" type="button" onClick={()=>setShowEmpty(value=>!value)}>{showEmpty?"Hide empty sessions":`Show ${emptyCount} empty session${emptyCount===1?"":"s"} (opened but nothing answered)`}</button></div>}
      </div>
    </section>}
    <p className="privacy-note">SWAN BROTHERS OUTDOORS · PRIVATE ADMIN</p>
  </main>;
}
