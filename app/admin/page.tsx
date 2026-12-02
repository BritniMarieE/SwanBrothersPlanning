"use client";

import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const answerSections = [
  { title: "Your Business", keys: ["main_goal_choice", "contact_name", "contact_email", "contact_company", "main_goal", "sales_channels", "sales_channel_other", "ideal_customer", "success"] },
  { title: "Products & Shopping", keys: ["selling_online", "online_store_features", "wholesale_interest", "wholesale_process", "new_products", "new_products_details", "top_products", "inventory", "inventory_details"] },
  { title: "Your Story & Content", keys: ["brand_story_interest", "brand_story", "brand_message", "photos", "brand_assets", "photo_help", "product_details", "reviews_available", "reviews"] },
  { title: "Customer Experience", keys: ["fulfillment", "shipping", "shipping_rates", "returns_policy", "returns", "contact", "support", "support_expectation"] },
  { title: "Design & Next Steps", keys: ["design_style", "design", "brand_color", "logo_choice", "social", "social_other", "platform_known", "platform", "access", "timeline", "budget_range", "budget_timeline"] }
];

const answerLabels: Record<string, string> = {
  main_goal_choice: "Primary website goal", contact_name: "Contact name", contact_email: "Contact email", contact_company: "Role / company", main_goal: "Additional goals", sales_channels: "Current sales channels",
  sales_channel_other: "Other sales channels", ideal_customer: "Ideal customer", success: "Three-month success",
  selling_online: "Online store", online_store_features: "Shopping features", wholesale_interest: "Wholesale / dealer sales",
  wholesale_process: "Wholesale process", new_products: "Upcoming products", new_products_details: "Upcoming product details",
  top_products: "Priority products", inventory: "Inventory management", inventory_details: "Inventory details",
  brand_story_interest: "Company story section", brand_story: "Company story", brand_message: "Brand message",
  photos: "Available photos and videos", brand_assets: "Uploaded brand assets", photo_help: "Photography / video help", product_details: "Product details",
  reviews_available: "Customer testimonials", reviews: "Testimonial sources", fulfillment: "Order fulfillment",
  shipping: "Shipping process", shipping_rates: "Shipping rates and destinations", returns_policy: "Return policy status",
  returns: "Return / exchange policy", contact: "Customer contact information", support: "Customer support owner",
  support_expectation: "Support expectations", design_style: "Visual direction", design: "Design preferences", brand_color: "Preferred brand color",
  logo_choice: "Logo and branding", social: "Social and marketing integrations", social_other: "Other integrations",
  platform_known: "Current website platform", platform: "Platform details", access: "Post-launch support",
  timeline: "Target launch timing", budget_range: "Project budget range", budget_timeline: "Budget, deadline, and other notes"
};

