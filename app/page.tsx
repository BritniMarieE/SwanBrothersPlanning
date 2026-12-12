"use client";

import { useEffect, useMemo, useState } from "react";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES, MAX_UPLOAD_MB, UPLOAD_HELP } from "@/lib/upload-limits";


type Answers = Record<string, string>;
type Condition = { id: string; includes: string[] };
type Question = {
  id: string;
  label: string;
  type: "choice" | "multi" | "text" | "email" | "upload";
  number?: number;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
  showIf?: Condition;
};

const sections: { title: string; subtitle: string; questions: Question[] }[] = [
  { title: "Products & Specs", subtitle: "Product details and priorities", questions: [
    { id:"hail_mary_specs", number:1, label:"Hail Mary: Carbon Copy — what are the full specs?", type:"text", placeholder:"Weight, length, whether a reed / diaphragm is included, and warranty.", help:"Price: $150.00 · Black · In stock." },
    { id:"drifter_specs", number:2, label:"The Drifter — what are the full specs?", type:"text", placeholder:"Battery capacity / runtime, puffs per fill, water capacity, size / weight, and made-to-order lead time.", help:"Price: $69.99 · In stock. The internal components have a 1-year warranty." },
    { id:"priority_products", number:3, label:"Which products should receive the most attention on the website?", type:"text", placeholder:"List the products and tell us why..." },
    { id:"apparel_status", number:4, label:"Apparel / swag — keep, update, or drop?", type:"choice", options:["Keep as is","Update it","Drop it","Not sure"] },
    { id:"apparel_details", number:4, label:"Optional details: prices, stock, or changes for tees, caps, hoodies.", type:"text", placeholder:"Share any apparel or swag details...", showIf:{id:"apparel_status",includes:["Keep as is","Update it","Drop it","Not sure"]} }
  ]},
  { title: "Policies & Operations", subtitle: "Shipping, returns, warranties, and customer support", questions: [
    { id:"shipping_policy", number:5, label:"What is your actual shipping policy?", type:"text", placeholder:"Rates, delivery times, carriers, and destinations..." },
    { id:"returns_policy", number:6, label:"What is your actual return / exchange policy?", type:"text", placeholder:"Describe the return and exchange policy..." },
    { id:"warranty_policy", number:7, label:"What is your warranty policy for each product?", type:"text", placeholder:"List each product and its warranty..." },
    { id:"customer_support", number:8, label:"Who handles shipping and customer questions, and how quickly do you reply?", type:"text", placeholder:"Who handles fulfillment and questions? What response time can customers expect?" },
    { id:"public_phone", number:9, label:"Is 971-666-0124 the right public phone number?", type:"choice", options:["Yes, that's the one","No, use a different number"] },
    { id:"public_phone_details", number:9, label:"What number should customers see?", type:"text", placeholder:"Enter the public phone number...", showIf:{id:"public_phone",includes:["No, use a different number"]} }
  ]},
  { title: "Brand & Assets", subtitle: "Your story, logo, and customer content", questions: [
    { id:"logo_upload", number:10, label:"Can you upload a high-resolution or vector version of your logo?", type:"upload", placeholder:"Choose logo files", help:UPLOAD_HELP },
    { id:"brand_story", number:11, label:"What is the full story of the brothers and the business?", type:"text", placeholder:"Tell us how the business started, about the brothers, and what makes the business meaningful..." },
    { id:"reviews", number:12, label:"Which customer reviews or testimonials can we use, and where can we find them?", type:"text", placeholder:"Website, social media, email, or another source..." },
    { id:"customer_photos", number:13, label:"Can we use customer photos from Instagram?", type:"choice", options:["Yes","No","Ask each customer first"] },
    { id:"customer_photos_details", number:13, label:"Optional details: any photos in particular, or customers to credit.", type:"text", placeholder:"Share links, names, or credit details...", showIf:{id:"customer_photos",includes:["Yes","No","Ask each customer first"]} },
    { id:"admired_brands", number:14, label:"What websites or brands do you admire?", type:"text", placeholder:"Share links or names and what you like about them..." }
  ]},
  { title: "Platform & Access", subtitle: "Website ownership and secure access", questions: [
    { id:"platform", number:15, label:"Do you want to stay on Shopify, and who owns the domain, hosting, and Shopify account?", type:"text", placeholder:"Share what you know about Shopify, domain registration, hosting, and account ownership..." },
    { id:"onepassword_walkthrough", number:16, label:"When is a good time for a 15-minute call to walk through setting up 1Password?", type:"text", placeholder:"Share a few days / times that work for you.", help:"The account will be in your name, so you always own it. We'll set up one shared vault for your business logins." }
  ]},
  { title: "Wholesale & Investors", subtitle: "Dealer relationships and investor information", questions: [
    { id:"wholesale", number:17, label:"What are your wholesale requirements, pricing, minimums, and dealer application process?", type:"text", placeholder:"Include dealer eligibility, pricing, minimum orders, and how someone applies..." },
    { id:"investors", number:18, label:"What should investors see on the website?", type:"text", placeholder:"Share the information, materials, or opportunities you would want investors to see..." },
    { id:"interested_dealers", number:19, label:"Are there any dealers or retailers already interested?", type:"text", placeholder:"List names, locations, conversations, or next steps..." }
  ]},
  { title: "Content", subtitle: "Field footage, photos, and upcoming opportunities", questions: [
    { id:"field_video_plan", number:20, label:"Who will film demo videos in the field, and how often can you send photos / video clips?", type:"text", placeholder:"Who can film, and what is a realistic frequency for sharing footage..." },
    { id:"upcoming_content", number:21, label:"Any upcoming hunts, launches, or events to plan content around?", type:"text", placeholder:"Share dates, general timing, locations, or product launches..." }
  ]}
];

