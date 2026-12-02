"use client";

import { useState } from "react";

const sections = [
  {
    title: "Your Business",
    subtitle: "Let's start with the big picture.",
    questions: [
      {
        id: "main_goal",
        label: "What is the most important goal for the new website?",
        type: "textarea",
        placeholder: "For example: sell more products, grow brand awareness, attract wholesale buyers..."
      },
      {
        id: "success",
        label: "What would make you say the new website is successful after 3 months?",
        type: "textarea",
        placeholder: "Tell us what you would like to see happen..."
      },
      {
        id: "ideal_customer",
        label: "Who is your ideal customer?",
        type: "textarea",
        placeholder: "Describe the people most likely to buy your products..."
      },
      {
        id: "top_products",
        label: "Which products are most important to sell?",
        type: "textarea",
        placeholder: "List your priority products..."
      }
    ]
  },
  {
    title: "Products & Shopping",
    subtitle: "Help us understand what you're selling.",
    questions: [
      {
        id: "new_products",
        label: "Are there any new products you plan to launch?",
        type: "textarea",
        placeholder: "Tell us about upcoming products..."
      },
      {
        id: "product_changes",
        label: "Are there products, sizes, or colors that should be added, removed, or changed?",
        type: "textarea",
        placeholder: "Describe any changes..."
      },
      {
        id: "inventory",
        label: "How do you currently manage inventory and sold-out products?",
        type: "textarea",
        placeholder: "Tell us how inventory is handled..."
      },
      {
        id: "promotions",
        label: "Would you like sales, bundles, or special pricing options?",
        type: "textarea",
        placeholder: "Describe any promotions you'd like..."
      }
    ]
  },
  {
    title: "Your Story & Content",
    subtitle: "Show customers what makes Swan Brothers different.",
    questions: [
      {
        id: "brand_story",
        label: "Would you like to share more about the brothers and the story behind the business?",
        type: "textarea",
        placeholder: "What should customers know about you?"
      },
      {
        id: "brand_message",
        label: "What does “Realism Without Sacrifice” mean to your business?",
        type: "textarea",
        placeholder: "Tell us what this message means to you..."
      },
      {
        id: "photos",
        label: "Do you have hunting, product, or lifestyle photos and videos you'd like featured?",
        type: "textarea",
        placeholder: "Describe what you have available..."
      },
      {
        id: "product_details",
        label: "What product specifications or demonstrations should we include for Hail Mary and Drifter?",
        type: "textarea",
        placeholder: "List details, features, or demonstrations..."
      },
      {
        id: "reviews",
        label: "Do you have customer reviews or testimonials we can use?",
        type: "textarea",
        placeholder: "Tell us where these can be found..."
      }
    ]
  },
  {
    title: "Customer Experience",
    subtitle: "Let's make shopping simple and clear.",
    questions: [
      {
        id: "shipping",
        label: "How are orders currently fulfilled and shipped?",
        type: "textarea",
        placeholder: "Who packs and ships orders?"
      },
      {
        id: "shipping_rates",
        label: "What shipping rates, delivery times, and destinations do you offer?",
        type: "textarea",
        placeholder: "Share any shipping details..."
      },
      {
        id: "returns",
        label: "What is your return or exchange policy?",
        type: "textarea",
        placeholder: "Describe your current policy..."
      },
      {
        id: "contact",
        label: "What contact information should customers see?",
        type: "textarea",
        placeholder: "Business email, phone number, contact preferences..."
      },
      {
        id: "support",
        label: "Who will respond to customer questions, and how quickly?",
        type: "textarea",
        placeholder: "Tell us who handles customer support..."
      }
    ]
  },
  {
    title: "Design & Next Steps",
    subtitle: "Let's bring the vision together.",
    questions: [
      {
        id: "design",
        label: "What look and feel do you envision for the new website?",
        type: "textarea",
        placeholder: "For example: dark colors, yellow and orange accents, rugged outdoor photography..."
      },
      {
        id: "logo",
        label: "Should we continue using the existing elk logo and branding?",
        type: "textarea",
        placeholder: "Tell us what you'd like to keep or change..."
      },
      {
        id: "social",
        label: "Which social media accounts and marketing tools should connect to the website?",
        type: "textarea",
        placeholder: "Instagram, Facebook, email newsletter, etc..."
      },
      {
        id: "platform",
        label: "Do you know which platform currently runs your website and online store?",
        type: "textarea",
        placeholder: "For example: Shopify, WordPress, or something else. It's okay if you're not sure."
      },
      {
        id: "access",
        label: "What kind of help would you like after the redesign?",
        type: "textarea",
        placeholder: "Ongoing maintenance, occasional updates, or a complete handoff..."
      },
      {
        id: "budget_timeline",
        label: "Do you have a preferred budget or timeline for this project?",
        type: "textarea",
        placeholder: "Share any goals or deadlines..."
      }
    ]
  }
];

