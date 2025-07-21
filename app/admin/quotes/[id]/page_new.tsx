"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import AdminLayout from "@/components/layout/admin-layout"
import { useToast } from "@/hooks/use-toast"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Plus,
  MessageCircle,
  Download,
  Package,
  Upload,
  FileText,
  Phone,
  Mail,
  Map,
  Search,
  Send,
  Users,
  User,
  Calendar,
  Star,
  X,
  Edit,
  Share,
} from "lucide-react"

interface Quote {
  id: string
  customer: {
    id: string
    name: string
    contact: string
    phone: string
    email: string
  }
  route: {
    from: string
    to: string
    distance: string
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin: string
    condition: string
    transportType: string
  }>
  pricing?: {
    pricePerVehicle: number
    totalPrice: number
    validUntil: string
    margin: number
    carrierCost: number
  }
  status:
    | "new_request"
    | "sourcing_rates"
    | "ready_for_review"
    | "sent_to_customer"
    | "quote_accepted"
    | "quote_rejected"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  assignedVA: string
  priority: "low" | "medium" | "high" | "urgent"
  specialRequirements?: string[]
}

// Enhanced sample data with FIXED statuses to match quote list
const sampleQuoteData: Record<string, Quote> = {
  "QT-2025-001234": {
    id: "QT-2025-001234",
    customer: {
      id: "CUST-001",
      name: "Premium Auto Dealership",
      contact: "John Smith",
      phone: "(416) 555-0123",
      email: "john@premiumauto.com",
    },
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      distance: "4,400 km",
      pickup: {
        address: "123 Main St, Toronto, ON M5V 3A8",
        date: "2025-01-15",
        contact: "John Smith",
        phone: "(416) 555-0123",
      },
      delivery: {
        address: "456 Oak Ave, Vancouver, BC V6B 1A1",
        date: "2025-01-20",
        contact: "Jane Doe",
        phone: "(604) 555-0456",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "BMW",
        model: "X5",
        vin: "5UXCR6C0XL9123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    status: "new_request",
    statusLabel: "New Request",
    requestDate: "2025-01-10",
    assignedVA: "Maria Rodriguez",
    priority: "high",
    specialRequirements: ["Enclosed Transport", "Door-to-Door", "Insurance Required"],
  },
  "QT-2025-001236": {
    id: "QT-2025-001236",
    customer: {
      id: "CUST-003",
      name: "Premium Auto Group",
      contact: "Mike Johnson",
      phone: "(902) 555-0555",
      email: "mike@premiumauto.com",
    },
    route: {
      from: "Halifax, NS",
      to: "Winnipeg, MB",
      distance: "2,800 km",
      pickup: {
        address: "555 Spring Garden Rd, Halifax, NS B3J 3R4",
        date: "2025-01-12",
        contact: "Mike Johnson",
        phone: "(902) 555-0555",
      },
      delivery: {
        address: "888 Portage Ave, Winnipeg, MB R3G 0P1",
        date: "2025-01-18",
        contact: "Lisa Chen",
        phone: "(204) 555-0888",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2023",
        make: "Ford",
        model: "F-150",
        vin: "1FTFW1E50NFA12345",
        condition: "running",
        transportType: "open",
      },
    ],
    pricing: {
      pricePerVehicle: 1650,
      totalPrice: 1650,
      validUntil: "2025-01-15",
      margin: 18,
      carrierCost: 1353,
    },
    status: "sent_to_customer",
    statusLabel: "Awaiting Response",
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    assignedVA: "Sarah Johnson",
    priority: "low",
    specialRequirements: ["Standard Transport"],
  },
  "QT-2025-001237": {
    id: "QT-2025-001237",
    customer: {
      id: "CUST-004",
      name: "Elite Auto Sales",
      contact: "Robert Chen",
      phone: "(604) 555-0777",
      email: "robert@eliteauto.com",
    },
    route: {
      from: "Vancouver, BC",
      to: "Toronto, ON",
      distance: "4,400 km",
      pickup: {
        address: "777 Granville St, Vancouver, BC V6Z 1G3",
        date: "2025-01-14",
        contact: "Robert Chen",
        phone: "(604) 555-0777",
      },
      delivery: {
        address: "999 Bay St, Toronto, ON M5S 3A9",
        date: "2025-01-19",
        contact: "Jennifer Liu",
        phone: "(416) 555-0999",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "Mercedes-Benz",
        model: "S-Class",
        vin: "WDDUG8CB0LA123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 2250,
      totalPrice: 2250,
      validUntil: "2025-01-14",
      margin: 28,
      carrierCost: 1620,
    },
    status: "quote_accepted",
    statusLabel: "Accepted",
    requestDate: "2025-01-07",
    responseDate: "2025-01-08",
    acceptedDate: "2025-01-09",
    assignedVA: "Maria Rodriguez",
    priority: "high",
    specialRequirements: ["Enclosed Transport", "White Glove Service"],
  },
}

export default function AdminQuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.id as string
  const { toast } = useToast()
  
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const quoteData = sampleQuoteData[quoteId]
      setQuote(quoteData || null)
      setIsLoading(false)
    }

    fetchQuote()
  }, [quoteId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new_request":
        return "bg-blue-100 text-blue-800"
      case "sourcing_rates":
        return "bg-orange-100 text-orange-800"
      case "ready_for_review":
        return "bg-purple-100 text-purple-800"
      case "sent_to_customer":
        return "bg-yellow-100 text-yellow-800"
      case "quote_accepted":
        return "bg-green-100 text-green-800"
      case "quote_rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800"
      case "high":
        return "bg-orange-100 text-orange-800"
      case "medium":
        return "bg-blue-100 text-blue-800"
      case "low":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleBack = () => {
    router.push("/admin/quotes")
  }

  const getProgressSteps = (status: string) => {
    const steps = [
      {
        id: "new_request",
        label: "New Request",
        completed: true,
        date: quote.requestDate,
        current: status === "new_request",
      },
      {
        id: "sourcing_rates",
        label: "Sourcing Rates",
        completed: !["new_request"].includes(status),
        date: !["new_request"].includes(status) ? quote.requestDate : null,
        current: status === "sourcing_rates",
      },
      {
        id: "ready_for_review",
        label: "Ready for Review",
        completed: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected"].includes(status),
        date: ["ready_for_review", "sent_to_customer", "quote_accepted", "quote_rejected"].includes(status)
          ? quote.responseDate
          : null,
        current: status === "ready_for_review",
      },
      {
        id: "sent_to_customer",
        label: "Sent to Customer",
        completed: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status),
        date: ["sent_to_customer", "quote_accepted", "quote_rejected"].includes(status) ? quote.responseDate : null,
        current: status === "sent_to_customer",
      },
    ]

    if (status === "quote_accepted") {
      steps.push({
        id: "quote_accepted",
        label: "Quote Accepted",
        completed: true,
        date: quote.acceptedDate,
        current: true,
      })
    } else if (status === "quote_rejected") {
      steps.push({
        id: "quote_rejected",
        label: "Quote Declined",
        completed: true,
        date: quote.rejectedDate,
        current: true,
      })
    }

    return steps
  }

  if (isLoading) {
    return (
      <AdminLayout currentPage="quotes">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-48 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!quote) {
    return (
      <AdminLayout currentPage="quotes">
        <div className="space-y-6">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Quote Not Found</h1>
            <p className="text-gray-600 mb-6">The quote you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quotes
            </Button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                <Badge className={`${getStatusColor(quote.status)} text-sm px-3 py-1`}>{quote.statusLabel}</Badge>
                <Badge className={`${getPriorityColor(quote.priority)} text-xs px-2 py-1`}>
                  {quote?.priority?.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span
                    className="hover:text-blue-600 cursor-pointer"
                    onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
                  >
                    {quote.customer.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  <span>VA: {quote.assignedVA}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>Created: {quote.requestDate}</span>
                </div>
              </div>

              <p className="text-lg text-gray-700">
                {quote.vehicles.length === 1
                  ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                  : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
                <span className="text-gray-500 mx-2">•</span>
                <span className="text-gray-600">
                  {quote.route.from} → {quote.route.to}
                </span>
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="rate-sourcing">Rate Sourcing</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Progress Timeline */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quote Progress</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {getProgressSteps(quote.status).map((step, index, steps) => (
                        <div key={step.id} className="flex items-start">
                          <div className="flex flex-col items-center mr-4">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                                step.completed
                                  ? step.current
                                    ? "bg-blue-600 border-blue-600 text-white"
                                    : "bg-green-600 border-green-600 text-white"
                                  : "bg-white border-gray-300 text-gray-400"
                              }`}
                            >
                              {step.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                            </div>
                            {index < steps.length - 1 && (
                              <div
                                className={`w-0.5 h-8 mt-2 ${steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"}`}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <p
                              className={`text-sm font-medium ${
                                step.completed ? (step.current ? "text-blue-600" : "text-gray-900") : "text-gray-400"
                              }`}
                            >
                              {step.label}
                            </p>
                            {step.date && <p className="text-xs text-gray-500 mt-1">{step.date}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <Package className="h-5 w-5 mr-2" />
                      Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">VIN</p>
                        <p className="text-sm text-gray-900 font-mono">{quote.vehicles[0]?.vin}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Condition</p>
                        <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.condition}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Transport Type</p>
                        <p className="text-sm text-gray-900 capitalize">{quote.vehicles[0]?.transportType}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Route Information */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg">
                        <MapPin className="h-5 w-5 mr-2" />
                        Route Information
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {quote.route.distance}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="border-l-4 border-green-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                      <p className="text-sm text-gray-600 mb-2">{quote.route.pickup.address}</p>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2" />
                          Pickup Date: {quote.route.pickup.date}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact: {quote.route.pickup.contact} - {quote.route.pickup.phone}
                        </div>
                      </div>
                    </div>

                    <div className="border-l-4 border-blue-500 pl-4">
                      <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                      <p className="text-sm text-gray-600 mb-2">{quote.route.delivery.address}</p>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2" />
                          Delivery Date: {quote.route.delivery.date}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Special Requirements */}
                {quote.specialRequirements && quote.specialRequirements.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Special Requirements</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {quote.specialRequirements.map((requirement, index) => (
                          <Badge key={index} variant="outline" className="text-sm">
                            {requirement}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Quote Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <DollarSign className="h-5 w-5 mr-2" />
                      Quote Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {quote.status === "new_request" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">Ready to Begin</span>
                        </div>
                        <p className="text-sm text-orange-700">Use 'Rate Sourcing' tab to request carrier quotes</p>
                      </div>
                    ) : quote.pricing ? (
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Customer Price</p>
                          <p className="text-2xl font-bold text-gray-900">
                            ${quote.pricing.totalPrice.toLocaleString()}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-500">Carrier Cost</p>
                            <p className="text-gray-900">${quote.pricing.carrierCost.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Margin</p>
                            <p className="text-green-600 font-semibold">{quote.pricing.margin}%</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Valid Until</p>
                          <p className="text-sm text-gray-900">{quote.pricing.validUntil}</p>
                        </div>

                        {quote.status === "sent_to_customer" && (
                          <div className="pt-4 border-t border-gray-200 space-y-2">
                            <Button
                              onClick={() => {
                                toast({
                                  title: "Quote Accepted",
                                  description: "Quote accepted on customer's behalf. Converting to order...",
                                })
                              }}
                              className="w-full bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Accept Quote
                            </Button>
                            <Button
                              onClick={() => {
                                const reason = prompt("Reason for declining:")
                                if (reason) {
                                  toast({
                                    title: "Quote Declined",
                                    description: `Quote declined on customer's behalf. Reason: ${reason}`,
                                  })
                                }
                              }}
                              variant="destructive"
                              className="w-full"
                            >
                              <X className="h-4 w-4 mr-2" />
                              Decline Quote
                            </Button>
                          </div>
                        )}

                        {quote.status === "quote_accepted" && (
                          <div className="pt-4 border-t border-gray-200">
                            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                              <div className="flex items-center gap-2 mb-2">
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                <span className="text-sm font-medium text-green-900">Quote Accepted</span>
                              </div>
                              <p className="text-sm text-green-700">
                                Accepted on {quote.acceptedDate}. Ready to convert to order.
                              </p>
                            </div>
                            <Button
                              onClick={() => {
                                toast({
                                  title: "Converting to Order",
                                  description: "Converting quote to order...",
                                })
                                router.push("/admin/orders")
                              }}
                              className="w-full bg-blue-600 hover:bg-blue-700"
                            >
                              <Package className="h-4 w-4 mr-2" />
                              Convert to Order
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">Quote amount pending</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <User className="h-5 w-5 mr-2" />
                      Customer Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Company</p>
                      <p
                        className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                        onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
                      >
                        {quote.customer.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Primary Contact</p>
                      <p className="text-sm text-gray-900">{quote.customer.contact}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        <a href={`tel:${quote.customer.phone}`} className="hover:text-blue-600">
                          {quote.customer.phone}
                        </a>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        <a href={`mailto:${quote.customer.email}`} className="hover:text-blue-600">
                          {quote.customer.email}
                        </a>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full bg-transparent"
                        onClick={() => router.push(`/admin/customers/${quote.customer.id}`)}
                      >
                        View Customer Profile
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Send Message
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <Download className="h-4 w-4 mr-2" />
                      Download Quote PDF
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                      <Share className="h-4 w-4 mr-2" />
                      Share Quote
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rate-sourcing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Rate Sourcing & Carrier Directory</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">Rate sourcing functionality</p>
                  <p className="text-sm text-gray-400">
                    Carrier directory and quote management will appear here
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="communication" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Communication History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">No communications yet</p>
                  <p className="text-sm text-gray-400">All emails, calls, and messages will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Documents & Files</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">No documents uploaded</p>
                  <p className="text-sm text-gray-400">
                    Upload contracts, photos, or other files related to this quote
                  </p>
                  <Button variant="outline" className="mt-4 bg-transparent">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  )
}