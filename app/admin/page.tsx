"use client";

import { useEffect, useState } from "react";

const answerSections = [
  { title: "Your Business", keys: ["main_goal_choice","main_goal_details","wholesale_growth_priorities","wholesale_growth_details","awareness_priorities","awareness_details","story_goal_details","goal_guidance","success"] },
  { title: "Products & Shopping", keys: ["new_products","new_products_details","top_products","inventory","inventory_details"] },
  { title: "Your Story & Content", keys: ["brand_story_interest","brand_story","photos","brand_assets","product_details","reviews_available","reviews"] },
  { title: "Customer Experience", keys: ["ideal_customer","fulfillment","shipping","returns_policy","returns","contact","support","support_expectation"] },
  { title: "Design & Next Steps", keys: ["design_style","design","social","social_other","platform_known","platform"] },
];

const answerLabels: Record<string,string> = {
  main_goal_choice:"1. Website goal",
  main_goal_details:"1. Goal details",
  wholesale_growth_priorities:"2. Wholesale growth priorities",
  wholesale_growth_details:"2. Wholesale growth details",
  awareness_priorities:"3. Brand awareness priorities",
  awareness_details:"3. Target audiences and reach",
  story_goal_details:"4. Story priorities",
  goal_guidance:"5. Website planning priorities",
  success:"6. Three-month success",
  new_products:"7. Upcoming products",
  new_products_details:"7. Product launch details",
  top_products:"8. Priority products",
  inventory:"9. Inventory management",
  inventory_details:"9. Inventory details",
  brand_story_interest:"10. Company story section",
  brand_story:"11. Company story and brand message",
  photos:"12. Available photos and videos",
  brand_assets:"12. Uploaded brand assets",
  product_details:"13. Product specifications and demonstrations",
  reviews_available:"14. Customer reviews or testimonials",
  reviews:"14. Testimonial sources",
  ideal_customer:"15. Customers and what they care about",
  fulfillment:"15. Order fulfillment",
  shipping:"15. Shipping details",
  returns_policy:"16. Return or exchange policy status",
  returns:"16. Return or exchange policy details",
  contact:"16. Customer contact information",
  support:"16. Customer support owner",
  support_expectation:"16. Response-time expectations",
  design_style:"17. Visual direction",
  design:"17. Design preferences",
  social:"18. Social and marketing integrations",
  social_other:"18. Other integrations",
  platform_known:"18. Current website platform",
  platform:"18. Platform details"
};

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
  const [searchTerm,setSearchTerm] = useState("");
  const [deletingId,setDeletingId] = useState<string | null>(null);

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
  async function deleteSubmission(submission: Submission) {
    const confirmed = window.confirm(`Permanently delete submission ${submission.id.slice(0,8)}? This cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(submission.id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/submissions/" + submission.id, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "The submission could not be deleted.");
        return;
      }
      setSubmissions(current => current.filter(item => item.id !== submission.id));
      setMessage("Submission deleted.");
    } catch {
      setMessage("The submission could not be deleted. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }
  const answerCount=(submission: Submission)=>answerSections.reduce((total,group)=>total+group.keys.filter(key=>String(submission.answers?.[key]||"").trim()).length,0);
  const isEmptyDraft=(submission: Submission)=>submission.status!=="submitted"&&answerCount(submission)===0;
  const sortedSubmissions=[...submissions].sort((a,b)=>(a.status===b.status?0:a.status==="submitted"?-1:1)||(new Date(b.updated_at||b.created_at||0).getTime()-new Date(a.updated_at||a.created_at||0).getTime()));
  const emptyCount=sortedSubmissions.filter(isEmptyDraft).length;
  const shownSubmissions=(showEmpty?sortedSubmissions:sortedSubmissions.filter(submission=>!isEmptyDraft(submission))).filter(submission=>!searchTerm.trim() || [submission.id,submission.status,...Object.values(submission.answers||{})].join(" ").toLowerCase().includes(searchTerm.trim().toLowerCase()));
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
      <div className="review-section">
        <div className="review-title"><h3>All submissions</h3><button className="edit-button" type="button" onClick={refreshSubmissions}>Refresh</button></div>
        <div className="form-actions" style={{margin:"14px 0"}}><a className="continue-button" href="/api/admin/submissions/csv" style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download all as CSV</a></div>
        <div className="question" style={{margin:"14px 0"}}>
          <label htmlFor="submission-search">Find a submission</label>
          <input id="submission-search" type="search" value={searchTerm} onChange={event=>setSearchTerm(event.target.value)} placeholder="Search answers or submission ID"/>
        </div>
        <p className="review-note">Select a submission to view all of its answers. Newest activity appears first.</p>
        {shownSubmissions.length===0?<p className="review-note">No matching submissions found.</p>:shownSubmissions.map(submission=>{
          const entries=answerSections.flatMap(group=>group.keys.filter(key=>String(submission.answers?.[key]||"").trim()).map(key=>({key,question:answerLabels[key]||key})));
          return <details className="review-answer" key={submission.id}>
            <summary style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",flexWrap:"wrap",padding:"16px"}}>
              <span style={{display:"flex",flexDirection:"column",gap:"5px",minWidth:"220px"}}>
                <strong>{submission.status==="submitted"?"Submitted":"In Progress"} · {answerCount(submission)} {answerCount(submission)===1?"answer":"answers"}</strong>
                <span style={{fontSize:"0.9em",opacity:0.78}}>Updated {(submission.updated_at||submission.created_at)?new Date((submission.updated_at||submission.created_at) as string).toLocaleString():""} · ID {submission.id.slice(0,8)}</span>
              </span>
              <span style={{fontWeight:700,whiteSpace:"nowrap"}}>View answers ↓</span>
            </summary>
            <div style={{padding:"4px 16px 18px"}}>
              <div className="form-actions" style={{margin:"8px 0 18px",gap:"8px",flexWrap:"wrap"}}>
                <button className="back-button" type="button" onClick={()=>deleteSubmission(submission)} disabled={deletingId===submission.id} style={{borderColor:"#a94b43",color:"#e5a09a",marginLeft:"auto"}}>
                  {deletingId===submission.id?"Deleting…":"Delete submission"}
                </button>
                <a className="continue-button" href={"/api/admin/submissions/"+submission.id+"/print"} target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download PDF</a>
                <a className="back-button" href={"/api/admin/submissions/"+submission.id+"/csv"} style={{display:"inline-flex",alignItems:"center",textDecoration:"none"}}>Download CSV</a>
              </div>
              {entries.length===0?<p className="review-note">No answers saved in this session yet.</p>:<div style={{display:"grid",gap:"0"}}>
                {entries.map(({key,question})=><div key={key} className="admin-answer" style={{padding:"12px 0",borderTop:"1px solid rgba(255,255,255,0.12)"}}>
                  <p style={{margin:0,lineHeight:1.6}}><strong>{question}:</strong> {key==="brand_assets"?"Files attached":(submission.answers[key]||"").split("|||").filter(Boolean).join(", ")}</p>
                  {key==="brand_assets"&&(submission.answers[key]||"").split("|||").filter(Boolean).map(filePath=><p key={filePath} style={{margin:"8px 0 0"}}><a href={"/api/admin/file?path="+encodeURIComponent(filePath)} target="_blank" rel="noreferrer">{filePath.split("/").pop()?.replace(/^[^-]+-/,"")||"Open file"} · Open file</a></p>)}
                </div>)}
              </div>}
            </div>
          </details>;
        })}
        {emptyCount>0&&<div className="form-actions"><button className="back-button" type="button" onClick={()=>setShowEmpty(value=>!value)}>{showEmpty?"Hide empty sessions":`Show ${emptyCount} empty session${emptyCount===1?"":"s"} (opened but nothing answered)`}</button></div>}
      </div>
    </section>}
    <p className="privacy-note">SWAN BROTHERS OUTDOORS · PRIVATE ADMIN</p>
  </main>;
}
