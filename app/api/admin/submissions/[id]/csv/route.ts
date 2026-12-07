import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { answeredEntries, csvFile, displayAnswer } from "@/lib/submission-content";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(request)) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const result = await pool.query(
    "select id,answers,status,created_at,updated_at from planner_submissions where id=$1",
    [id]
  );
  if (!result.rows[0]) return new NextResponse("Not found", { status: 404 });

  const submission = result.rows[0];
  // Use the same complete, section-ordered answer traversal as the PDF export.
  const entries = answeredEntries(submission.answers || {});
  const submittedDate = submission.status === "submitted"
    ? (submission.updated_at || submission.created_at)
    : null;
  const dateValue = submittedDate ? new Date(submittedDate).toISOString() : "";
  const rows: string[][] = [["Question", "Answer", "Section", "Submitted date"]];

  for (const entry of entries) {
    if (entry.key === "brand_assets") {
      for (const path of entry.answer.split("|||").filter(Boolean)) {
        rows.push([
          entry.question,
          request.nextUrl.origin + "/api/admin/file?path=" + encodeURIComponent(path),
          entry.section,
          dateValue
        ]);
      }
    } else {
      rows.push([entry.question, displayAnswer(entry.answer), entry.section, dateValue]);
    }
  }

  const csvContent = csvFile(rows);
  const filename = "swan-questionnaire-" + submission.id + "-" + entries.length + "-answers.csv";
  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "private, no-store"
    }
  });
}
