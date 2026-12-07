import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { answeredEntries, answerSections, displayAnswer } from "@/lib/submission-content";
export const runtime="nodejs";
function esc(value:string){return value.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]||ch));}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 if(!verifyAdminRequest(request)) return new NextResponse("Unauthorized",{status:401});
 const {id}=await params;
 const result=await pool.query("select id,answers,status,created_at,updated_at from planner_submissions where id=$1",[id]);
 if(!result.rows[0]) return new NextResponse("Not found",{status:404});
 const s=result.rows[0]; const entries=answeredEntries(s.answers||{});
 const date=s.status==="submitted"?(s.updated_at||s.created_at):(s.updated_at||s.created_at);
 const groups=answerSections.map(section=>{
  const group=entries.filter(e=>e.section===section.title); if(!group.length)return "";
  return '<section><h2>'+esc(section.title)+'</h2>'+group.map(e=>{
   if(e.key==="brand_assets") return '<article><h3>'+esc(e.question)+'</h3><ul>'+e.answer.split("|||").filter(Boolean).map((path:string)=>'<li><a href="'+esc(request.nextUrl.origin+'/api/admin/file?path='+encodeURIComponent(path))+'">'+esc(path.split("/").pop()||"Uploaded file")+'</a></li>').join("")+'</ul></article>';
   return '<article><h3>'+esc(e.question)+'</h3><p>'+esc(displayAnswer(e.answer)).replace(/\n/g,"<br>")+'</p></article>';
  }).join("")+'</section>';
 }).join("");
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Swan Brothers Outdoors — Website Questionnaire</title><style>*{box-sizing:border-box}body{margin:0;background:#fff;color:#111;font:14px/1.55 Arial,sans-serif}.sheet{max-width:850px;margin:40px auto;padding:0 42px}h1{font-size:25px;margin:0 0 8px} .meta{color:#555;border-bottom:2px solid #222;padding-bottom:18px;margin-bottom:24px}section{margin:0 0 25px;break-inside:auto}h2{font-size:18px;border-bottom:1px solid #bbb;padding-bottom:7px;margin:22px 0 14px}article{margin:0 0 15px;break-inside:avoid}h3{font-size:14px;margin:0 0 4px}p{margin:0;white-space:pre-wrap}a{color:#0645ad;overflow-wrap:anywhere}@media print{body{background:#fff!important;color:#000!important}.sheet{max-width:none;margin:0;padding:0}a{color:#000;text-decoration:underline}section,article{break-inside:avoid}h2{break-after:avoid}button{display:none}}</style></head><body><main class="sheet"><h1>Swan Brothers Outdoors — Website Questionnaire</h1><div class="meta">'+(s.status==="submitted"?"Submitted":"Last updated")+': '+(date?esc(new Date(date).toLocaleString()):"Unavailable")+'</div>'+groups+'</main><script>window.addEventListener("load",()=>window.print())</script></body></html>';
 return new NextResponse(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self';"}});
}
