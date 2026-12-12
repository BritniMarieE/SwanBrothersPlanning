export const answerSections = [
  { title: "Products & Specs", keys: ["hail_mary_specs","drifter_specs","priority_products","apparel_status","apparel_details"] },
  { title: "Policies & Operations", keys: ["shipping_policy","returns_policy","warranty_policy","customer_support","public_phone","public_phone_details"] },
  { title: "Brand & Assets", keys: ["logo_upload","brand_story","reviews","customer_photos","customer_photos_details","admired_brands"] },
  { title: "Platform & Access", keys: ["platform","onepassword_walkthrough"] },
  { title: "Wholesale & Investors", keys: ["wholesale","investors","interested_dealers"] },
  { title: "Content", keys: ["field_video_plan","upcoming_content"] },
] as const;

export const answerLabels: Record<string,string> = {
  hail_mary_specs: "1. Hail Mary: Carbon Copy — what are the full specs?",
  drifter_specs: "2. The Drifter — what are the full specs?",
  priority_products: "3. Which products should receive the most attention on the website?",
  apparel_status: "4. Apparel / swag — keep, update, or drop?",
  apparel_details: "4. Apparel / swag details",
  shipping_policy: "5. What is your actual shipping policy?",
  returns_policy: "6. What is your actual return / exchange policy?",
  warranty_policy: "7. What is your warranty policy for each product?",
  customer_support: "8. Who handles shipping and customer questions, and how quickly do you reply?",
  public_phone: "9. Is 971-666-0124 the right public phone number?",
  public_phone_details: "9. What number should customers see?",
  logo_upload: "10. Can you upload a high-resolution or vector version of your logo?",
  brand_story: "11. What is the full story of the brothers and the business?",
  reviews: "12. Which customer reviews or testimonials can we use, and where can we find them?",
  customer_photos: "13. Can we use customer photos from Instagram?",
  customer_photos_details: "13. Customer photo details",
  admired_brands: "14. What websites or brands do you admire?",
  platform: "15. Do you want to stay on Shopify, and who owns the domain, hosting, and Shopify account?",
  onepassword_walkthrough: "16. When is a good time for a 15-minute call to walk through setting up 1Password?",
  wholesale: "17. What are your wholesale requirements, pricing, minimums, and dealer application process?",
  investors: "18. What should investors see on the website?",
  interested_dealers: "19. Are there any dealers or retailers already interested?",
  field_video_plan: "20. Who will film demo videos in the field, and how often can you send photos / video clips?",
  upcoming_content: "21. Any upcoming hunts, launches, or events to plan content around?",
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
  const lines=["New Swan Brothers follow-up questions submitted","Submitted: " + (s.updated_at ? new Date(s.updated_at).toLocaleString("en-US",{dateStyle:"long",timeStyle:"short",timeZone:"UTC"})+" UTC" : "Date unavailable"),"Questions answered: " + entries.length,""];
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
