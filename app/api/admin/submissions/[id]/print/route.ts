import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { answeredEntries, answerSections, displayAnswer } from "@/lib/submission-content";

export const runtime = "nodejs";

function esc(value: string) {
  return value.replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch] || ch));
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(request)) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const result = await pool.query(
    "select id,answers,status,created_at,updated_at from planner_submissions where id=$1",
    [id]
  );
  if (!result.rows[0]) return new NextResponse("Not found", { status: 404 });

  const submission = result.rows[0];
  const entries = answeredEntries(submission.answers || {});
  const answeredSectionCount = answerSections.filter(section =>
    entries.some(entry => entry.section === section.title)
  ).length;
  const date = submission.updated_at || submission.created_at;
  const groupedSections = answerSections.map(section => {
    const group = entries.filter(entry => entry.section === section.title);
    const answers = group.map(entry => {
      if (entry.key === "brand_assets") {
        const files = entry.answer.split("|||").filter(Boolean).map((path: string) =>
          '<li><a href="' + esc(request.nextUrl.origin + "/api/admin/file?path=" + encodeURIComponent(path)) + '">' +
          esc(path.split("/").pop() || "Uploaded file") + "</a></li>"
        ).join("");
        return '<article class="answer"><h3>' + esc(entry.question) + "</h3><ul>" + files + "</ul></article>";
      }
      return '<article class="answer"><h3>' + esc(entry.question) + "</h3><p>" +
        esc(displayAnswer(entry.answer)).replace(/\n/g, "<br>") + "</p></article>";
    }).join("");
    return '<section class="answer-section"><h2>' + esc(section.title) + "</h2>" + (answers || '<p class="empty-section">No answers provided in this section.</p>') + "</section>";
  }).join("");

  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Swan Brothers Outdoors — Website Questionnaire</title><style>' +
    '*{box-sizing:border-box}body{margin:0;background:#fff;color:#111;font:14px/1.55 Arial,sans-serif}' +
    '.sheet{max-width:850px;margin:40px auto;padding:0 42px}h1{font-size:25px;margin:0 0 8px}' +
    '.meta{color:#444;border-bottom:2px solid #222;padding-bottom:18px;margin-bottom:24px}' +
    '.count{font-weight:700;margin:0 0 6px}.date{margin:0}' +
    '.answer-section{margin:0 0 25px;break-inside:auto;page-break-inside:auto;display:block}' +
    'h2{font-size:18px;border-bottom:1px solid #bbb;padding-bottom:7px;margin:22px 0 14px;break-after:avoid;page-break-after:avoid}' +
    '.answer{margin:0 0 15px;break-inside:avoid;page-break-inside:avoid}' +
    'h3{font-size:14px;margin:0 0 4px;break-after:avoid;page-break-after:avoid}' +
    'p{margin:0;white-space:pre-wrap}a{color:#0645ad;overflow-wrap:anywhere}ul{margin:4px 0 0;padding-left:22px}' +
    '@media print{@page{margin:16mm}body{background:#fff!important;color:#000!important}.sheet{max-width:none;margin:0;padding:0}' +
    '.answer-section{break-inside:auto!important;page-break-inside:auto!important}' +
    '.answer-section{break-inside:auto!important;page-break-inside:auto!important}' +
    '.answer{break-inside:avoid;page-break-inside:avoid}h2,h3{break-after:avoid;page-break-after:avoid}' +
    'a{color:#000;text-decoration:underline}button{display:none}}' +
    '</style></head><body><main class="sheet"><h1>Swan Brothers Outdoors — Website Questionnaire</h1>' +
    '<div class="meta"><p class="count">' + entries.length + " answers across " + answeredSectionCount + " sections</p>" +
    '<p class="date">' + (submission.status === "submitted" ? "Submitted" : "Last updated") + ": " +
    (date ? esc(new Date(date).toLocaleString()) : "Unavailable") + "</p></div>" +
    groupedSections + '</main><script>window.addEventListener("load",async()=>{try{if(document.fonts?.ready)await document.fonts.ready;}catch{}requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>window.print(),150)));});</script></body></html>';

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self';"
    }
  });
}
