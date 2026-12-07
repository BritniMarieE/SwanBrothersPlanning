export const answerSections = [
  { title: "Your Business", keys: ["main_goal_choice","wholesale_growth_priorities","wholesale_growth_details","awareness_priorities","awareness_details","story_goal_details","goal_guidance","main_goal","success"] },
  { title: "Products & Shopping", keys: ["new_products","new_products_details","top_products","inventory","inventory_details"] },
  { title: "Your Story & Content", keys: ["brand_story_interest","brand_story","brand_message","photos","brand_assets","product_details","reviews_available","reviews"] },
  { title: "Customer Experience", keys: ["ideal_customer","fulfillment","shipping","shipping_rates","returns_policy","returns","contact","support","support_expectation"] },
  { title: "Design & Next Steps", keys: ["design_style","design","social","social_other","platform_known","platform"] },
] as const;

export const answerLabels: Record<string,string> = {
  main_goal_choice:"Primary website goal", wholesale_growth_priorities:"Wholesale growth priorities", wholesale_growth_details:"Wholesale growth details", awareness_priorities:"Brand awareness priorities", awareness_details:"Target audiences", story_goal_details:"Story priorities", goal_guidance:"Website planning priorities", main_goal:"Additional goals", ideal_customer:"Customers and what they care about", success:"Three-month success",
  new_products:"Upcoming products", new_products_details:"Upcoming product details", top_products:"Priority products", inventory:"Inventory management", inventory_details:"Inventory details",
  brand_story_interest:"Company story section", brand_story:"Company story", brand_message:"Brand message", photos:"Available photos and videos", brand_assets:"Uploaded brand assets", product_details:"Product details", reviews_available:"Customer testimonials", reviews:"Testimonial sources",
  fulfillment:"Order fulfillment", shipping:"Shipping process", shipping_rates:"Shipping rates and destinations", returns_policy:"Return policy status", returns:"Return / exchange policy", contact:"Customer contact information", support:"Customer support owner", support_expectation:"Support expectations",
  design_style:"Visual direction", design:"Design preferences", social:"Social and marketing integrations", social_other:"Other integrations", platform_known:"Current website platform", platform:"Platform details"
};

export type PlannerSubmission = { id:string; answers:Record<string,string>; current_section:number; status:"draft"|"submitted"; created_at?:string; updated_at?:string };

export function answeredEntries(answers:Record<string,unknown> = {}) {
  // Traverse every canonical section independently of the admin page's expanded state.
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
  const lines=[
    "New Swan Brothers questionnaire submitted",
    "Submitted: " + (s.updated_at ? new Date(s.updated_at).toLocaleString("en-US",{dateStyle:"long",timeStyle:"short",timeZone:"UTC"})+" UTC" : "Date unavailable"),
    "Questions answered: " + entries.length,
    ""
  ];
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
