"use client";

import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const sections = [
  {
    title: "Your Business",
    subtitle: "Let's start with the big picture.",
    questions: [
      { id: "main_goal", label: "What is the most important goal for the new website?", placeholder: "For example: sell more products, grow brand awareness, attract wholesale buyers..." },
      { id: "success", label: "What would make you say the new website is successful after 3 months?", placeholder: "Tell us what you would like to see happen..." },
      { id: "ideal_customer", label: "Who is your ideal customer?", placeholder: "Describe the people most likely to buy your products..." },
      { id: "top_products", label: "Which products are most important to sell?", placeholder: "List your priority products..." }
    ]
  },
  {
    title: "Products & Shopping",
    subtitle: "Help us understand what you're selling.",
    questions: [
      { id: "new_products", label: "Are there any new products you plan to launch?", placeholder: "Tell us about upcoming products..." },
      { id: "product_changes", label: "Are there products, sizes, or colors that should be added, removed, or changed?", placeholder: "Describe any changes..." },
      { id: "inventory", label: "How do you currently manage inventory and sold-out products?", placeholder: "Tell us how inventory is handled..." },
      { id: "promotions", label: "Would you like sales, bundles, or special pricing options?", placeholder: "Describe any promotions you'd like..." }
    ]
  },
  {
    title: "Your Story & Content",
    subtitle: "Show customers what makes Swan Brothers different.",
    questions: [
      { id: "brand_story", label: "Would you like to share more about the brothers and the story behind the business?", placeholder: "What should customers know about you?" },
      { id: "brand_message", label: "What does “Realism Without Sacrifice” mean to your business?", placeholder: "Tell us what this message means to you..." },
      { id: "photos", label: "Do you have hunting, product, or lifestyle photos and videos you'd like featured?", placeholder: "Describe what you have available..." },
      { id: "product_details", label: "What product specifications or demonstrations should we include for Hail Mary and Drifter?", placeholder: "List details, features, or demonstrations..." },
      { id: "reviews", label: "Do you have customer reviews or testimonials we can use?", placeholder: "Tell us where these can be found..." }
    ]
  },
  {
    title: "Customer Experience",
    subtitle: "Let's make shopping simple and clear.",
    questions: [
      { id: "shipping", label: "How are orders currently fulfilled and shipped?", placeholder: "Who packs and ships orders?" },
      { id: "shipping_rates", label: "What shipping rates, delivery times, and destinations do you offer?", placeholder: "Share any shipping details..." },
      { id: "returns", label: "What is your return or exchange policy?", placeholder: "Describe your current policy..." },
      { id: "contact", label: "What contact information should customers see?", placeholder: "Business email, phone number, contact preferences..." },
      { id: "support", label: "Who will respond to customer questions, and how quickly?", placeholder: "Tell us who handles customer support..." }
    ]
  },
  {
    title: "Design & Next Steps",
    subtitle: "Let's bring the vision together.",
    questions: [
      { id: "design", label: "What look and feel do you envision for the new website?", placeholder: "For example: dark colors, yellow and orange accents, rugged outdoor photography..." },
      { id: "logo", label: "Should we continue using the existing elk logo and branding?", placeholder: "Tell us what you'd like to keep or change..." },
      { id: "social", label: "Which social media accounts and marketing tools should connect to the website?", placeholder: "Instagram, Facebook, email newsletter, etc..." },
      { id: "platform", label: "Do you know which platform currently runs your website and online store?", placeholder: "For example: Shopify, WordPress, or something else. It's okay if you're not sure." },
      { id: "access", label: "What kind of help would you like after the redesign?", placeholder: "Ongoing maintenance, occasional updates, or a complete handoff..." },
      { id: "budget_timeline", label: "Do you have a preferred budget or timeline for this project?", placeholder: "Share any goals or deadlines..." }
    ]
  }
];

