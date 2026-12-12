"use client";

import { useEffect, useState } from "react";

export const answerSections = [
  { title: "Products & Specs", keys: ["hail_mary_specs","drifter_specs","priority_products","apparel_status","apparel_details"] },
  { title: "Policies & Operations", keys: ["shipping_policy","returns_policy","warranty_policy","customer_support","public_phone","public_phone_details"] },
  { title: "Brand & Assets", keys: ["logo_upload","brand_story","reviews","customer_photos","customer_photos_details","admired_brands"] },
  { title: "Platform & Access", keys: ["platform","onepassword_walkthrough"] },
  { title: "Wholesale & Investors", keys: ["wholesale","investors","interested_dealers"] },
  { title: "Content", keys: ["field_video_plan","upcoming_content"] },
] as const;

export const answerLabels: Record<string,string> = {
  hail_mary_specs: "1. Hail Mary: Carbon Copy — what are the full specs?",
  drifter_specs: "2. The Drifter — what are the full specs?",
  priority_products: "3. Which products should receive the most attention on the website?",
  apparel_status: "4. Apparel / swag — keep, update, or drop?",
  apparel_details: "4. Apparel / swag details",
  shipping_policy: "5. What is your actual shipping policy?",
  returns_policy: "6. What is your actual return / exchange policy?",
  warranty_policy: "7. What is your warranty policy for each product?",
  customer_support: "8. Who handles shipping and customer questions, and how quickly do you reply?",
  public_phone: "9. Is 971-666-0124 the right public phone number?",
  public_phone_details: "9. What number should customers see?",
  logo_upload: "10. Can you upload a high-resolution or vector version of your logo?",
  brand_story: "11. What is the full story of the brothers and the business?",
  reviews: "12. Which customer reviews or testimonials can we use, and where can we find them?",
  customer_photos: "13. Can we use customer photos from Instagram?",
  customer_photos_details: "13. Customer photo details",
  admired_brands: "14. What websites or brands do you admire?",
  platform: "15. Do you want to stay on Shopify, and who owns the domain, hosting, and Shopify account?",
  onepassword_walkthrough: "16. When is a good time for a 15-minute call to walk through setting up 1Password?",
  wholesale: "17. What are your wholesale requirements, pricing, minimums, and dealer application process?",
  investors: "18. What should investors see on the website?",
  interested_dealers: "19. Are there any dealers or retailers already interested?",
  field_video_plan: "20. Who will film demo videos in the field, and how often can you send photos / video clips?",
  upcoming_content: "21. Any upcoming hunts, launches, or events to plan content around?",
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
