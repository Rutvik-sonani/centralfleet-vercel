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
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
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
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [showManualQuoteModal, setShowManualQuoteModal] = useState(false)

  // Sample carrier quotes data
  const carrierQuotes = [
    {
      id: "CAR-001",
      name: "Elite Auto Transport",
      quote: 1620,
      margin: 25,
      customerPrice: 2025,
      estimatedDays: 5,
      selected: false
    },
    {
      id: "CAR-002", 
      name: "TransCanada Logistics",
      quote: 1750,
      margin: 22,
      customerPrice: 2244,
      estimatedDays: 6,
      selected: false
    },
    {
      id: "CAR-003",
      name: "Premium Vehicle Services",
      quote: 1580,
      margin: 27,
      customerPrice: 2167,
      estimatedDays: 4,
      selected: false
    }
  ]

  const handleCarrierSelection = (carrierId: string) => {
    setSelectedCarriers(prev => 
      prev.includes(carrierId) 
        ? prev.filter(id => id !== carrierId)
        : [...prev, carrierId]
    )
  }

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
                  {quote.priority.toUpperCase()}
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
          <div className="border-b border-gray-200">
            <TabsList className="grid w-full grid-cols-4 lg:w-fit lg:flex bg-transparent border-0 h-auto p-0">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-700 border-b-2 border-transparent rounded-none px-6 py-3 font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 transition-all"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger 
                value="rate-sourcing" 
                className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-700 border-b-2 border-transparent rounded-none px-6 py-3 font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 transition-all"
              >
                Rate Sourcing
              </TabsTrigger>
              <TabsTrigger 
                value="communication" 
                className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-700 border-b-2 border-transparent rounded-none px-6 py-3 font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 transition-all"
              >
                Communication
              </TabsTrigger>
              <TabsTrigger 
                value="documents" 
                className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-700 border-b-2 border-transparent rounded-none px-6 py-3 font-medium text-gray-600 hover:text-gray-900 hover:border-gray-300 transition-all"
              >
                Documents
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Enhanced Progress Timeline */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-semibold text-gray-900">Quote Progress</CardTitle>
                      <Badge 
                        variant="outline" 
                        className={`${getStatusColor(quote.status)} border-0 font-medium`}
                      >
                        {quote.statusLabel}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="relative">
                      {/* Progress Bar Background */}
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                      
                      <div className="space-y-6">
                        {getProgressSteps(quote.status).map((step, index, steps) => (
                          <div key={step.id} className="flex items-start group relative">
                            {/* Step Circle */}
                            <div className="flex flex-col items-center mr-6 relative z-10">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                                  step.completed
                                    ? step.current
                                      ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200"
                                      : "bg-green-600 border-green-600 text-white"
                                    : "bg-white border-gray-300 text-gray-400 group-hover:border-gray-400"
                                }`}
                              >
                                {step.completed ? (
                                  step.current ? (
                                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                  ) : (
                                    <CheckCircle className="h-4 w-4" />
                                  )
                                ) : (
                                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                )}
                              </div>
                              
                              {/* Progress Line */}
                              {index < steps.length - 1 && (
                                <div
                                  className={`w-0.5 h-6 mt-2 transition-colors duration-300 ${
                                    steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"
                                  }`}
                                />
                              )}
                            </div>

                            {/* Step Content */}
                            <div className="flex-1 min-w-0 pb-6 group-hover:bg-gray-50 rounded-lg p-2 -ml-2 transition-colors duration-200">
                              <div className="flex items-center justify-between mb-1">
                                <p
                                  className={`text-sm font-medium transition-colors duration-200 ${
                                    step.completed 
                                      ? step.current 
                                        ? "text-blue-700" 
                                        : "text-gray-900" 
                                      : "text-gray-500"
                                  }`}
                                >
                                  {step.label}
                                </p>
                                {step.completed && (
                                  <div className="flex items-center">
                                    <div className={`w-2 h-2 rounded-full mr-2 ${
                                      step.current ? "bg-blue-600" : "bg-green-600"
                                    }`}></div>
                                    <span className={`text-xs font-medium ${
                                      step.current ? "text-blue-600" : "text-green-600"
                                    }`}>
                                      {step.current ? "Current" : "Complete"}
                                    </span>
                                  </div>
                                )}
                              </div>
                              
                              {step.date && (
                                <div className="flex items-center text-xs text-gray-500">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  <span>{step.date}</span>
                                </div>
                              )}
                              
                              {step.current && (
                                <div className="mt-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-md">
                                  <p className="text-xs text-blue-700 font-medium">
                                    {step.id === "new_request" && "Awaiting rate sourcing to begin"}
                                    {step.id === "sourcing_rates" && "Requesting quotes from carrier network"}
                                    {step.id === "ready_for_review" && "Quote ready for admin review"}
                                    {step.id === "sent_to_customer" && "Awaiting customer response"}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Status Summary */}
                      <div className="mt-6 pt-4 border-t border-gray-100">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center text-gray-600">
                            <Clock className="h-4 w-4 mr-1" />
                            <span>
                              {getProgressSteps(quote.status).filter(s => s.completed).length} of{" "}
                              {getProgressSteps(quote.status).length} steps completed
                            </span>
                          </div>
                          <div className="text-gray-500">
                            {quote.status === "quote_accepted" ? (
                              <span className="text-green-600 font-medium">✓ Quote Accepted</span>
                            ) : quote.status === "quote_rejected" ? (
                              <span className="text-red-600 font-medium">✗ Quote Declined</span>
                            ) : (
                              `Est. ${Math.ceil(Math.random() * 3 + 1)} days remaining`
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Enhanced Vehicle Information */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg font-semibold text-gray-900">
                        <Package className="h-5 w-5 mr-2 text-blue-600" />
                        Vehicle Information
                      </CardTitle>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                        {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    {/* Main Vehicle Display */}
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-lg font-semibold text-gray-900">
                          {quote.vehicles[0]?.year} {quote.vehicles[0]?.make} {quote.vehicles[0]?.model}
                        </h4>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              quote.vehicles[0]?.transportType === 'enclosed' 
                                ? 'bg-purple-50 text-purple-700 border-purple-200' 
                                : 'bg-green-50 text-green-700 border-green-200'
                            }`}
                          >
                            {quote.vehicles[0]?.transportType}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              quote.vehicles[0]?.condition === 'running' 
                                ? 'bg-green-50 text-green-700 border-green-200' 
                                : 'bg-orange-50 text-orange-700 border-orange-200'
                            }`}
                          >
                            {quote.vehicles[0]?.condition}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center">
                          <span className="font-medium text-gray-500 w-16">VIN:</span>
                          <span className="font-mono text-gray-900">{quote.vehicles[0]?.vin}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="font-medium text-gray-500 w-20">Type:</span>
                          <span className="text-gray-900 capitalize">{quote.vehicles[0]?.transportType} transport</span>
                        </div>
                      </div>
                    </div>

                    {/* Vehicle Details Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Year</p>
                        <p className="text-lg font-bold text-gray-900 mt-1">{quote.vehicles[0]?.year}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Make</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{quote.vehicles[0]?.make}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Model</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{quote.vehicles[0]?.model}</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Status</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1 capitalize">{quote.vehicles[0]?.condition}</p>
                      </div>
                    </div>

                    {quote.vehicles.length > 1 && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full bg-transparent text-gray-600 hover:text-gray-900"
                        >
                          View All {quote.vehicles.length} Vehicles
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enhanced Route Information */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-lg font-semibold text-gray-900">
                        <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                        Route Information
                      </CardTitle>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 font-medium">
                        {quote.route.distance}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-6">
                    {/* Route Overview */}
                    <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>Origin</span>
                        <span className="text-gray-400">→</span>
                        <span>Destination</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-left">
                          <p className="font-semibold text-gray-900">{quote.route.from}</p>
                        </div>
                        <div className="mx-4 flex items-center">
                          <div className="w-8 h-0.5 bg-gradient-to-r from-blue-400 to-green-400"></div>
                          <div className="w-2 h-2 bg-blue-600 rounded-full mx-1"></div>
                          <div className="w-8 h-0.5 bg-gradient-to-r from-blue-400 to-green-400"></div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{quote.route.to}</p>
                        </div>
                      </div>
                    </div>

                    {/* Pickup Details */}
                    <div className="relative">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-sm font-semibold text-gray-900">Pickup Location</h4>
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                              Origin
                            </Badge>
                          </div>
                          <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                            <p className="text-sm text-gray-900 font-medium mb-2">{quote.route.pickup.address}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                              <div className="flex items-center">
                                <Calendar className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.date}</span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.phone}</span>
                              </div>
                              <div className="flex items-center sm:col-span-2">
                                <User className="h-3 w-3 mr-1" />
                                <span>{quote.route.pickup.contact}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Connecting Line */}
                    <div className="flex justify-start ml-4">
                      <div className="w-0.5 h-8 bg-gradient-to-b from-green-300 to-blue-300"></div>
                    </div>

                    {/* Delivery Details */}
                    <div className="relative">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-sm font-semibold text-gray-900">Delivery Location</h4>
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                              Destination
                            </Badge>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                            <p className="text-sm text-gray-900 font-medium mb-2">{quote.route.delivery.address}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                              <div className="flex items-center">
                                <Calendar className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.date}</span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.phone}</span>
                              </div>
                              <div className="flex items-center sm:col-span-2">
                                <User className="h-3 w-3 mr-1" />
                                <span>{quote.route.delivery.contact}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Route Summary */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center text-gray-600">
                          <Map className="h-4 w-4 mr-1" />
                          <span>Estimated transit time: 5-7 days</span>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-transparent text-gray-600 hover:text-gray-900"
                        >
                          View Map
                        </Button>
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
            {/* Rate Sourcing Header */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Rate Sourcing & Carrier Management</h2>
                  <p className="text-gray-600 mt-1">Find and compare quotes from verified carriers</p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="bg-transparent">
                    <Search className="h-4 w-4 mr-2" />
                    Auto-Match Carriers
                  </Button>
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => setShowManualQuoteModal(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Manual Quote Entry
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Carrier Search & Filters */}
              <div className="lg:col-span-2 space-y-6">
                {/* Search & Filters */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Carrier Directory</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search carriers by name, DOT, MC number..."
                        className="pl-10"
                      />
                    </div>

                    {/* Filter Buttons */}
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="cursor-pointer hover:bg-blue-50 bg-blue-50 text-blue-700 border-blue-200">
                        All Carriers (247)
                      </Badge>
                      <Badge variant="outline" className="cursor-pointer hover:bg-gray-50">
                        Preferred (12)
                      </Badge>
                      <Badge variant="outline" className="cursor-pointer hover:bg-gray-50">
                        Available Now (89)
                      </Badge>
                      <Badge variant="outline" className="cursor-pointer hover:bg-gray-50">
                        Top Rated (45)
                      </Badge>
                      <Badge variant="outline" className="cursor-pointer hover:bg-gray-50">
                        Enclosed Transport (67)
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                {/* Carrier Results */}
                <div className="space-y-3">
                  {[
                    {
                      id: "CAR-001",
                      name: "Elite Auto Transport",
                      dotNumber: "DOT-123456",
                      mcNumber: "MC-789012",
                      rating: 4.8,
                      loads: 1247,
                      quote: 1620,
                      availability: "Available",
                      specialties: ["Enclosed Transport", "Luxury Vehicles"],
                      location: "Toronto, ON",
                      preferred: true
                    },
                    {
                      id: "CAR-002", 
                      name: "TransCanada Logistics",
                      dotNumber: "DOT-654321",
                      mcNumber: "MC-210987",
                      rating: 4.6,
                      loads: 892,
                      quote: 1750,
                      availability: "Available",
                      specialties: ["Long Distance", "Cross-Border"],
                      location: "Calgary, AB",
                      preferred: false
                    },
                    {
                      id: "CAR-003",
                      name: "Premium Vehicle Services",
                      dotNumber: "DOT-789123",
                      mcNumber: "MC-456789",
                      rating: 4.9,
                      loads: 2156,
                      quote: 1580,
                      availability: "Busy",
                      specialties: ["White Glove", "High Value"],
                      location: "Vancouver, BC",
                      preferred: true
                    }
                  ].map((carrier) => (
                    <Card key={carrier.id} className="border border-gray-200 hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="text-lg font-semibold text-gray-900">{carrier.name}</h4>
                              {carrier.preferred && (
                                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
                                  <Star className="h-3 w-3 mr-1" />
                                  Preferred
                                </Badge>
                              )}
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${
                                  carrier.availability === 'Available' 
                                    ? 'bg-green-50 text-green-700 border-green-200' 
                                    : 'bg-orange-50 text-orange-700 border-orange-200'
                                }`}
                              >
                                {carrier.availability}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-3">
                              <div>
                                <span className="text-gray-500">DOT:</span>
                                <span className="ml-1 font-mono">{carrier.dotNumber}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">MC:</span>
                                <span className="ml-1 font-mono">{carrier.mcNumber}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Rating:</span>
                                <span className="ml-1 font-medium">{carrier.rating}/5.0</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Loads:</span>
                                <span className="ml-1 font-medium">{carrier.loads}</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="text-sm text-gray-600">
                                  <MapPin className="h-4 w-4 inline mr-1" />
                                  {carrier.location}
                                </div>
                                <div className="flex gap-1">
                                  {carrier.specialties.map((specialty, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {specialty}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="text-right ml-4">
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 mb-1">Quote</p>
                              <p className="text-2xl font-bold text-gray-900">
                                ${carrier.quote.toLocaleString()}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" className="bg-transparent">
                                <MessageCircle className="h-4 w-4 mr-1" />
                                Contact
                              </Button>
                              <Button 
                                size="sm" 
                                className={
                                  selectedCarriers.includes(carrier.id)
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-blue-600 hover:bg-blue-700"
                                }
                                onClick={() => handleCarrierSelection(carrier.id)}
                              >
                                {selectedCarriers.includes(carrier.id) ? (
                                  <>
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Selected
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-4 w-4 mr-1" />
                                    Select
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Load More */}
                <div className="text-center">
                  <Button variant="outline" className="bg-transparent">
                    Load More Carriers
                  </Button>
                </div>
              </div>

              {/* Right Column - Quote Comparison */}
              <div className="space-y-6">
                {/* Current Quote Status */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Quote Status</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {quote.status === "new_request" ? (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-900">Ready to Source</span>
                        </div>
                        <p className="text-sm text-orange-700 mb-3">
                          Select carriers to request quotes from or enter manual quotes
                        </p>
                        <Button size="sm" className="w-full bg-orange-600 hover:bg-orange-700">
                          Start Rate Sourcing
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="text-sm font-medium text-green-900">Quote Ready</span>
                          </div>
                          <p className="text-sm text-green-700">
                            Customer quote is ready for review
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-medium text-gray-500 mb-1">Current Quote</p>
                          <p className="text-2xl font-bold text-gray-900">
                            ${quote.pricing?.totalPrice.toLocaleString()}
                          </p>
                          <p className="text-sm text-gray-500">
                            Margin: {quote.pricing?.margin}%
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enhanced Quote Comparison */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-semibold text-gray-900">Quote Comparison</CardTitle>
                      {selectedCarriers.length > 0 && (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          {selectedCarriers.length} selected
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {selectedCarriers.length === 0 ? (
                      <div className="text-center py-6">
                        <FileText className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500 mb-2">No quotes selected</p>
                        <p className="text-xs text-gray-400">
                          Select carriers to compare quotes
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {carrierQuotes
                          .filter(cq => selectedCarriers.includes(cq.id))
                          .map((carrierQuote) => (
                            <div key={carrierQuote.id} className="border border-gray-200 rounded-lg p-3">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-semibold text-gray-900">{carrierQuote.name}</h5>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-gray-400 hover:text-red-600"
                                  onClick={() => handleCarrierSelection(carrierQuote.id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                  <span className="text-gray-500">Carrier Cost:</span>
                                  <p className="font-semibold text-gray-900">${carrierQuote.quote.toLocaleString()}</p>
                                </div>
                                <div>
                                  <span className="text-gray-500">Customer Price:</span>
                                  <p className="font-semibold text-gray-900">${carrierQuote.customerPrice.toLocaleString()}</p>
                                </div>
                                <div>
                                  <span className="text-gray-500">Margin:</span>
                                  <p className={`font-semibold ${
                                    carrierQuote.margin > 25 ? 'text-green-600' : 
                                    carrierQuote.margin > 20 ? 'text-blue-600' : 'text-orange-600'
                                  }`}>
                                    {carrierQuote.margin}%
                                  </p>
                                </div>
                                <div>
                                  <span className="text-gray-500">Est. Days:</span>
                                  <p className="font-semibold text-gray-900">{carrierQuote.estimatedDays}</p>
                                </div>
                              </div>

                              <Button
                                size="sm"
                                className="w-full mt-3 bg-blue-600 hover:bg-blue-700"
                                onClick={() => {
                                  toast({
                                    title: "Quote Selected",
                                    description: `Selected ${carrierQuote.name} quote for $${carrierQuote.customerPrice.toLocaleString()}`,
                                  })
                                }}
                              >
                                Use This Quote
                              </Button>
                            </div>
                          ))
                        }
                        
                        {selectedCarriers.length > 1 && (
                          <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="text-center space-y-2">
                              <p className="text-xs text-gray-500">Best Option:</p>
                              {(() => {
                                const bestQuote = carrierQuotes
                                  .filter(cq => selectedCarriers.includes(cq.id))
                                  .sort((a, b) => b.margin - a.margin)[0]
                                return (
                                  <div className="bg-green-50 border border-green-200 rounded-lg p-2">
                                    <p className="text-sm font-semibold text-green-900">{bestQuote?.name}</p>
                                    <p className="text-xs text-green-700">
                                      ${bestQuote?.customerPrice.toLocaleString()} • {bestQuote?.margin}% margin
                                    </p>
                                  </div>
                                )
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="communication" className="space-y-4">
            {/* Communication Header */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Communication Center</h2>
                  <p className="text-gray-600 mt-1">Manage all communications for this quote</p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="bg-transparent">
                    <Phone className="h-4 w-4 mr-2" />
                    Call Customer
                  </Button>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Communication History */}
              <div className="lg:col-span-2 space-y-6">
                {/* Communication Timeline */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Communication Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      {[
                        {
                          id: 1,
                          type: "email",
                          direction: "outgoing",
                          contact: quote.customer.contact,
                          subject: "Quote Request Received",
                          message: "Thank you for your quote request. We're sourcing rates from our carrier network and will have a quote ready within 24 hours.",
                          timestamp: "2 hours ago",
                          status: "sent"
                        },
                        {
                          id: 2,
                          type: "phone",
                          direction: "incoming",
                          contact: quote.customer.contact,
                          subject: "Follow-up Call",
                          message: "Customer called to inquire about timeline and special handling requirements.",
                          timestamp: "1 day ago",
                          status: "completed",
                          duration: "8 min"
                        },
                        {
                          id: 3,
                          type: "email",
                          direction: "incoming",
                          contact: quote.customer.contact,
                          subject: "Vehicle Details Update",
                          message: "Updated vehicle specifications and provided additional photos of the vehicle condition.",
                          timestamp: "2 days ago",
                          status: "received"
                        }
                      ].map((comm) => (
                        <div key={comm.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex-shrink-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              comm.type === 'email' ? 'bg-blue-100' : 'bg-green-100'
                            }`}>
                              {comm.type === 'email' ? (
                                <Mail className="h-4 w-4 text-blue-600" />
                              ) : (
                                <Phone className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-gray-900">{comm.subject}</p>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${
                                    comm.direction === 'outgoing' 
                                      ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                      : 'bg-green-50 text-green-700 border-green-200'
                                  }`}
                                >
                                  {comm.direction === 'outgoing' ? 'Sent' : 'Received'}
                                </Badge>
                              </div>
                              <span className="text-xs text-gray-500">{comm.timestamp}</span>
                            </div>
                            
                            <p className="text-sm text-gray-600 mb-2">{comm.message}</p>
                            
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <div className="flex items-center gap-2">
                                <User className="h-3 w-3" />
                                <span>{comm.contact}</span>
                                {comm.duration && (
                                  <>
                                    <span>•</span>
                                    <span>Duration: {comm.duration}</span>
                                  </>
                                )}
                              </div>
                              <Button size="sm" variant="ghost" className="h-6 text-xs">
                                Reply
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick Actions */}
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Mail className="h-4 w-4 mr-1" />
                          Quote Update
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Phone className="h-4 w-4 mr-1" />
                          Schedule Call
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <MessageCircle className="h-4 w-4 mr-1" />
                          Send SMS
                        </Button>
                        <Button size="sm" variant="outline" className="bg-transparent">
                          <Calendar className="h-4 w-4 mr-1" />
                          Follow-up Reminder
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Communication Tools */}
              <div className="space-y-6">
                {/* Quick Contact */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Quick Contact</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">{quote.customer.contact}</span>
                      </div>
                      <div className="space-y-1 text-sm text-blue-700">
                        <div className="flex items-center gap-2">
                          <Phone className="h-3 w-3" />
                          <a href={`tel:${quote.customer.phone}`} className="hover:underline">
                            {quote.customer.phone}
                          </a>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3" />
                          <a href={`mailto:${quote.customer.email}`} className="hover:underline">
                            {quote.customer.email}
                          </a>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700">
                        <Phone className="h-4 w-4 mr-2" />
                        Call Now
                      </Button>
                      <Button size="sm" variant="outline" className="w-full bg-transparent">
                        <Mail className="h-4 w-4 mr-2" />
                        Send Email
                      </Button>
                      <Button size="sm" variant="outline" className="w-full bg-transparent">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Text Message
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Email Templates */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Email Templates</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-2">
                    {[
                      "Quote Ready for Review",
                      "Quote Accepted - Next Steps",
                      "Additional Information Needed",
                      "Delivery Update",
                      "Follow-up Reminder"
                    ].map((template, index) => (
                      <Button
                        key={index}
                        size="sm"
                        variant="outline"
                        className="w-full justify-start bg-transparent text-left"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        {template}
                      </Button>
                    ))}
                  </CardContent>
                </Card>

                {/* Communication Stats */}
                <Card className="border border-gray-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-gray-900">Communication Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Last Contact:</span>
                      <span className="font-medium text-gray-900">2 hours ago</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Response Time:</span>
                      <span className="font-medium text-green-600">&lt; 4 hours</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Total Emails:</span>
                      <span className="font-medium text-gray-900">6</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Total Calls:</span>
                      <span className="font-medium text-gray-900">2</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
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

        {/* Manual Quote Entry Modal */}
        <Dialog open={showManualQuoteModal} onOpenChange={setShowManualQuoteModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Manual Quote Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="carrier-name">Carrier Name</Label>
                  <Input id="carrier-name" placeholder="Enter carrier name" />
                </div>
                <div>
                  <Label htmlFor="carrier-contact">Contact Person</Label>
                  <Input id="carrier-contact" placeholder="Contact name" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="carrier-cost">Carrier Cost</Label>
                  <Input id="carrier-cost" type="number" placeholder="1500" />
                </div>
                <div>
                  <Label htmlFor="customer-price">Customer Price</Label>
                  <Input id="customer-price" type="number" placeholder="2000" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="estimated-days">Estimated Days</Label>
                  <Input id="estimated-days" type="number" placeholder="5" />
                </div>
                <div>
                  <Label htmlFor="valid-until">Valid Until</Label>
                  <Input id="valid-until" type="date" />
                </div>
              </div>
              
              <div>
                <Label htmlFor="special-notes">Special Notes</Label>
                <Input id="special-notes" placeholder="Any special requirements or notes..." />
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setShowManualQuoteModal(false)}>
                  Cancel
                </Button>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => {
                    toast({
                      title: "Manual Quote Added",
                      description: "Quote has been added to the comparison list",
                    })
                    setShowManualQuoteModal(false)
                  }}
                >
                  Add Quote
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  )
}