type Answers = Record<string, string>;

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [showReview, setShowReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [readyToSave, setReadyToSave] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Connecting securely…");
  const [loadError, setLoadError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const section = sections[sectionIndex];
  const totalQuestions = useMemo(
    () => sections.reduce((total, item) => total + item.questions.length, 0),
    []
  );
  const answeredQuestions = Object.values(answers).filter(
    (answer) => answer.trim().length > 0
  ).length;
  const progress = Math.round(((sectionIndex + 1) / sections.length) * 100);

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

      const { data, error } = await supabase.rpc("get_planner_submission", {
        p_access_token: token
      });

      if (cancelled) return;

      if (error || !data) {
        setLoadError("We couldn't open this private link. Please check that you are using the complete link Swan Brothers sent you.");
        setLoading(false);
        return;
      }

      const record = Array.isArray(data) ? data[0] : data;
      setAnswers((record?.answers || {}) as Answers);
      setSectionIndex(
        Math.min(Math.max(Number(record?.current_section || 0), 0), sections.length - 1)
      );
      setSubmitted(record?.status === "submitted");
      setLoading(false);
      setReadyToSave(record?.status !== "submitted");
      setSaveStatus(record?.status === "submitted" ? "Already submitted" : "All changes saved");
    }

    loadSubmission();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!readyToSave || !token || submitted) return;

    const timer = window.setTimeout(async () => {
      setSaveStatus("Saving…");
      const { error } = await supabase.rpc("save_planner_submission", {
        p_access_token: token,
        p_answers: answers,
        p_current_section: sectionIndex
      });
      setSaveStatus(error ? "Couldn't save. Please keep this page open and try again." : "All changes saved");
    }, 900);

    return () => window.clearTimeout(timer);
  }, [answers, sectionIndex, readyToSave, token, submitted]);

  function updateAnswer(id: string, value: string) {
    setAnswers((previous) => ({ ...previous, [id]: value }));
  }

  function handleContinue() {
    if (sectionIndex < sections.length - 1) {
      setSectionIndex((previous) => previous + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setShowReview(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleBack() {
    if (showReview) {
      setShowReview(false);
    } else if (sectionIndex > 0) {
      setSectionIndex((previous) => previous - 1);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit() {
    setSaveStatus("Submitting…");
    const { error } = await supabase.rpc("submit_planner_submission", {
      p_access_token: token,
      p_answers: answers
    });
    if (error) {
      setSaveStatus("We couldn't submit yet. Your saved answers are still here. Please try again.");
      return;
    }
    setSubmitted(true);
    setSaveStatus("Your questionnaire has been submitted. Thank you!");
  }

  if (loading) {
    return <main className="planner"><section className="form-card"><p className="save-status">Opening your secure questionnaire…</p></section></main>;
  }

  if (loadError) {
    return (
      <main className="planner">
        <header className="hero">
          <div className="brand-mark">SB</div>
          <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
          <h1>Private Project Questionnaire</h1>
        </header>
        <section className="form-card"><p>{loadError}</p></section>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="planner">
        <header className="hero">
          <div className="brand-mark">SB</div>
          <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
          <h1>Thank You.</h1>
          <p className="hero-description">Your answers have been securely submitted. We appreciate you taking the time to help shape the next chapter of Swan Brothers Outdoors.</p>
        </header>
        <section className="form-card"><p className="save-status">{saveStatus}</p></section>
      </main>
    );
  }

  return (
    <main className="planner">
      <header className="hero">
        <div className="brand-mark">SB</div>
        <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
        <h1>Let&apos;s Build Something Great.</h1>
        <p className="hero-description">A little about your business, your vision, and where you want to go. Your answers will help us plan a website that feels like Swan Brothers.</p>
        <div className="hero-line" />
      </header>

      <section className="form-card">
        <div className="progress-header">
          <span>{showReview ? "Final Review" : `SECTION ${sectionIndex + 1} OF ${sections.length}`}</span>
          <span>{progress}% complete</span>
        </div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>

        {!showReview ? (
          <>
            <div className="section-heading"><h2>{section.title}</h2><p>{section.subtitle}</p></div>
            <div className="questions">
              {section.questions.map((question, index) => (
                <div className="question" key={question.id}>
                  <label htmlFor={question.id}><span className="question-number">{String(index + 1).padStart(2, "0")}</span>{question.label}</label>
                  <textarea id={question.id} value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} rows={3} />
                  <span className="optional-label">Your answer</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="review">
            <div className="section-heading"><h2>Review Your Answers</h2><p>Take a look before sending your questionnaire.</p></div>
            {sections.map((item, index) => (
              <div className="review-section" key={item.title}>
                <div className="review-title"><h3>{item.title}</h3><button type="button" className="edit-button" onClick={() => { setSectionIndex(index); setShowReview(false); }}>Edit</button></div>
                {item.questions.map((question) => (
                  <div className="review-answer" key={question.id}><strong>{question.label}</strong><p>{answers[question.id] || "Not answered"}</p></div>
                ))}
              </div>
            ))}
            <p className="review-note">Your answers have been saved automatically. Submit when you're ready.</p>
          </div>
        )}

        <footer className="form-footer">
          <div>
            <div className="answer-count">{answeredQuestions} of {totalQuestions} questions answered</div>
            <p className="save-status" aria-live="polite">{saveStatus}</p>
          </div>
          <div className="form-actions">
            {(sectionIndex > 0 || showReview) && <button type="button" className="back-button" onClick={handleBack}>Back</button>}
            {!showReview ? (
              <button type="button" className="continue-button" onClick={handleContinue}>{sectionIndex === sections.length - 1 ? "Review Answers" : "Continue"}<span aria-hidden="true"> →</span></button>
            ) : (
              <button type="button" className="continue-button" onClick={handleSubmit}>Submit Questionnaire<span aria-hidden="true"> →</span></button>
            )}
          </div>
        </footer>
      </section>
      <p className="privacy-note">SWAN BROTHERS OUTDOORS · WEBSITE PLANNING</p>
    </main>
  );
}