type Submission = {
  id: string;
  answers: Record<string, string>;
  current_section: number;
  status: "draft" | "submitted";
  created_at?: string;
  updated_at?: string;
};

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [newLink, setNewLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadLinks, setUploadLinks] = useState<Record<string, string>>({});

  async function loadDashboard() {
    const { data: permission, error: permissionError } = await supabase.rpc("is_planner_admin");
    if (permissionError || permission !== true) {
      await supabase.auth.signOut();
      setIsAdmin(false);
      setMessage("This account does not have administrator access.");
      setChecking(false);
      return;
    }

    setIsAdmin(true);
    const { data, error } = await supabase.rpc("admin_list_planner_submissions");
    if (error) {
      setMessage("Your admin access is working, but the submission list could not be loaded. " + error.message);
    } else {
      setSubmissions((data || []) as Submission[]);
      setMessage("");
    }
    setChecking(false);
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setMessage("Add the Supabase environment settings in Vercel before using the admin dashboard.");
      setChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        loadDashboard();
      } else {
        setChecking(false);
      }
    });
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage("We couldn't sign you in. Check your email and password.");
      setBusy(false);
      return;
    }
    await loadDashboard();
    setBusy(false);
  }

  async function createLink() {
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.rpc("admin_create_planner_submission");
    if (error || !data?.access_token) {
      setMessage("Link creation failed: " + (error?.message || "Supabase did not return an access token."));
    } else {
      const link = `${window.location.origin}/?token=${encodeURIComponent(data.access_token)}`;
      setNewLink(link);
      await refreshSubmissions();
    }
    setBusy(false);
  }

  async function refreshSubmissions() {
    const { data, error } = await supabase.rpc("admin_list_planner_submissions");
    if (!error) setSubmissions((data || []) as Submission[]);
  }

  async function copyLink() {
    if (!newLink) return;
    await navigator.clipboard.writeText(newLink);
    setMessage("Private questionnaire link copied.");
  }

  async function loadUploadLinks(submission: Submission) {
    const paths = (submission.answers?.brand_assets || "").split("|||").filter(Boolean);
    for (const path of paths) {
      if (uploadLinks[path]) continue;
      const { data, error } = await supabase.storage.from("planner-uploads").createSignedUrl(path, 60 * 60);
      if (!error && data?.signedUrl) setUploadLinks((previous) => ({ ...previous, [path]: data.signedUrl }));
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setSubmissions([]);
    setNewLink("");
  }

  if (checking) {
    return <main className="planner"><section className="form-card"><p className="save-status">Opening the private dashboard…</p></section></main>;
  }

  return (
    <main className="planner">
      <header className="hero">
        <div className="brand-mark">SB</div>
        <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
        <h1>Project Planner Admin</h1>
        <p className="hero-description">Private access for managing website planning questionnaires.</p>
        <div className="hero-line" />
      </header>

      {!isAdmin ? (
        <section className="form-card">
          <div className="section-heading"><h2>Administrator Sign In</h2><p>Sign in with the admin account created in Supabase.</p></div>
          <form className="questions" onSubmit={handleLogin}>
            <div className="question">
              <label htmlFor="admin-email">Email address</label>
              <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <div className="question">
              <label htmlFor="admin-password">Password</label>
              <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            {message && <p className="save-status" role="alert">{message}</p>}
            <div className="form-actions"><button className="continue-button" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button></div>
          </form>
        </section>
      ) : (
        <section className="form-card">
          <div className="section-heading">
            <h2>Questionnaires</h2>
            <p>Create a private link for the Swan Brothers team, then review their answers here.</p>
          </div>
          <div className="form-actions">
            <button className="continue-button" type="button" onClick={createLink} disabled={busy}>{busy ? "Please wait…" : "Create Private Questionnaire Link"}</button>
            <button className="back-button" type="button" onClick={handleSignOut}>Sign Out</button>
          </div>

          {newLink && (
            <div className="review-section">
              <h3>New private link</h3>
              <p className="review-note">Send this link only to the person completing the questionnaire. It grants access to that questionnaire.</p>
              <input aria-label="New private questionnaire link" readOnly value={newLink} />
              <div className="form-actions"><button className="continue-button" type="button" onClick={copyLink}>Copy Link</button></div>
            </div>
          )}

          {message && <p className="save-status" role="status">{message}</p>}

          <div className="review-section">
            <div className="review-title"><h3>All submissions</h3><button className="edit-button" type="button" onClick={refreshSubmissions}>Refresh</button></div>
            {submissions.length === 0 ? (
              <p className="review-note">No questionnaires have been created yet.</p>
            ) : submissions.map((submission) => (
              <details className="review-answer" key={submission.id} onToggle={(event) => { if (event.currentTarget.open) void loadUploadLinks(submission); }}>
                <summary><strong>{submission.status === "submitted" ? "Submitted" : "In progress"}</strong> · {submission.id.slice(0, 8)}</summary>
                {answerSections.map((group) => {
                  const entries = group.keys.filter((key) => submission.answers?.[key]);
                  if (entries.length === 0) return null;
                  return (
                    <div className="review-section" key={group.title}>
                      <h3>{group.title}</h3>
                      {entries.map((key) => (
                        <div key={key} className="admin-answer"><p><strong>{answerLabels[key] || key}:</strong> {key === "brand_assets" ? "Files attached" : (submission.answers[key] || "").split("|||").filter(Boolean).join(", ")}</p>
                          {key === "brand_assets" && (submission.answers[key] || "").split("|||").filter(Boolean).map((path) => <p key={path}><a href={uploadLinks[path] || "#"} target="_blank" rel="noreferrer" onClick={(event) => { if (!uploadLinks[path]) event.preventDefault(); }}>{path.replace(/^[^-]+-/, "")}{uploadLinks[path] ? " · Open file" : " · Preparing secure link…"}</a></p>)}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </details>
            ))}
          </div>
        </section>
      )}
      <p className="privacy-note">SWAN BROTHERS OUTDOORS · PRIVATE ADMIN</p>
    </main>
  );
}
