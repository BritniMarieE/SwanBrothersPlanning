"use client";

import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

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
      setMessage("Your admin access is working, but the submission list could not be loaded. Check that the admin setup SQL has been run.");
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
      setMessage("We couldn't create a private link. Confirm the admin setup SQL has been run.");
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
              <details className="review-answer" key={submission.id}>
                <summary><strong>{submission.status === "submitted" ? "Submitted" : "In progress"}</strong> · {submission.id.slice(0, 8)}</summary>
                {Object.entries(submission.answers || {}).map(([key, value]) => (
                  <p key={key}><strong>{key.replaceAll("_", " ")}:</strong> {value || "Not answered"}</p>
                ))}
              </details>
            ))}
          </div>
        </section>
      )}
      <p className="privacy-note">SWAN BROTHERS OUTDOORS · PRIVATE ADMIN</p>
    </main>
  );
}
