import { NextRequest, NextResponse } from "next/server";
import { pool, createSubmission } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  if (!verifyAdminRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await pool.query("select id, answers, current_section, status, created_at, updated_at from planner_submissions order by created_at desc");
  return NextResponse.json({ submissions: result.rows });
}
export async function POST(request: NextRequest) {
  if (!verifyAdminRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const created = await createSubmission();
  return NextResponse.json({ id: created.submission.id, access_token: created.token });
}
