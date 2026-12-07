import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { getSubmission } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;
const allowed = new Set(["image/jpeg","image/png","image/webp","image/gif","image/svg+xml","video/mp4","application/pdf"]);
export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const token = String(form.get("token") || "");
    const file = form.get("file");
    if (!token || !(file instanceof File)) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
    const submission = await getSubmission(token);
    if (!submission) return NextResponse.json({ error: "Questionnaire not found." }, { status: 404 });
    if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "Files must be 15 MB or smaller." }, { status: 400 });
    if (!allowed.has(file.type)) return NextResponse.json({ error: "Please upload an image, MP4 video, or PDF." }, { status: 400 });
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const blob = await put(`planner/${submission.id}/${randomUUID()}-${safeName}`, file, { access: "private", addRandomSuffix: false });
    return NextResponse.json({ pathname: blob.pathname, name: file.name });
  } catch (error) {
    console.error("Planner upload failed", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
