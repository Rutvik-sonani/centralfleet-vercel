"use client"

import { useState } from "react"

const faqs = [
  [
    "How do I request a quote?",
    "Use the quote panel at the top of this page — route, VIN and how to reach you. We come back with pricing as quickly as we can during business hours; complex or specialized moves take longer to price.",
  ],
  [
    "Can I move more than one vehicle at a time?",
    "Yes. Add every unit in the quote and we price the load together rather than as separate moves.",
  ],
  [
    "Can you pick up from an auction?",
    "Yes — auction purchases are a large part of what we move. Give us the lot number and the gate hours when you request the quote.",
  ],
  [
    "Where does Central Fleet provide service?",
    "Across all ten provinces. Tell us the two ends and we'll confirm what it costs and when it can go.",
  ],
  [
    "How does the customer portal work?",
    "Once you place your first order you receive login credentials by email. From then on your quotes, active transports and paperwork sit in one place instead of spread across email threads.",
  ],
  [
    "How do I check the status of a transport?",
    "Sign in to the portal and look it up — no phone call needed. You'll also get email notification at pickup and delivery.",
  ],
] as const

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id="faq">
      <div className="wrap faqwrap">
        <div className="shead" style={{ textAlign: "center", maxWidth: "none", marginBottom: 38 }}>
          <span className="kick">FAQ</span>
          <h2 style={{ fontSize: "clamp(27px,3.2vw,38px)" }}>Common questions</h2>
        </div>
        <div id="faqs">
          {faqs.map(([q, a], i) => {
            const isOpen = open === i
            return (
              <div className={`acc${isOpen ? " open" : ""}`} key={q}>
                <button
                  type="button"
                  id={`faq_q${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq_a${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  {q}
                  <span className="pm" aria-hidden="true" />
                </button>
                <div
                  className="accb"
                  id={`faq_a${i}`}
                  role="region"
                  aria-labelledby={`faq_q${i}`}
                  style={{ maxHeight: isOpen ? 240 : 0 }}
                >
                  <p>{a}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
