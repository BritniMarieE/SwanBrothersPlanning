import { NextRequest, NextResponse } from "next/server";
import { createSubmission, getSubmission, saveSubmission, pool, hashToken } from "@/lib/db";
import { emailText } from "@/lib/submission-content";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    const supplied = request.nextUrl.searchParams.get("token");
    if (supplied) {
      const submission = await getSubmission(supplied);
      if (!submission) return NextResponse.json({ error: "This questionnaire link is no longer valid." }, { status: 404 });
      return NextResponse.json({ token: supplied, submission });
    }
    const created = await createSubmission();
    return NextResponse.json({ token: created.token, submission: created.submission });
  } catch (error) {
    console.error("Questionnaire start failed", error);
    return NextResponse.json({ error: "We couldn't start the questionnaire. Please refresh the page or contact Swan Brothers." }, { status: 500 });
  }
}
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.token || !body.answers || typeof body.answers !== "object") return NextResponse.json({ error: "Missing questionnaire data." }, { status: 400 });
    const saved = await saveSubmission(body.token, body.answers, body.current_section);
    if (!saved) return NextResponse.json({ error: "Questionnaire not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Questionnaire save failed", error);
    return NextResponse.json({ error: "Could not save your answers." }, { status: 500 });
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.token || !body.answers || typeof body.answers !== "object") return NextResponse.json({ error: "Missing questionnaire data." }, { status: 400 });
    const saved = await saveSubmission(body.token, body.answers, body.current_section, true);
    if (!saved) return NextResponse.json({ error: "Questionnaire not found." }, { status: 404 });

    // Email is best-effort: submission success must never depend on Resend.
    // email_sent_at is created lazily for existing Neon installations.
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY is not configured; submission notification was not sent.");
      return NextResponse.json({ ok: true, email: "not_configured" });
    }
    try {
      await pool.query("alter table planner_submissions add column if not exists email_sent_at timestamptz");
      await pool.query("alter table planner_submissions add column if not exists email_notification_started_at timestamptz");
      const lookup = await pool.query("select id, answers, status, created_at, updated_at, email_sent_at from planner_submissions where access_token_hash = $1 limit 1", [hashToken(body.token)]);
      const submission = lookup.rows[0];
      if (submission && submission.status === "submitted" && !submission.email_sent_at) {
        const claim = await pool.query("update planner_submissions set email_notification_started_at = now() where id = $1 and email_sent_at is null and email_notification_started_at is null returning id", [submission.id]);
        if (!claim.rowCount) return NextResponse.json({ ok: true, email: "already_sent_or_in_progress" });
        const origin = request.nextUrl.origin;
        const textBody = emailText(submission, origin);
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL || "Swan Brothers Planner <no-reply@swanbrothersplanning.vercel.app>",
            to: ["britnieluere@gmail.com"],
            subject: "New Swan Brothers follow-up questions submitted",
            text: textBody
          })
        });
        if (!response.ok) throw new Error("Resend returned " + response.status + ": " + await response.text());
        await pool.query("update planner_submissions set email_sent_at = now() where id = $1 and email_sent_at is null", [submission.id]);
      }
    } catch (emailError) {
      console.error("Swan Brothers submission notification failed; questionnaire was still submitted.", emailError);
      try {
        const latest = await pool.query("select id from planner_submissions where access_token_hash = $1 limit 1", [hashToken(body.token)]);
        if (latest.rows[0]) await pool.query("update planner_submissions set email_notification_started_at = null where id = $1 and email_sent_at is null", [latest.rows[0].id]);
      } catch (resetError) { console.error("Could not reset email notification retry state.", resetError); }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Questionnaire submit failed", error);
    return NextResponse.json({ error: "Could not submit your answers." }, { status: 500 });
  }
}