function questionIsVisible(question: Question, answers: Answers) {
  if (!question.showIf) return true;
  const selected = answers[question.showIf.id] || "";
  return question.showIf.includes.some((option) => selected.split("|||").includes(option));
}

function getVisibleQuestions(section: typeof sections[number], answers: Answers) {
  return section.questions.filter((question) => questionIsVisible(question, answers));
}

function SwanHero({ children }: { children: React.ReactNode }) {
  return (
    <header className="hero">
      <div className="hero-art" aria-hidden="true"><img src="/swan-hero.webp" alt="" /></div>
      <div className="hero-content">
        <div className="brand-row">
          <img className="brand-emblem" src="/swan-logo.png" alt="Swan Brothers Outdoors logo" width="200" height="197" />
          <div className="brand-copy"><div className="brand-name"><span>SWAN BROTHERS</span> <strong>OUTDOORS</strong></div><p>Realism Without Sacrifice</p></div>
        </div>
        {children}
      </div>
    </header>
  );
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
  const totalQuestions = 21;
  const answeredQuestions = new Set(visibleQuestions.filter((question) => (answers[question.id] || "").trim().length > 0).map(question => question.number ?? question.id)).size;
  const section = visibleSections[sectionIndex];
  const questionsPerPage = 4;
  const sectionPageCount = Math.max(1, Math.ceil(section.questions.length / questionsPerPage));
  const pageQuestions = section.questions.slice(questionPage * questionsPerPage, (questionPage + 1) * questionsPerPage);
  const progress = totalQuestions ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
  const reviewSections = [...visibleSections].sort((a, b) => sections.findIndex((item) => item.title === a.title) - sections.findIndex((item) => item.title === b.title));

  useEffect(() => {
    let cancelled = false;
    async function prepareQuestionnaire() {
      const urlToken = new URLSearchParams(window.location.search).get("token");
      const existingToken = urlToken || window.sessionStorage.getItem("swan-planner-session-token");
      let response = await fetch("/api/questionnaire" + (existingToken ? "?token=" + encodeURIComponent(existingToken) : ""));
      // Tokens created by the former database cannot be used in Neon. If this
      // was an old browser-session token (not an explicit invitation), start a
      // fresh Neon draft automatically.
      if (!response.ok && !urlToken) response = await fetch("/api/questionnaire");
      const payload = await response.json();
      if (cancelled) return;
      if (!response.ok || !payload.token || !payload.submission) {
        setLoadError(payload.error || "We couldn't start the questionnaire. Please refresh the page or contact Swan Brothers.");
        setLoading(false);
        return;
      }
      const accessToken = payload.token as string;
      const record = payload.submission;
      window.sessionStorage.setItem("swan-planner-session-token", accessToken);
      setToken(accessToken);
      setAnswers((record?.answers || {}) as Answers);
      setSectionIndex(Math.min(Math.max(Number(record?.current_section || 0), 0), sections.length - 1));
      setSubmitted(record?.status === "submitted");
      setLoading(false);
      setReadyToSave(record?.status !== "submitted");
      setSaveStatus(record?.status === "submitted" ? "Already submitted" : "All changes saved");
    }

    prepareQuestionnaire();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setQuestionPage((page) => Math.min(page, Math.max(0, sectionPageCount - 1)));
  }, [sectionPageCount, sectionIndex]);

  useEffect(() => {
    if (!readyToSave || !token || submitted) return;
    const timer = window.setTimeout(async () => {
      setSaveStatus("Saving…");
      const visibleAnswers = Object.fromEntries(visibleQuestions.map((question) => [question.id, answers[question.id] || ""]));
      const response = await fetch("/api/questionnaire", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, answers: visibleAnswers, current_section: sectionIndex }) });
      setSaveStatus(response.ok ? "All changes saved" : "Couldn't save. Please keep this page open and try again.");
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
      if (uploaded.length >= MAX_UPLOAD_FILES) {
        setUploadMessage("You can upload up to " + MAX_UPLOAD_FILES + " files. " + file.name + " and any others were not added.");
        return;
      }
      if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
        setUploadMessage(file.name + " is not a supported file type, so it was skipped. " + UPLOAD_HELP);
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setUploadMessage(file.name + " is larger than " + MAX_UPLOAD_MB + " MB and was skipped.");
        continue;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = crypto.randomUUID() + "-" + safeName;
      const form = new FormData();
      form.append("token", token || "");
      form.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok || !result.pathname) {
        setUploadMessage("Upload failed: " + (result.error || "Please try again."));
        return;
      }
      uploaded.push(result.pathname);
      updateAnswer(questionId, uploaded.join("|||"));
    }
    setUploadMessage("Your files have been uploaded.");
  }

  async function handleSubmit() {
    setValidationMessage("");
    const hasProjectAnswer = visibleQuestions.some((question) => (answers[question.id] || "").trim());
    if (!hasProjectAnswer) {
      setValidationMessage("Please answer at least one follow-up question before submitting.");
      return;
    }
    setSaveStatus("Submitting…");
    const visibleAnswers = Object.fromEntries(visibleQuestions.map((question) => [question.id, answers[question.id] || ""]));
    const response = await fetch("/api/questionnaire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, answers: visibleAnswers, current_section: sectionIndex }) });
    if (!response.ok) {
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
        <label htmlFor={question.id}><span className="question-number">{String(question.number ?? index + 1).padStart(2, "0")}</span>{question.label}</label>
        {question.help && <p className="question-help">{question.help}</p>}
        {question.type === "text" ? (
          <textarea id={question.id} value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} rows={3} required={question.required} />
        ) : question.type === "email" ? (
          <input id={question.id} type="email" value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} required={question.required} autoComplete="email" />
        ) : question.type === "upload" ? (
          <div className="upload-control"><input id={question.id} type="file" multiple accept={ALLOWED_UPLOAD_TYPES.join(",")} onChange={(event) => handleUpload(question.id, event.target.files)} />{selected.length > 0 && <p className="upload-list">{selected.length} of {MAX_UPLOAD_FILES} files uploaded: {selected.map((path) => path.replace(/^.*-/, "")).join(" · ")}</p>}<p className="save-status" aria-live="polite">{uploadMessage}</p></div>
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
    return <main className="planner"><SwanHero><h1><span>FOLLOW UP</span> <strong>QUESTIONS</strong></h1></SwanHero><section className="form-card"><p className="review-note">{loadError}</p></section></main>;
  }

  if (submitted) {
    return (
      <main className="planner">
        <SwanHero>
          <h1><span>THANK</span> <strong>YOU.</strong></h1>
          <p className="hero-description">Your answers have been securely submitted. We appreciate you taking the time to help shape the next chapter of Swan Brothers Outdoors.</p>
        </SwanHero>
        <section className="form-card thank-you-card">
          <div className="thank-you-check" aria-hidden="true"><svg viewBox="0 0 24 24" role="presentation"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
          <h2>Your questionnaire has been submitted.</h2>
          <p>We'll review your goals and use your answers to outline a website direction, recommended features, and practical next steps. Thank you for helping shape what's next.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="planner">
      <SwanHero>
        <h1><span>WEBSITE</span> <strong>QUESTIONNAIRE</strong></h1>
        <p className="hero-description">Just answer what you can below — short answers are fine, bullet points are fine, and skip anything you're not sure about yet.</p>
      </SwanHero>
      <div className="floating-tracker">
        <div className="progress-header"><span>{showReview ? "Final Review" : `SECTION ${sectionIndex + 1} OF ${sections.length} · PAGE ${questionPage + 1} OF ${sectionPageCount}`}</span><span>{progress}% complete</span></div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        <nav className="journey-steps" aria-label="Questionnaire sections">
          {sections.map((item, index) => {
            const sectionAnswers = visibleSections[index].questions.filter((question) => (answers[question.id] || "").trim()).length;
            const sectionComplete = sectionAnswers > 0 && (index < sectionIndex || showReview);
            const stepPages = Math.max(1, Math.ceil(visibleSections[index].questions.length / questionsPerPage));
            return <button type="button" key={item.title} className={"journey-step" + (index === sectionIndex && !showReview ? " active" : sectionComplete ? " complete" : "")} aria-current={index === sectionIndex && !showReview ? "step" : undefined} onClick={() => goToSection(index)}><span className="journey-dot">{sectionComplete ? "✓" : index + 1}</span><span className="journey-label"><span>{item.title}</span>{stepPages > 1 && <span className="journey-pages" role="img" aria-label={`${stepPages} pages in this section`}>{Array.from({ length: stepPages }, (_, pageIndex) => <i key={pageIndex} className={"journey-page-dot" + (index === sectionIndex && !showReview && pageIndex === questionPage ? " current" : "")} />)}</span>}</span></button>;
          })}
        </nav>
      </div>
      <section className="form-card">
        {!showReview ? (
          <>
            <div className="section-heading"><h2>{section.title}</h2><p>{section.subtitle}</p></div>
            <div className="questions">{pageQuestions.map((question, index) => renderQuestion(question, questionPage * questionsPerPage + index))}</div>
          </>
        ) : (
          <div className="review">
            <div className="section-heading"><h2>Review Your Answers</h2><p>All 21 follow-up questions are shown below. You can go back and make changes before submitting.</p></div>
            {reviewSections.map((item, index) => (
              <div className="review-section" key={item.title}>
                <div className="review-title"><h3>{item.title}</h3></div>
                {item.questions.map((question, questionIndex) => (
                  <div className="review-answer" key={question.id}>
                    <strong>{question.label}</strong>
                    <p>{question.type === "multi" ? ((answers[question.id] || "").split("|||").filter(Boolean).join(", ") || "Not answered") : (question.type === "upload" ? ((answers[question.id] || "").split("|||").filter(Boolean).map(file => file.split("/").pop()).join(", ") || "Not answered") : (answers[question.id] || "Not answered"))}</p>
                    <button type="button" className="edit-button" onClick={() => { setSectionIndex(index); setQuestionPage(Math.floor(questionIndex / questionsPerPage)); setShowReview(false); window.scrollTo({top:0,behavior:"smooth"}); }}>Edit</button>
                  </div>
                ))}
              </div>
            ))}
            <p className="review-note">Your answers are saved automatically. Submit when you're ready. After submission, we'll review your goals and use your answers to outline a website direction, recommended features, and practical next steps. You don't need to have every detail figured out yet.</p>
          </div>
        )}
        {validationMessage && <p className="validation-message" role="alert">{validationMessage}</p>}
        <footer className="form-footer">
          <div><div className="answer-count">{answeredQuestions} of {totalQuestions} questions answered</div><p className="save-reassurance">Your answers save automatically.</p><p className="save-status" aria-live="polite">{saveStatus}</p></div>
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