export default function Home() {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showReview, setShowReview] = useState(false);

  const section = sections[sectionIndex];
  const totalQuestions = sections.reduce(
    (total, item) => total + item.questions.length,
    0
  );
  const answeredQuestions = Object.values(answers).filter(
    (answer) => answer.trim().length > 0
  ).length;
  const progress = Math.round(
    ((sectionIndex + 1) / sections.length) * 100
  );

  function updateAnswer(id: string, value: string) {
    setAnswers((previous) => ({
      ...previous,
      [id]: value
    }));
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
      return;
    }

    if (sectionIndex > 0) {
      setSectionIndex((previous) => previous - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <main className="planner">
      <header className="hero">
        <div className="brand-mark">SB</div>
        <p className="eyebrow">SWAN BROTHERS OUTDOORS</p>
        <h1>Let&apos;s Build Something Great.</h1>
        <p className="hero-description">
          A little about your business, your vision, and where you want to go.
          Your answers will help us plan a website that feels like Swan Brothers.
        </p>
        <div className="hero-line" />
      </header>

      <section className="form-card">
        <div className="progress-header">
          <span>{showReview ? "Final Review" : `SECTION ${sectionIndex + 1} OF ${sections.length}`}</span>
          <span>{progress}% complete</span>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {!showReview ? (
          <>
            <div className="section-heading">
              <h2>{section.title}</h2>
              <p>{section.subtitle}</p>
            </div>

            <div className="questions">
              {section.questions.map((question, index) => (
                <div className="question" key={question.id}>
                  <label htmlFor={question.id}>
                    <span className="question-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {question.label}
                  </label>
                  <textarea
                    id={question.id}
                    value={answers[question.id] || ""}
                    onChange={(event) =>
                      updateAnswer(question.id, event.target.value)
                    }
                    placeholder={question.placeholder}
                    rows={3}
                  />
                  <span className="optional-label">Your answer</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="review">
            <div className="section-heading">
              <h2>Review Your Answers</h2>
              <p>Take a look before sending your questionnaire.</p>
            </div>

            {sections.map((item, index) => (
              <div className="review-section" key={item.title}>
                <div className="review-title">
                  <h3>{item.title}</h3>
                  <button
                    type="button"
                    className="edit-button"
                    onClick={() => {
                      setSectionIndex(index);
                      setShowReview(false);
                    }}
                  >
                    Edit
                  </button>
                </div>
                {item.questions.map((question) => (
                  <div className="review-answer" key={question.id}>
                    <strong>{question.label}</strong>
                    <p>{answers[question.id] || "Not answered"}</p>
                  </div>
                ))}
              </div>
            ))}

            <p className="review-note">
              Your answers are not being submitted yet. We'll connect the secure
              save and submit process next.
            </p>
          </div>
        )}

        <footer className="form-footer">
          <div className="answer-count">
            {answeredQuestions} of {totalQuestions} questions answered
          </div>

          <div className="form-actions">
            {(sectionIndex > 0 || showReview) && (
              <button
                type="button"
                className="back-button"
                onClick={handleBack}
              >
                Back
              </button>
            )}

            {!showReview && (
              <button
                type="button"
                className="continue-button"
                onClick={handleContinue}
              >
                {sectionIndex === sections.length - 1
                  ? "Review Answers"
                  : "Continue"}
                <span aria-hidden="true"> →</span>
              </button>
            )}
          </div>
        </footer>
      </section>

      <p className="privacy-note">
        SWAN BROTHERS OUTDOORS · WEBSITE PLANNING
      </p>
    </main>
  );
}
