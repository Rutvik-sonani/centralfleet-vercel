"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, Search, ArrowRight } from "lucide-react"
import Link from "next/link"
import { Header } from "@/components/landing/header"

const faqData = {
  "General Transport": [
    {
      question: "How long does car transport typically take?",
      answer:
        "Transport times vary by distance and route. Typically, coast-to-coast shipments take 7-14 days, while regional transport takes 3-7 days. We provide estimated delivery windows when you book.",
    },
    {
      question: "Is my vehicle insured during transport?",
      answer:
        "Yes, all vehicles are covered by comprehensive carrier insurance during transport. We also recommend maintaining your personal auto insurance throughout the shipping process.",
    },
    {
      question: "Can I ship personal items in my car?",
      answer:
        "You can leave up to 100 lbs of personal items in the trunk or cargo area. Items must be secured and cannot be visible through windows. Valuable items should be removed.",
    },
    {
      question: "What preparation is needed before shipping?",
      answer:
        "Remove personal items, ensure the fuel tank is 1/4 full or less, disable alarms, and document any existing damage with photos. We'll provide a complete preparation checklist.",
    },
    {
      question: "Do you offer enclosed transport?",
      answer:
        "Yes, we offer both open and enclosed transport options. Enclosed transport provides additional protection and is recommended for luxury, classic, or high-value vehicles.",
    },
  ],
  "Pricing & Payment": [
    {
      question: "How is transport pricing calculated?",
      answer:
        "Pricing is based on distance, vehicle size, transport type (open/enclosed), seasonal demand, and pickup/delivery locations. Our quote system provides transparent, all-inclusive pricing.",
    },
    {
      question: "Are there any hidden fees?",
      answer:
        "No hidden fees. Our quotes include all standard services. Additional charges only apply for special requests like expedited service or remote location pickups, which are clearly disclosed.",
    },
    {
      question: "When do I pay for transport services?",
      answer:
        "A small deposit secures your booking, with the balance due upon delivery. We accept various payment methods including credit cards, bank transfers, and certified checks.",
    },
    {
      question: "Can I get a discount for multiple vehicles?",
      answer:
        "Yes, we offer volume discounts for multiple vehicle shipments. Dealerships and fleet customers receive special pricing tiers based on annual volume.",
    },
    {
      question: "What if I need to cancel my booking?",
      answer:
        "Cancellations made 48+ hours before pickup receive full refund of deposits. Cancellations within 48 hours may incur a processing fee. See our terms for complete details.",
    },
  ],
  "Customer Portal": [
    {
      question: "How do I access the customer portal?",
      answer:
        "You'll receive portal login credentials via email after your first booking. The portal provides real-time tracking, document access, and communication tools.",
    },
    {
      question: "What can I do in the customer portal?",
      answer:
        "Track shipments in real-time, view and download invoices, access transport documents, communicate with your transport coordinator, and manage your account preferences.",
    },
    {
      question: "Can I track multiple vehicles at once?",
      answer:
        "Yes, the portal dashboard shows all your active shipments with individual tracking for each vehicle. You can filter by status, date, or destination.",
    },
    {
      question: "Do I get notifications about my shipment?",
      answer:
        "Yes, you'll receive automated updates via email and SMS for pickup confirmation, transit updates, and delivery scheduling. Notification preferences are customizable.",
    },
  ],
  "Tracking & Support": [
    {
      question: "How often do I receive tracking updates?",
      answer:
        "You'll receive updates at key milestones: pickup confirmation, departure, transit checkpoints, and delivery scheduling. Real-time GPS tracking is available in your portal.",
    },
    {
      question: "What if there's a delay in transport?",
      answer:
        "We proactively communicate any delays and provide updated delivery estimates. Our customer service team works to minimize delays and keep you informed throughout.",
    },
    {
      question: "Can I change my delivery address?",
      answer:
        "Address changes are possible before pickup and sometimes during transit, depending on the route. Additional fees may apply for significant route changes.",
    },
    {
      question: "What happens if my car is damaged during transport?",
      answer:
        "Document any damage immediately upon delivery. Our claims team will guide you through the insurance process and work to resolve issues quickly and fairly.",
    },
    {
      question: "Is customer support available 24/7?",
      answer:
        "Yes, our emergency support line is available 24/7 for urgent issues. Regular customer service operates Monday-Friday 8 AM - 6 PM EST with extended hours during peak seasons.",
    },
  ],
}

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [openSections, setOpenSections] = useState<string[]>(["General Transport"])

  const toggleSection = (section: string) => {
    setOpenSections((prev) => (prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]))
  }

  const filteredFAQs = Object.entries(faqData).reduce(
    (acc, [category, faqs]) => {
      if (!searchQuery) return { ...acc, [category]: faqs }

      const filtered = faqs.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase()),
      )

      if (filtered.length > 0) {
        acc[category] = filtered
      }

      return acc
    },
    {} as typeof faqData,
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Find answers to common questions about our auto transport services.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <Input
            type="text"
            placeholder="Search FAQs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 py-3 text-lg"
          />
        </div>

        {/* FAQ Categories */}
        <div className="space-y-6">
          {Object.entries(filteredFAQs).map(([category, faqs]) => (
            <Card key={category}>
              <Collapsible open={openSections.includes(category)} onOpenChange={() => toggleSection(category)}>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl">{category}</CardTitle>
                      <ChevronDown
                        className={`h-5 w-5 transition-transform ${
                          openSections.includes(category) ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <div className="space-y-6">
                      {faqs.map((faq, index) => (
                        <div key={index} className="border-l-4 border-blue-200 pl-4">
                          <h3 className="font-semibold text-gray-900 mb-2">{faq.question}</h3>
                          <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <Card className="mt-12 p-8 text-center bg-blue-50 border-blue-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Didn't find what you're looking for?</h2>
          <p className="text-gray-600 mb-6">Our customer support team is here to help with any questions.</p>
          <Link href="/contact">
            <Button className="btn-primary">
              Contact Support
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  )
}
