import { NextRequest, NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { getSubmission } from "@/lib/db";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES, MAX_UPLOAD_MB, UPLOAD_HELP } from "@/lib/upload-limits";

export const runtime = "nodejs";
export const maxDuration = 60;
const allowed = new Set(ALLOWED_UPLOAD_TYPES);

async function countUploads(submissionId: string, answers: Record<string, string> | null) {
  const saved = String(answers?.brand_assets || "").split("|||").filter(Boolean).length;
  try {
    const stored = await list({ prefix: `planner/${submissionId}/`, limit: MAX_UPLOAD_FILES + 1 });
    return Math.max(saved, stored.blobs.length);
  } catch {
    return saved;
  }
}
export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const token = String(form.get("token") || "");
    const file = form.get("file");
    if (!token || !(file instanceof File)) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
    const submission = await getSubmission(token);
    if (!submission) return NextResponse.json({ error: "Questionnaire not found." }, { status: 404 });
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: `Files must be ${MAX_UPLOAD_MB} MB or smaller.` }, { status: 400 });
    if (!allowed.has(file.type)) return NextResponse.json({ error: `That file type is not supported. ${UPLOAD_HELP}` }, { status: 400 });
    if ((await countUploads(submission.id, submission.answers)) >= MAX_UPLOAD_FILES) return NextResponse.json({ error: `You can upload up to ${MAX_UPLOAD_FILES} files.` }, { status: 400 });
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const blob = await put(`planner/${submission.id}/${randomUUID()}-${safeName}`, file, { access: "private", addRandomSuffix: false });
    return NextResponse.json({ pathname: blob.pathname, name: file.name });
  } catch (error) {
    console.error("Planner upload failed", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
