"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Search,
  HelpCircle,
  Phone,
  Mail,
  MessageCircle,
  Clock,
  FileText,
  Truck,
  CreditCard,
  Settings,
  Users,
  ChevronRight,
  ExternalLink
} from "lucide-react"

interface FAQItem {
  question: string
  answer: string
  category: string
}

interface SupportOption {
  icon: React.ReactNode
  title: string
  description: string
  action: string
  actionType: 'phone' | 'email' | 'chat' | 'external'
  contact?: string
}

const faqs: FAQItem[] = [
  {
    question: "How do I request a vehicle transport quote?",
    answer: "To request a quote, navigate to the 'Request Quote' page from your dashboard. Fill in your pickup and delivery locations, add vehicle details, and submit the form. You'll receive quotes from our carrier network within 24 hours.",
    category: "quotes"
  },
  {
    question: "How can I track my vehicle shipment?",
    answer: "Once your order is confirmed, you'll receive a tracking number via email. You can also view real-time updates in the 'Orders' section of your dashboard. Our carriers provide regular updates during transport.",
    category: "orders"
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers. Payment is typically required before vehicle pickup unless you have established credit terms with us.",
    category: "payments"
  },
  {
    question: "Can I modify my quote after submission?",
    answer: "You can request modifications to pending quotes by contacting our support team. Once a quote is accepted and converted to an order, changes may incur additional fees and require carrier approval.",
    category: "quotes"
  },
  {
    question: "How far in advance should I book vehicle transport?",
    answer: "We recommend booking at least 7-14 days in advance for optimal pricing and availability. For urgent shipments, we offer expedited services with 2-5 day booking windows.",
    category: "general"
  },
  {
    question: "What information do I need to provide for a quote?",
    answer: "You'll need pickup and delivery addresses, vehicle details (year, make, model, condition), preferred dates, and contact information. Additional details like vehicle modifications or special requirements help us provide more accurate quotes.",
    category: "quotes"
  },
  {
    question: "Are my vehicles insured during transport?",
    answer: "Yes, all our licensed carriers maintain comprehensive cargo insurance. Coverage details vary by carrier, and you can request specific insurance information when reviewing quotes.",
    category: "insurance"
  },
  {
    question: "How do I add multiple pickup or delivery addresses?",
    answer: "In your profile settings, you can save multiple addresses for quick selection during quote requests. This feature is perfect for dealerships or businesses with multiple locations.",
    category: "addresses"
  },
  {
    question: "What if my vehicle doesn't start (non-running)?",
    answer: "When requesting a quote, specify that your vehicle is non-running. This ensures carriers bring appropriate equipment for loading. Non-running vehicles typically cost 10-15% more to transport.",
    category: "vehicles"
  },
  {
    question: "Can I cancel or reschedule my order?",
    answer: "Cancellations and rescheduling depend on the order status. Orders can typically be cancelled up to 24 hours before pickup without penalty. Contact support for assistance with changes.",
    category: "orders"
  }
]

const supportOptions: SupportOption[] = [
  {
    icon: <Phone className="h-6 w-6" />,
    title: "24/7 Phone Support",
    description: "Speak directly with our transport specialists",
    action: "Call Now",
    actionType: "phone",
    contact: "(514) 556-3597"
  },
  {
    icon: <Mail className="h-6 w-6" />,
    title: "Email Support",
    description: "Get detailed help via email within 2-4 hours",
    action: "Send Email",
    actionType: "email",
    contact: "support@centralfleet.ca"
  },
  {
    icon: <MessageCircle className="h-6 w-6" />,
    title: "Live Chat",
    description: "Chat with our support team during business hours",
    action: "Start Chat",
    actionType: "chat"
  },
  {
    icon: <FileText className="h-6 w-6" />,
    title: "Documentation",
    description: "Browse our comprehensive user guides and tutorials",
    action: "View Docs",
    actionType: "external",
    contact: "https://docs.centralfleet.ca"
  }
]

