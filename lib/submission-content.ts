export const answerSections = [
  { title: "Your Business", keys: ["main_goal_choice","main_goal_details","wholesale_growth_priorities","wholesale_growth_details","awareness_priorities","awareness_details","story_goal_details","goal_guidance","success"] },
  { title: "Products & Shopping", keys: ["new_products","new_products_details","top_products","inventory","inventory_details"] },
  { title: "Your Story & Content", keys: ["brand_story_interest","brand_story","photos","brand_assets","product_details","reviews_available","reviews"] },
  { title: "Customer Experience", keys: ["ideal_customer","fulfillment","shipping","returns_policy","returns","contact","support","support_expectation"] },
  { title: "Design & Next Steps", keys: ["design_style","design","social","social_other","platform_known","platform"] },
] as const;

export const answerLabels: Record<string,string> = {
  main_goal_choice:"1. Website goal",
  main_goal_details:"1. Goal details",
  wholesale_growth_priorities:"2. Wholesale growth priorities",
  wholesale_growth_details:"2. Wholesale growth details",
  awareness_priorities:"3. Brand awareness priorities",
  awareness_details:"3. Target audiences and reach",
  story_goal_details:"4. Story priorities",
  goal_guidance:"5. Website planning priorities",
  success:"6. Three-month success",
  new_products:"7. Upcoming products",
  new_products_details:"7. Product launch details",
  top_products:"8. Priority products",
  inventory:"9. Inventory management",
  inventory_details:"9. Inventory details",
  brand_story_interest:"10. Company story section",
  brand_story:"11. Company story and brand message",
  photos:"12. Available photos and videos",
  brand_assets:"12. Uploaded brand assets",
  product_details:"13. Product specifications and demonstrations",
  reviews_available:"14. Customer reviews or testimonials",
  reviews:"14. Testimonial sources",
  ideal_customer:"15. Customers and what they care about",
  fulfillment:"15. Order fulfillment",
  shipping:"15. Shipping details",
  returns_policy:"16. Return or exchange policy status",
  returns:"16. Return or exchange policy details",
  contact:"16. Customer contact information",
  support:"16. Customer support owner",
  support_expectation:"16. Response-time expectations",
  design_style:"17. Visual direction",
  design:"17. Design preferences",
  social:"18. Social and marketing integrations",
  social_other:"18. Other integrations",
  platform_known:"18. Current website platform",
  platform:"18. Platform details"
};

export type PlannerSubmission = { id:string; answers:Record<string,string>; current_section:number; status:"draft"|"submitted"; created_at?:string; updated_at?:string };

export function answeredEntries(answers:Record<string,unknown> = {}) {
  return answerSections.flatMap(section => section.keys.flatMap(key => {
    const raw = answers?.[key];
    const value = Array.isArray(raw) ? raw.map(item => String(item ?? "")).filter(Boolean).join("|||") : String(raw ?? "");
    if (!value.trim()) return [];
    return [{ section: section.title, key, question: answerLabels[key] || key, answer: value }];
  }));
}
export function displayAnswer(value:string) { return value.split("|||").filter(Boolean).join("; "); }
export function csvCell(value:unknown) { return '"' + String(value ?? "").replace(/"/g,'""') + '"'; }
export function submissionDate(s:PlannerSubmission) {
  const d=s.status==="submitted" ? (s.updated_at || s.created_at) : (s.updated_at || s.created_at);
  return d ? new Date(d).toISOString() : "";
}
export function csvFile(rows:string[][]) { return "\uFEFF" + rows.map(row=>row.map(csvCell).join(",")).join("\r\n"); }
export function emailText(s:PlannerSubmission, baseUrl:string) {
  const entries=answeredEntries(s.answers);
  const lines=["New Swan Brothers questionnaire submitted","Submitted: " + (s.updated_at ? new Date(s.updated_at).toLocaleString("en-US",{dateStyle:"long",timeStyle:"short",timeZone:"UTC"})+" UTC" : "Date unavailable"),"Questions answered: " + entries.length,""];
  for (const section of answerSections) {
    const group=entries.filter(entry=>entry.section===section.title);
    if(!group.length) continue;
    lines.push(section.title, "-".repeat(section.title.length));
    for(const entry of group) {
      if(entry.key==="brand_assets") {
        lines.push(entry.question+":");
        for(const path of entry.answer.split("|||").filter(Boolean)) lines.push(baseUrl+"/api/admin/file?path="+encodeURIComponent(path));
      } else lines.push(entry.question+": "+displayAnswer(entry.answer));
      lines.push("");
    }
  }
  return lines.join("\n");
}
