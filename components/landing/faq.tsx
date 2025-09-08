"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { ChevronDown, ChevronUp } from "lucide-react"

export function FAQ() {
  const [openItems, setOpenItems] = useState<number[]>([])

  const toggleItem = (index: number) => {
    setOpenItems((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]))
  }

  const faqs = [
    {
      category: "Customer Portal Access",
      questions: [
        {
          question: "How do I access my customer account?",
          answer:
            "Once you place your first order, you'll receive login credentials via email. You can access the portal at any time to track shipments, view quotes, and communicate with our team.",
        },
        {
          question: "Can I track multiple vehicles?",
          answer:
            "Yes, your customer portal displays all your active and completed shipments in one dashboard. You can easily switch between different orders and track their progress.",
        },
        {
          question: "How often are status updates provided?",
          answer:
            "Status updates are provided at key milestones: pickup confirmation, departure, transit updates, and delivery confirmation. You'll receive both email notifications and portal updates.",
        },
      ],
    },
    {
      category: "Tracking & Updates",
      questions: [
        {
          question: "How do I track my shipment progress?",
          answer:
            "Log into your customer portal to view detailed progress tracking. You'll see pickup confirmation, current location updates, and estimated delivery times.",
        },
        {
          question: "What happens if there are delays?",
          answer:
            "We proactively communicate any delays through the portal and email notifications. Our team will provide updated timelines and work to minimize any impact.",
        },
        {
          question: "How am I notified of delivery?",
          answer:
            "You'll receive immediate notification through the portal and email when your vehicle is delivered, including delivery confirmation photos and documentation.",
        },
      ],
    },
    {
      category: "Pricing & Quotes",
      questions: [
        {
          question: "How quickly will I receive my quote?",
          answer:
            "Most quotes are provided within 2-4 hours during business hours. Complex or specialized transport requests may take up to 24 hours.",
        },
        {
          question: "Are there any hidden fees?",
          answer:
            "No, our quotes include all standard fees. Any additional services or changes will be clearly communicated and approved before implementation.",
        },
      ],
    },
  ]

  let questionIndex = 0

  return (
    <section className="py-24 bg-gray-50/50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">Frequently Asked Questions</h2>
          <p className="text-base text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Get answers to common questions about our services
          </p>
        </div>

        <div className="space-y-12">
          {faqs.map((category, categoryIndex) => (
            <div key={categoryIndex}>
              <h3 className="text-lg font-bold text-gray-900 mb-8 text-center">{category.category}</h3>
              <div className="space-y-4">
                {category.questions.map((faq, faqIndex) => {
                  const currentIndex = questionIndex++
                  const isOpen = openItems.includes(currentIndex)

                  return (
                    <Card
                      key={faqIndex}
                      className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/60 shadow-sm hover:shadow-lg transition-all duration-300"
                    >
                      <CardContent className="p-0">
                        <button
                          onClick={() => toggleItem(currentIndex)}
                          className="w-full p-8 text-left flex items-center justify-between hover:bg-gray-50/50 transition-colors py-5 rounded"
                        >
                          <span className="font-semibold text-gray-900 text-sm pr-4">{faq.question}</span>
                          <div className="flex-shrink-0">
                            {isOpen ? (
                              <ChevronUp className="h-6 w-6 text-blue-600" />
                            ) : (
                              <ChevronDown className="h-6 w-6 text-gray-400" />
                            )}
                          </div>
                        </button>
                        {isOpen && (
                          <div className="px-8 pb-8">
                            <div className="border-t border-gray-100 pt-6">
                              <p className="text-gray-600 leading-relaxed text-sm">{faq.answer}</p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