const quickLinks = [
  { title: "Request a Quote", href: "/quote-request", icon: <Truck className="h-4 w-4" /> },
  { title: "View My Orders", href: "/orders", icon: <FileText className="h-4 w-4" /> },
  { title: "Payment Settings", href: "/profile", icon: <CreditCard className="h-4 w-4" /> },
  { title: "Account Settings", href: "/profile", icon: <Settings className="h-4 w-4" /> }
]

export default function HelpPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null)

  const categories = [
    { key: "all", label: "All Topics" },
    { key: "quotes", label: "Quotes" },
    { key: "orders", label: "Orders" },
    { key: "payments", label: "Payments" },
    { key: "vehicles", label: "Vehicles" },
    { key: "addresses", label: "Addresses" },
    { key: "insurance", label: "Insurance" },
    { key: "general", label: "General" }
  ]

  const filteredFAQs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || faq.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleSupportAction = (option: SupportOption) => {
    switch (option.actionType) {
      case 'phone':
        window.open(`tel:${option.contact}`, '_self')
        break
      case 'email':
        window.open(`mailto:${option.contact}?subject=Support Request`, '_self')
        break
      case 'chat':
        // Implement chat functionality
        alert('Live chat will be available soon!')
        break
      case 'external':
        window.open(option.contact, '_blank')
        break
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Help & Support</h1>
          <p className="text-muted-foreground">
            Find answers to common questions or get in touch with our support team
          </p>
        </div>

        {/* Support Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {supportOptions.map((option, index) => (
            <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    {option.icon}
                  </div>
                  <div>
                    <CardTitle className="text-sm font-medium">{option.title}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground mb-3">{option.description}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => handleSupportAction(option)}
                >
                  {option.action}
                  <ExternalLink className="h-3 w-3 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickLinks.map((link, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  className="justify-start h-auto py-3 px-4"
                  onClick={() => window.location.href = link.href}
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-1 bg-gray-100 rounded">
                      {link.icon}
                    </div>
                    <span className="text-sm">{link.title}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 ml-auto" />
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <Card>
          <CardHeader>
            <CardTitle>Frequently Asked Questions</CardTitle>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search frequently asked questions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <Badge
                    key={category.key}
                    variant={selectedCategory === category.key ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedCategory(category.key)}
                  >
                    {category.label}
                  </Badge>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredFAQs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <HelpCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No FAQ items found matching your search.</p>
                </div>
              ) : (
                filteredFAQs.map((faq, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardHeader 
                      className="cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
                    >
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-medium">{faq.question}</CardTitle>
                        <ChevronRight 
                          className={`h-4 w-4 transition-transform ${
                            expandedFAQ === index ? 'transform rotate-90' : ''
                          }`}
                        />
                      </div>
                    </CardHeader>
                    {expandedFAQ === index && (
                      <CardContent className="pt-0">
                        <p className="text-muted-foreground leading-relaxed">{faq.answer}</p>
                        <Badge variant="secondary" className="mt-3">
                          {categories.find(cat => cat.key === faq.category)?.label}
                        </Badge>
                      </CardContent>
                    )}
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Support Hours & Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-3">Business Hours</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monday - Friday</span>
                    <span>8:00 AM - 8:00 PM EST</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Saturday</span>
                    <span>9:00 AM - 6:00 PM EST</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sunday</span>
                    <span>10:00 AM - 4:00 PM EST</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 mt-3">
                    <span className="text-muted-foreground">Emergency Support</span>
                    <span className="font-semibold">24/7 Available</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-3">Contact Information</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">(514) 556-3597</p>
                      <p className="text-xs text-muted-foreground">Primary Support Line</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">support@centralfleet.ca</p>
                      <p className="text-xs text-muted-foreground">Email Support</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MessageCircle className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Live Chat</p>
                      <p className="text-xs text-muted-foreground">Available during business hours</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}