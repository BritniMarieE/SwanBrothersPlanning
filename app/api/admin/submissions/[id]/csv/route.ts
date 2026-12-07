import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { answerSections, answerLabels, csvCell, csvFile, displayAnswer } from "@/lib/submission-content";
export const runtime = "nodejs";
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
  if(!verifyAdminRequest(request)) return new NextResponse("Unauthorized",{status:401});
  const {id}=await params;
  const result=await pool.query("select id,answers,status,created_at,updated_at from planner_submissions where id=$1",[id]);
  if(!result.rows[0]) return new NextResponse("Not found",{status:404});
  const s=result.rows[0]; const date=s.status==="submitted"?(s.updated_at||s.created_at):null;
  const rows=[["Question","Answer","Section","Submitted date"]];
  for(const section of answerSections) for(const key of section.keys) {
    const answer=String(s.answers?.[key]||"").trim(); if(!answer) continue;
    if(key==="brand_assets") {
      for(const path of answer.split("|||").filter(Boolean)) rows.push([answerLabels[key]||key,request.nextUrl.origin+"/api/admin/file?path="+encodeURIComponent(path),section.title,date?new Date(date).toISOString():""]);
    } else rows.push([answerLabels[key]||key,displayAnswer(answer),section.title,date?new Date(date).toISOString():""]);
  }
  return new NextResponse(csvFile(rows.map(row=>row.map(String))),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="swan-questionnaire-'+s.id+'.csv"',"Cache-Control":"private, no-store"}});
}
