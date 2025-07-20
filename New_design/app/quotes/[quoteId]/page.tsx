"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import RouteMap from "@/components/ui/route-map"
import {
  ArrowLeft,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Plus,
  Eye,
  MessageCircle,
  Download,
  Package,
  Paperclip,
  Upload,
  ImageIcon,
  FileText,
  Phone,
  Mail,
  Map,
} from "lucide-react"

interface Quote {
  id: string
  route: {
    from: string
    to: string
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
  }
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  generatedOrderIds?: string[]
}

// Sample data - in real app this would come from API
const sampleQuoteData: Record<string, Quote> = {
  "QT-2025-001234": {
    id: "QT-2025-001234",
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      pickup: {
        address: "123 Main St, Toronto, ON M5V 3A8",
        date: "",
        contact: "John Smith",
        phone: "(416) 555-0123",
      },
      delivery: {
        address: "456 Oak Ave, Vancouver, BC V6B 1A1",
        date: "",
        contact: "Jane Doe",
        phone: "(604) 555-0456",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2023",
        make: "Honda",
        model: "Civic",
        vin: "1HGBH41JXMN109186",
        condition: "running",
        transportType: "open",
      },
      {
        id: "2",
        year: "2022",
        make: "Toyota",
        model: "Camry",
        vin: "4T1C11AK8NU123456",
        condition: "running",
        transportType: "open",
      },
    ],
    status: "quote_requested",
    statusLabel: "Awaiting Quote",
    requestDate: "2025-01-10",
  },
  "QT-2025-001235": {
    id: "QT-2025-001235",
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      pickup: {
        address: "789 Rue Saint-Denis, Montreal, QC H2X 3L4",
        date: "2025-01-18",
        contact: "Pierre Dubois",
        phone: "(514) 555-0789",
      },
      delivery: {
        address: "321 17th Ave SW, Calgary, AB T2S 0A1",
        date: "2025-01-25",
        contact: "Sarah Wilson",
        phone: "(403) 555-0321",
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
    pricing: {
      pricePerVehicle: 1850,
      totalPrice: 1850,
      validUntil: "2025-01-17",
    },
    status: "quote_sent",
    statusLabel: "Quote Ready",
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
  },
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "quote_requested":
      return "bg-orange-100 text-orange-800"
    case "quote_sent":
      return "bg-blue-100 text-blue-800"
    case "quote_accepted":
      return "bg-green-100 text-green-800"
    case "quote_rejected":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function QuoteDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const quoteId = params.quoteId as string
  const [quote, setQuote] = useState<Quote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [showMap, setShowMap] = useState(true)

  useEffect(() => {
    // Simulate API call
    const fetchQuote = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const quoteData = sampleQuoteData[quoteId]
      setQuote(quoteData || null)
      setIsLoading(false)
    }

    fetchQuote()
  }, [quoteId])

  const handleBack = () => {
    router.push("/quotes")
  }

  const handleAcceptQuote = async () => {
    setIsAcceptingQuote(true)
    setTimeout(() => {
      setIsAcceptingQuote(false)
      alert("Quote accepted! Individual orders have been created for each vehicle.")
      router.push("/orders")
    }, 2000)
  }

  const handleDeclineQuote = async () => {
    setIsDecliningQuote(true)
    setTimeout(() => {
      setIsDecliningQuote(false)
      alert("Quote declined. We'll work on getting you a better offer.")
      router.push("/quotes")
    }, 1000)
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="quotes">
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
      </DashboardLayout>
    )
  }

  if (!quote) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Quotes", href: "/quotes" },
              { label: quoteId, href: `/quotes/${quoteId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Quote Not Found</h1>
            <p className="text-gray-600 mb-6">The quote you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quotes
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Quotes", href: "/quotes" },
            { label: quote.id, href: `/quotes/${quote.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{quote.id}</h1>
                <Badge className={`${getStatusColor(quote.status)} text-sm px-3 py-1`}>{quote.statusLabel}</Badge>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                {quote.vehicles.length === 1
                  ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                  : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
              </p>
              <p className="text-sm text-gray-500">
                Quote Date: {quote.requestDate}
                {quote.responseDate && ` • Responded: ${quote.responseDate}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Quotes
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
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
                  {[
                    { id: "quote_requested", label: "Quote Requested", completed: true, date: quote.requestDate },
                    {
                      id: "quote_sent",
                      label: "Quote Ready", // Changed from "Quote Sent"
                      completed: !!quote.responseDate,
                      date: quote.responseDate,
                      current: quote.status === "quote_sent",
                    },
                    {
                      id: "quote_response",
                      label: "Quote Response",
                      completed: !!(quote.acceptedDate || quote.rejectedDate),
                      date: quote.acceptedDate || quote.rejectedDate,
                      current: quote.status === "quote_accepted" || quote.status === "quote_rejected",
                    },
                  ].map((step, index, steps) => (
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
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {quote.vehicles.length === 1 ? (
                  // Single vehicle display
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
                ) : (
                  // Multiple vehicles display
                  <div className="space-y-4">
                    {quote.vehicles.map((vehicle, index) => (
                      <div key={vehicle.id} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-lg font-semibold text-gray-900">
                            {vehicle.year} {vehicle.make} {vehicle.model}
                          </h4>
                          <Badge variant="outline" className="text-xs">
                            Vehicle #{index + 1}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                          <div>
                            <p className="font-medium text-gray-500">VIN</p>
                            <p className="text-gray-900 font-mono">{vehicle.vin}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Condition</p>
                            <p className="text-gray-900 capitalize">{vehicle.condition}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-500">Transport Type</p>
                            <p className="text-gray-900 capitalize">{vehicle.transportType}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" />
                    Route Information
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => setShowMap(!showMap)} className="bg-transparent">
                    <Map className="h-4 w-4 mr-2" />
                    {showMap ? "Hide Map" : "Show Map"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Map Section */}
                {showMap && (
                  <div className="mb-6">
                    <RouteMap
                      pickup={{
                        address: quote.route.pickup.address,
                        city: quote.route.from,
                      }}
                      delivery={{
                        address: quote.route.delivery.address,
                        city: quote.route.to,
                      }}
                    />
                  </div>
                )}

                <div className="border-l-4 border-green-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <p className="text-sm text-gray-600 mb-2">{quote.route.pickup.address}</p>
                  <div className="space-y-1">
                    {quote.route.pickup.date && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-2" />
                        Pickup Date: {quote.route.pickup.date}
                      </div>
                    )}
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
                    {quote.route.delivery.date && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-2" />
                        Delivery Date: {quote.route.delivery.date}
                      </div>
                    )}
                    <div className="flex items-center text-sm text-gray-500">
                      <Phone className="h-4 w-4 mr-2" />
                      Contact: {quote.route.delivery.contact} - {quote.route.delivery.phone}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Paperclip className="h-5 w-5 mr-2" />
                  Attachments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: "Vehicle_Registration.pdf", type: "pdf", size: "2.4 MB" },
                    { name: "Insurance_Certificate.pdf", type: "pdf", size: "1.8 MB" },
                    { name: "Vehicle_Photos.jpg", type: "image", size: "3.2 MB" },
                  ].map((file, index) => (
                    <div key={index} className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {file.type === "pdf" ? (
                          <FileText className="h-5 w-5 text-red-500" />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-blue-500" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">{file.name}</p>
                          <p className="text-xs text-gray-500">{file.size}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4 bg-transparent">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Additional Documents
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Quote Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  Quote Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                {quote.status === "quote_requested" ? (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-orange-600" />
                      <span className="text-sm font-medium text-orange-900">Processing Quote</span>
                    </div>
                    <p className="text-sm text-orange-700">Expected response: 2-4 hours</p>
                  </div>
                ) : quote.pricing ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Total Amount:</span>
                      <span className="text-xl font-bold text-gray-900">
                        ${quote.pricing.totalPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Valid Until:</span>
                      <span className="text-sm text-gray-900">{quote.pricing.validUntil}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Per Vehicle:</span>
                      <span className="text-sm text-gray-900">${quote.pricing.pricePerVehicle.toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500">Quote amount pending</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            {quote.status === "quote_sent" && (
              <Card>
                <CardHeader>
                  <CardTitle>Quote Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={handleAcceptQuote}
                    disabled={isAcceptingQuote}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {isAcceptingQuote ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept Quote
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDeclineQuote}
                    disabled={isDecliningQuote}
                    className="w-full bg-transparent"
                  >
                    {isDecliningQuote ? "Declining..." : "Decline Quote"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>

                {quote.status !== "quote_requested" && (
                  <Button variant="outline" className="w-full justify-start bg-transparent">
                    <Download className="h-4 w-4 mr-2" />
                    Download Quote
                  </Button>
                )}

                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <Eye className="h-4 w-4 mr-2" />
                  View Quote History
                </Button>

                {quote.status !== "quote_requested" && (
                  <Button variant="outline" className="w-full justify-start bg-transparent">
                    <Mail className="h-4 w-4 mr-2" />
                    Share Quote Details
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Additional Actions */}
            {quote.status === "quote_accepted" && (
              <Card>
                <CardContent className="pt-6">
                  <Button onClick={() => router.push("/orders")} className="w-full bg-blue-600 hover:bg-blue-700">
                    <Eye className="h-4 w-4 mr-2" />
                    View Generated Orders
                  </Button>
                </CardContent>
              </Card>
            )}

            {quote.status === "quote_rejected" && (
              <Card>
                <CardContent className="pt-6">
                  <Button
                    onClick={() => router.push("/quote-request")}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Request New Quote
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
