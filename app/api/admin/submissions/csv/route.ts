import { NextRequest,NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { answerSections,answerLabels,csvFile } from "@/lib/submission-content";
export const runtime="nodejs";
export async function GET(request:NextRequest) {
 if(!verifyAdminRequest(request))return new NextResponse("Unauthorized",{status:401});
 const result=await pool.query("select id,answers,status,created_at,updated_at from planner_submissions order by created_at desc");
 const questionKeys=answerSections.flatMap(section=>section.keys.map(key=>({key,section:section.title})));
 const headers=["Submission ID","Status","Created","Updated",...questionKeys.map(q=>answerLabels[q.key]||q.key)];
 const rows=result.rows.map(s=>[s.id,s.status==="submitted"?"Submitted":"In progress",s.created_at?new Date(s.created_at).toISOString():"",s.updated_at?new Date(s.updated_at).toISOString():"",...questionKeys.map(q=>String(s.answers?.[q.key]||"").split("|||").filter(Boolean).join("; "))]);
 const csv="\uFEFF"+[headers,...rows].map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 return new NextResponse(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="swan-questionnaire-all-submissions.csv"',"Cache-Control":"private, no-store"}});
}
