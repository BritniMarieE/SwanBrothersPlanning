"use client";

import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type Answers = Record<string, string>;
type Condition = { id: string; includes: string[] };
type Question = {
  id: string;
  label: string;
  type: "choice" | "multi" | "text" | "email" | "upload" | "color";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
  showIf?: Condition;
};

const sections: { title: string; subtitle: string; questions: Question[] }[] = [
  {
    title: "Your Business",
    subtitle: "Let's start with the big picture and what you want the website to do.",
    questions: [
      { id: "main_goal_choice", label: "What is the biggest thing you want the new website to accomplish?", type: "choice", options: ["Sell products directly online", "Grow wholesale accounts", "Build brand awareness", "Tell the Swan Brothers story", "A combination of these", "We're still figuring that out"] },
      { id: "contact_name", label: "What's your name?", type: "text", placeholder: "First and last name", required: true },
      { id: "contact_email", label: "What's the best email address to reach you?", type: "email", placeholder: "you@example.com", required: true },
      { id: "contact_company", label: "What's your role with Swan Brothers Outdoors?", type: "text", placeholder: "Owner, co-founder, team member, etc." },
      { id: "wholesale_growth_priorities", label: "What would help you grow wholesale accounts?", type: "multi", options: ["Make it easier for new dealers to apply", "Give existing dealers access to wholesale pricing", "Allow dealers to place orders online", "Make product catalogs and line sheets easy to access", "Help retailers discover and contact Swan Brothers", "Not sure yet"], showIf: { id: "main_goal_choice", includes: ["Grow wholesale accounts", "A combination of these"] } },
      { id: "wholesale_growth_details", label: "Tell us a little more about the wholesale growth you're looking for.", type: "text", placeholder: "For example: types of retailers you want to reach, current challenges, or goals...", showIf: { id: "main_goal_choice", includes: ["Grow wholesale accounts", "A combination of these"] } },
      { id: "awareness_priorities", label: "What would you most like more people to know about Swan Brothers Outdoors?", type: "multi", options: ["The Hail Mary and Drifter products", "What makes the products different", "The brothers and the story behind the brand", "The Realism Without Sacrifice philosophy", "Where to buy / find a dealer", "Not sure yet"], showIf: { id: "main_goal_choice", includes: ["Build brand awareness", "A combination of these"] } },
      { id: "awareness_details", label: "Are there particular audiences, communities, or places you'd like to reach?", type: "text", placeholder: "For example: elk hunters, hunting retailers, regional communities, or outdoor creators...", showIf: { id: "main_goal_choice", includes: ["Build brand awareness", "A combination of these"] } },
      { id: "story_goal_details", label: "What parts of the Swan Brothers story would you most like visitors to understand?", type: "multi", options: ["How the business started", "The brothers' hunting experience", "The values behind the products", "How products are designed and tested", "The people and community behind the brand", "Not sure yet"], showIf: { id: "main_goal_choice", includes: ["Tell the Swan Brothers story", "A combination of these"] } },
      { id: "goal_guidance", label: "What are you hoping the new website will help you figure out?", type: "multi", options: ["How to sell more products", "How to attract and support dealers", "How to explain the brand and products", "What features a modern website should have", "What to prioritize first"], showIf: { id: "main_goal_choice", includes: ["We're still figuring that out"] } },
      { id: "main_goal", label: "Anything else you want the website to accomplish?", type: "text", placeholder: "Tell us about any other goals...", help: "Optional" },
      { id: "sales_channels", label: "How do customers buy from you today?", type: "multi", options: ["Online store", "Retail stores / dealers", "Direct sales", "Shows and events", "Social media", "Not selling yet", "Other"] },
      { id: "sales_channel_other", label: "Tell us about the other ways customers buy from you.", type: "text", placeholder: "Add any details...", showIf: { id: "sales_channels", includes: ["Other"] } },
      { id: "ideal_customer", label: "Who is your ideal customer?", type: "text", placeholder: "Describe the people most likely to buy your products..." },
      { id: "success", label: "What would make you say the new website is successful after 3 months?", type: "text", placeholder: "For example: more sales, more dealer inquiries, stronger brand recognition..." }
    ]
  },
  {
    title: "Products & Shopping",
    subtitle: "We'll tailor these questions to the way you sell.",
    questions: [
      { id: "selling_online", label: "Should customers be able to purchase products directly on the website?", type: "choice", options: ["Yes, a full online store", "No, showcase products only", "Not sure yet"] },
      { id: "online_store_features", label: "Which online shopping features would you need?", type: "multi", options: ["Shopping cart and checkout", "Credit / debit card payments", "Shipping rate calculations", "Discount codes", "Product bundles", "Customer accounts", "Order tracking", "Not sure"], showIf: { id: "selling_online", includes: ["Yes, a full online store"] } },
      { id: "wholesale_interest", label: "Would you like the website to support wholesale or dealer sales?", type: "choice", options: ["Yes", "No", "Maybe in the future"] },
      { id: "wholesale_process", label: "How should retailers or dealers work with you?", type: "multi", options: ["Apply for a wholesale account", "Log in to see wholesale pricing", "Place orders online", "Download a line sheet / catalog", "Contact us to place orders", "Not sure yet"], showIf: { id: "wholesale_interest", includes: ["Yes", "Maybe in the future"] } },
      { id: "new_products", label: "Are there new products you plan to launch?", type: "choice", options: ["Yes", "No", "Possibly / not finalized"] },
      { id: "new_products_details", label: "Tell us about upcoming products and launch timing.", type: "text", placeholder: "Product names, estimated dates, details...", showIf: { id: "new_products", includes: ["Yes", "Possibly / not finalized"] } },
      { id: "top_products", label: "Which products should receive the most attention on the website?", type: "text", placeholder: "For example: Hail Mary, Drifter, or upcoming products..." },
      { id: "inventory", label: "How do you manage inventory and sold-out products?", type: "choice", options: ["Inventory is tracked automatically", "We update stock manually", "Products are made to order", "We don't track inventory online", "Not sure"] },
      { id: "inventory_details", label: "Anything we should know about inventory, product options, or bundles?", type: "text", placeholder: "Sizes, colors, variations, limited runs, bundles...", showIf: { id: "inventory", includes: ["We update stock manually", "Products are made to order", "We don't track inventory online"] } }
    ]
  },
  {
    title: "Your Story & Content",
    subtitle: "Show customers what makes Swan Brothers Outdoors different.",
    questions: [
      { id: "brand_story_interest", label: "Would you like a section telling the story of the brothers and the business?", type: "choice", options: ["Yes, definitely", "Maybe", "No, keep the focus on products"] },
      { id: "brand_story", label: "What should customers know about the brothers and the story behind the business?", type: "text", placeholder: "Share the story, values, history, and personality...", showIf: { id: "brand_story_interest", includes: ["Yes, definitely", "Maybe"] } },
      { id: "brand_message", label: "What does “Realism Without Sacrifice” mean to your business?", type: "text", placeholder: "Tell us what this message means to you..." },
      { id: "photos", label: "What photos or videos do you currently have available?", type: "multi", options: ["Product photography", "Hunting / field photos", "Lifestyle / brand photography", "Videos", "Customer photos or videos", "Very little content so far"] },
      { id: "brand_assets", label: "Upload any logos, product photos, brand guides, or examples you'd like us to see.", type: "upload", placeholder: "Choose files to upload" },
      { id: "photo_help", label: "Would you like help planning or creating additional photography or video?", type: "choice", options: ["Yes", "No", "Maybe"] },
      { id: "product_details", label: "What product specifications or demonstrations should we include for Hail Mary and Drifter?", type: "text", placeholder: "List details, features, comparisons, or demonstrations..." },
      { id: "reviews_available", label: "Do you have customer reviews or testimonials we can use?", type: "choice", options: ["Yes", "No", "Not sure"] },
      { id: "reviews", label: "Where can we find customer reviews or testimonials?", type: "text", placeholder: "Website, social media, email, or other source...", showIf: { id: "reviews_available", includes: ["Yes"] } }
    ]
  },
  {
    title: "Customer Experience",
    subtitle: "Let's make it easy for customers to get what they need.",
    questions: [
      { id: "fulfillment", label: "How are orders currently fulfilled and shipped?", type: "choice", options: ["Packed and shipped by Swan Brothers", "Fulfilled by a third-party service", "A mix of both", "Not selling online yet"] },
      { id: "shipping", label: "Who handles shipping and fulfillment, and how does the process work?", type: "text", placeholder: "Tell us who packs and ships orders...", showIf: { id: "fulfillment", includes: ["Packed and shipped by Swan Brothers", "A mix of both"] } },
      { id: "shipping_rates", label: "What shipping rates, delivery times, and destinations do you offer?", type: "text", placeholder: "Share any shipping details...", showIf: { id: "selling_online", includes: ["Yes, a full online store"] } },
      { id: "returns_policy", label: "Do you currently have a return or exchange policy?", type: "choice", options: ["Yes", "No", "Need to create or update one"] },
      { id: "returns", label: "What is your current return or exchange policy?", type: "text", placeholder: "Describe your policy or what you would like it to be...", showIf: { id: "returns_policy", includes: ["Yes", "Need to create or update one"] } },
      { id: "contact", label: "What contact information should customers see?", type: "text", placeholder: "Business email, phone number, contact preferences..." },
      { id: "support", label: "Who will respond to customer questions?", type: "choice", options: ["One of the brothers", "A team member", "Shared responsibility", "Not decided yet"] },
      { id: "support_expectation", label: "Are there response-time expectations or support details we should communicate?", type: "text", placeholder: "For example: response within one business day...", showIf: { id: "support", includes: ["One of the brothers", "A team member", "Shared responsibility"] } }
    ]
  },
  {
    title: "Design & Next Steps",
    subtitle: "A few final details will help us plan the right solution.",
    questions: [
      { id: "design_style", label: "Which visual direction feels closest to the brand?", type: "multi", options: ["Rugged / outdoors", "Clean / modern", "Premium / high-end", "Bold / tactical", "Minimal / product-focused", "Traditional hunting heritage", "Not sure"] },
      { id: "design", label: "What colors, websites, or visual details do you like or dislike?", type: "text", placeholder: "Share examples, colors, or anything you want us to avoid..." },
      { id: "brand_color", label: "Is there a specific brand color you'd like us to consider?", type: "color", help: "Use the picker to choose a color, or leave it blank if you don't have one in mind." },
      { id: "logo_choice", label: "Should we continue using the existing elk logo and branding?", type: "choice", options: ["Keep it as is", "Refresh / modernize it", "Explore a new direction", "Not sure"] },
      { id: "social", label: "Which social media accounts and marketing tools should connect to the website?", type: "multi", options: ["Instagram", "Facebook", "YouTube", "TikTok", "Email newsletter", "Google Analytics", "Other", "None right now"] },
      { id: "social_other", label: "Which other platforms or tools should connect?", type: "text", placeholder: "List any additional tools...", showIf: { id: "social", includes: ["Other"] } },
      { id: "platform_known", label: "Do you know which platform currently runs your website and online store?", type: "choice", options: ["Shopify", "WordPress / WooCommerce", "Wix / Squarespace", "Another platform", "I don't know"] },
      { id: "platform", label: "If you know, tell us the platform and any important details.", type: "text", placeholder: "Platform name, account owner, connected services...", showIf: { id: "platform_known", includes: ["Shopify", "WordPress / WooCommerce", "Wix / Squarespace", "Another platform"] } },
      { id: "access", label: "What kind of help would you like after the redesign?", type: "choice", options: ["Complete handoff so we manage it", "Ongoing maintenance and support", "Occasional updates as needed", "Not sure yet"] },
      { id: "timeline", label: "When would you ideally like the new website to launch?", type: "choice", options: ["As soon as practical", "Within 1–3 months", "Within 3–6 months", "More than 6 months", "No firm deadline"] },
      { id: "budget_range", label: "Do you have a budget range in mind for the website project?", type: "choice", options: ["Under $2,500", "$2,500–$5,000", "$5,000–$10,000", "$10,000–$20,000", "$20,000+", "I'd like a recommendation", "Prefer to discuss this"] },
      { id: "budget_timeline", label: "Any other budget considerations, deadline details, or final thoughts?", type: "text", placeholder: "Share any project constraints, goals, or final thoughts..." }
    ]
  }
];

