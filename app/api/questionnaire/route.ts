import { NextRequest, NextResponse } from "next/server";
import { createSubmission, getSubmission, saveSubmission } from "@/lib/db";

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
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Questionnaire submit failed", error);
    return NextResponse.json({ error: "Could not submit your answers." }, { status: 500 });
  }
}