function questionIsVisible(question: Question, answers: Answers) {
  if (!question.showIf) return true;
  const selected = answers[question.showIf.id] || "";
  return question.showIf.includes.some((option) => selected.split("|||").includes(option));
}

function getVisibleQuestions(section: typeof sections[number], answers: Answers) {
  return section.questions.filter((question) => questionIsVisible(question, answers));
}

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [questionPage, setQuestionPage] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [showReview, setShowReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [readyToSave, setReadyToSave] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Connecting securely…");
  const [loadError, setLoadError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");

  const visibleSections = useMemo(() => sections.map((section) => ({
    ...section,
    questions: getVisibleQuestions(section, answers)
  })), [answers]);
  const visibleQuestions = useMemo(() => visibleSections.flatMap((section) => section.questions), [visibleSections]);
  const totalQuestions = visibleQuestions.length;
  const answeredQuestions = visibleQuestions.filter((question) => (answers[question.id] || "").trim().length > 0).length;
  const section = visibleSections[sectionIndex];
  const questionsPerPage = 4;
  const sectionPageCount = Math.max(1, Math.ceil(section.questions.length / questionsPerPage));
  const pageQuestions = section.questions.slice(questionPage * questionsPerPage, (questionPage + 1) * questionsPerPage);
  const progress = totalQuestions ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
  const reviewSections = [...visibleSections].sort((a, b) => sections.findIndex((item) => item.title === a.title) - sections.findIndex((item) => item.title === b.title));

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSubmission() {
      if (token === null) return;
      if (!isSupabaseConfigured) {
        setLoadError("The questionnaire is not connected to its database yet. The site administrator needs to finish the secure setup.");
        setLoading(false);
        return;
      }
      if (!token) {
        setLoading(false);
        setLoadError("This questionnaire needs the private access link from Swan Brothers.");
        return;
      }
      const { data, error } = await supabase.rpc("get_planner_submission", { p_access_token: token });
      if (cancelled) return;
      if (error || !data) {
        setLoadError("We couldn't open this private link. Please check that you are using the complete link Swan Brothers sent you.");
        setLoading(false);
        return;
      }
      const record = Array.isArray(data) ? data[0] : data;
      setAnswers((record?.answers || {}) as Answers);
      setSectionIndex(Math.min(Math.max(Number(record?.current_section || 0), 0), sections.length - 1));
      setSubmitted(record?.status === "submitted");
      setLoading(false);
      setReadyToSave(record?.status !== "submitted");
      setSaveStatus(record?.status === "submitted" ? "Already submitted" : "All changes saved");
    }
    loadSubmission();
    return () => { cancelled = true; };
  }, [token]);

  useEffect(() => {
    setQuestionPage((page) => Math.min(page, Math.max(0, sectionPageCount - 1)));
  }, [sectionPageCount, sectionIndex]);

  useEffect(() => {
    if (!readyToSave || !token || submitted) return;
    const timer = window.setTimeout(async () => {
      setSaveStatus("Saving…");
      const visibleAnswers = Object.fromEntries(visibleQuestions.map((question) => [question.id, answers[question.id] || ""]));
      const { error } = await supabase.rpc("save_planner_submission", {
        p_access_token: token,
        p_answers: visibleAnswers,
        p_current_section: sectionIndex
      });
      setSaveStatus(error ? "Couldn't save. Please keep this page open and try again." : "All changes saved");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [answers, sectionIndex, readyToSave, token, submitted, visibleQuestions]);

  function updateAnswer(id: string, value: string) {
    setAnswers((previous) => ({ ...previous, [id]: value }));
  }

  function toggleMultiAnswer(id: string, value: string) {
    const selected = (answers[id] || "").split("|||").filter(Boolean);
    const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
    updateAnswer(id, next.join("|||"));
  }

  function handleContinue() {
    setValidationMessage("");
    const missing = pageQuestions.filter((question) => question.required && !(answers[question.id] || "").trim());
    const emailValue = (answers.contact_email || "").trim();
    const invalidEmail = pageQuestions.some((question) => question.id === "contact_email") && emailValue.length > 0 && (!emailValue.includes("@") || !emailValue.includes("."));
    if (missing.length || invalidEmail) {
      setValidationMessage(invalidEmail ? "Please enter a valid email address." : "Please complete the required contact details before continuing: " + missing.map((question) => question.label).join(" and ") + ".");
      return;
    }
    if (questionPage < sectionPageCount - 1) setQuestionPage((page) => page + 1);
    else if (sectionIndex < sections.length - 1) { setSectionIndex((previous) => previous + 1); setQuestionPage(0); }
    else setShowReview(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBack() {
    if (showReview) { setShowReview(false); setQuestionPage(sectionPageCount - 1); }
    else if (questionPage > 0) setQuestionPage((page) => page - 1);
    else if (sectionIndex > 0) { setSectionIndex((previous) => previous - 1); setQuestionPage(0); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goToSection(index: number) {
    setSectionIndex(index);
    setQuestionPage(0);
    setShowReview(false);
    setValidationMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleUpload(questionId: string, files: FileList | null) {
    if (!files?.length) return;
    setUploadMessage("Uploading files…");
    const uploaded: string[] = (answers[questionId] || "").split("|||").filter(Boolean);
    for (const file of Array.from(files)) {
      if (file.size > 15 * 1024 * 1024) {
        setUploadMessage(file.name + " is larger than 15 MB and was skipped.");
        continue;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = crypto.randomUUID() + "-" + safeName;
      const { error } = await supabase.storage.from("planner-uploads").upload(path, file, { upsert: false });
      if (error) {
        setUploadMessage("Upload failed: " + error.message + ". Please try again.");
        return;
      }
      uploaded.push(path);
      updateAnswer(questionId, uploaded.join("|||"));
    }
    setUploadMessage("Your files have been uploaded.");
  }

  async function handleSubmit() {
    setValidationMessage("");
    const missing = ["contact_name", "contact_email"].filter((id) => !(answers[id] || "").trim());
    const emailValue = (answers.contact_email || "").trim();
    const invalidEmail = !emailValue.includes("@") || emailValue.lastIndexOf(".") < emailValue.indexOf("@");
    const hasProjectAnswer = visibleQuestions.some((question) => !["contact_name", "contact_email", "contact_company"].includes(question.id) && (answers[question.id] || "").trim());
    if (missing.length || invalidEmail || !hasProjectAnswer) {
      setValidationMessage(missing.length ? "Please add your name and email address before submitting." : invalidEmail ? "Please enter a valid email address." : "Please answer at least one project question before submitting.");
      return;
    }
    setSaveStatus("Submitting…");
    const visibleAnswers = Object.fromEntries(visibleQuestions.map((question) => [question.id, answers[question.id] || ""]));
    const { error } = await supabase.rpc("submit_planner_submission", { p_access_token: token, p_answers: visibleAnswers });
    if (error) {
      setSaveStatus("We couldn't submit yet. Your saved answers are still here. Please try again.");
      return;
    }
    setSubmitted(true);
    setSaveStatus("Your questionnaire has been submitted. Thank you!");
  }

  function renderQuestion(question: Question, index: number) {
    const selected = (answers[question.id] || "").split("|||").filter(Boolean);
    return (
      <div className="question" key={question.id}>
        <label htmlFor={question.id}><span className="question-number">{String(index + 1).padStart(2, "0")}</span>{question.label}</label>
        {question.help && <p className="question-help">{question.help}</p>}
        {question.type === "text" ? (
          <textarea id={question.id} value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} rows={3} required={question.required} />
        ) : question.type === "email" ? (
          <input id={question.id} type="email" value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} required={question.required} autoComplete="email" />
        ) : question.type === "upload" ? (
          <div className="upload-control"><input id={question.id} type="file" multiple accept="image/*,video/mp4,application/pdf" onChange={(event) => handleUpload(question.id, event.target.files)} /><p className="optional-label">Images, MP4 videos, or PDFs · Up to 15 MB per file</p>{selected.length > 0 && <p className="upload-list">{selected.map((path) => path.replace(/^.*-/, "")).join(" · ")}</p>}<p className="save-status" aria-live="polite">{uploadMessage}</p></div>
        ) : question.type === "color" ? (
          <div className="color-control"><input id={question.id} type="color" value={answers[question.id] || "#d9a441"} onChange={(event) => updateAnswer(question.id, event.target.value)} /><span>{answers[question.id] || "No color selected"}</span><button type="button" className="edit-button" onClick={() => updateAnswer(question.id, "")}>Clear</button></div>
        ) : (
          <div className="choice-grid" role={question.type === "multi" ? "group" : "radiogroup"} aria-label={question.label}>
            {question.options?.map((option) => {
              const active = selected.includes(option);
              return (
                <button type="button" key={option} className={"choice-option " + (question.type === "multi" ? "multi-choice" : "single-choice") + (active ? " selected" : "")} role={question.type === "multi" ? "checkbox" : "radio"} aria-checked={active} onClick={() => question.type === "multi" ? toggleMultiAnswer(question.id, option) : updateAnswer(question.id, option)}>
                  <span className="choice-indicator">{question.type === "multi" ? (active ? "✓" : "+") : ""}</span>
                  {option}
                </button>
              );
            })}
          </div>
        )}
        {question.required && <span className="required-label">Required</span>}
        {["text", "email"].includes(question.type) && !question.required && <span className="optional-label">Optional · Your answer</span>}
        {question.type === "multi" && <span className="optional-label">Select all that apply</span>}
      </div>
    );
  }

  if (loading) return <main className="planner"><section className="form-card"><p className="save-status">Opening your secure questionnaire…</p></section></main>;

  if (loadError) {
    return <main className="planner"><header className="hero"><div className="brand-logo"><img src="https://swanbrothersoutdoors.net/cdn/shop/files/swanbro10.png?v=1736277312&width=600" alt="Swan Brothers Outdoors logo" /></div><p className="eyebrow">SWAN BROTHERS OUTDOORS</p><h1>Private Project Questionnaire</h1></header><section className="form-card"><p className="review-note">{loadError}</p></section></main>;
  }

  if (submitted) {
    return <main className="planner"><header className="hero"><div className="brand-logo"><img src="https://swanbrothersoutdoors.net/cdn/shop/files/swanbro10.png?v=1736277312&width=600" alt="Swan Brothers Outdoors logo" /></div><p className="eyebrow">SWAN BROTHERS OUTDOORS</p><h1>Thank You.</h1><p className="hero-description">Your answers have been securely submitted. We appreciate you taking the time to help shape the next chapter of Swan Brothers Outdoors.</p><p className="hero-welcome">We'll review your goals and use your answers to outline a website direction, recommended features, and practical next steps. Thank you for helping shape what's next.</p></header><section className="form-card"><p className="save-status">{saveStatus}</p></section></main>;
  }

  return (
    <main className="planner">
      <header className="hero">
        <div className="brand-logo"><img src="https://swanbrothersoutdoors.net/cdn/shop/files/swanbro10.png?v=1736277312&width=600" alt="Swan Brothers Outdoors logo" /></div>
        <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
        <p className="hero-tagline">Realism Without Sacrifice</p>
        <p className="hero-welcome">There are no wrong answers. We want to understand your business, your goals, and what matters most to you before we recommend a direction.</p>
        <h1>Website Questionnaire</h1>
        <p className="hero-description">We're rebuilding <strong>swanbrothersoutdoors.net</strong> — and before we touch a thing, we want it built around what <strong>you</strong> actually want. Answer what you can below. Short answers are fine, bullet points are fine, and you can skip anything you're not sure about yet.</p>
        <div className="hero-line" />
      </header>
      <section className="form-card">
        <div className="progress-header"><span>{showReview ? "Final Review" : `SECTION ${sectionIndex + 1} OF ${sections.length} · PAGE ${questionPage + 1} OF ${sectionPageCount}`}</span><span>{progress}% complete</span></div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        <nav className="journey-steps" aria-label="Questionnaire sections">
          {sections.map((item, index) => {
            const sectionAnswers = visibleSections[index].questions.filter((question) => (answers[question.id] || "").trim()).length;
            const sectionComplete = sectionAnswers > 0 && (index < sectionIndex || showReview);
            return <button type="button" key={item.title} className={"journey-step" + (index === sectionIndex && !showReview ? " active" : sectionComplete ? " complete" : "")} aria-current={index === sectionIndex && !showReview ? "step" : undefined} onClick={() => goToSection(index)}><span className="journey-dot">{sectionComplete ? "✓" : index + 1}</span><span>{["Business", "Products", "Story", "Customers", "Design"][index]}</span></button>;
          })}
        </nav>
        {!showReview ? (
          <>
            <div className="section-heading"><h2>{section.title}</h2><p>{section.subtitle}</p></div>
            <div className="questions">{pageQuestions.map((question, index) => renderQuestion(question, questionPage * questionsPerPage + index))}</div>
          </>
        ) : (
          <div className="review">
            <div className="section-heading"><h2>Review Your Answers</h2><p>Only the questions relevant to your selections are shown below. You can go back and make changes before submitting.</p></div>
            {reviewSections.map((item, index) => (
              <div className="review-section" key={item.title}>
                <div className="review-title"><h3>{item.title}</h3><button type="button" className="edit-button" onClick={() => { setSectionIndex(index); setQuestionPage(0); setShowReview(false); }}>Edit</button></div>
                {item.questions.map((question) => (
                  <div className="review-answer" key={question.id}><strong>{question.label}</strong><p>{question.type === "multi" ? ((answers[question.id] || "").split("|||").filter(Boolean).join(", ") || "Not answered") : (answers[question.id] || "Not answered")}</p></div>
                ))}
              </div>
            ))}
            <p className="review-note">Your answers are saved automatically. Submit when you're ready. After submission, we'll review your goals and use your answers to outline a website direction, recommended features, and practical next steps. You don't need to have every detail figured out yet.</p>
          </div>
        )}
        {validationMessage && <p className="validation-message" role="alert">{validationMessage}</p>}
        <footer className="form-footer">
          <div><div className="answer-count">{answeredQuestions} of {totalQuestions} relevant questions answered</div><p className="save-reassurance">Your answers save automatically.</p><p className="save-status" aria-live="polite">{saveStatus}</p></div>
          <div className="form-actions">
            {(sectionIndex > 0 || questionPage > 0 || showReview) && <button type="button" className="back-button" onClick={handleBack}>Back</button>}
            {!showReview ? <button type="button" className="continue-button" onClick={handleContinue}>{sectionIndex === sections.length - 1 && questionPage === sectionPageCount - 1 ? "Review Answers" : "Continue"}<span aria-hidden="true"> →</span></button> : <button type="button" className="continue-button" onClick={handleSubmit}>Submit Questionnaire<span aria-hidden="true"> →</span></button>}
          </div>
        </footer>
      </section>
      <p className="privacy-note">SWAN BROTHERS OUTDOORS · WEBSITE PLANNING</p>
    </main>
  );
}
