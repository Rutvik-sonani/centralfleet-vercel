"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Search, X, Truck, Star, Clock, CheckCircle, Send, TrendingUp, DollarSign, Calculator } from "lucide-react"

interface Carrier {
  id: string
  name: string
  rating: number
  onTimeRate: number
  responseTime: string
  lastQuote?: {
    amount: number
    date: string
  }
  status: "available" | "busy" | "unavailable"
  capacity: string
  coverage: string[]
  specialties: string[]
  insurance: string
  equipment: string[]
  contact: {
    phone: string
    email: string
  }
  performance: {
    totalJobs: number
    avgResponseTime: string
    customerRating: number
  }
}

interface CarrierQuote {
  id: string
  carrierId: string
  carrierName: string
  quoteAmount: number
  requestDate: string
  responseTime: string
  status: "pending" | "received" | "expired" | "declined"
  validUntil: string
  rating: number
  onTimeRate: number
  ageDays: number
  ageStatus: "fresh" | "aging" | "expired"
}

interface UseQuoteData {
  carrierId: string
  carrierName: string
  carrierQuoteAmount: number
  customerPrice: number
  marginPercentage: number
  quoteValidityDays: number
  specialTerms: string
}

interface SourceRatesModalProps {
  isOpen: boolean
  onClose: () => void
  quote: any
  onQuoteUpdate: (quote: any) => void
}

// Enhanced sample carrier data
const sampleCarriers: Carrier[] = [
  {
    id: "CAR-001",
    name: "Elite Vehicle Logistics",
    rating: 4.9,
    onTimeRate: 99,
    responseTime: "1.5 hours",
    lastQuote: { amount: 2100, date: "Dec 28, 2024" },
    status: "available",
    capacity: "4 vehicles",
    coverage: ["ON", "BC", "AB", "QC"],
    specialties: ["Luxury Vehicles", "Enclosed Transport", "White Glove Service"],
    insurance: "$3M Coverage",
    equipment: ["Enclosed Trailers", "Climate Controlled"],
    contact: {
      phone: "(647) 555-0505",
      email: "premium@elitevehicle.com",
    },
    performance: {
      totalJobs: 87,
      avgResponseTime: "1.2 hours",
      customerRating: 4.9,
    },
  },
  {
    id: "CAR-002",
    name: "Premium Transport Co.",
    rating: 4.8,
    onTimeRate: 96,
    responseTime: "2.5 hours",
    lastQuote: { amount: 1850, date: "Dec 15, 2024" },
    status: "available",
    capacity: "8 vehicles",
    coverage: ["ON", "BC", "AB"],
    specialties: ["Enclosed Transport", "Luxury Vehicles"],
    insurance: "$1M Coverage",
    equipment: ["Enclosed Trailers", "Open Trailers"],
    contact: {
      phone: "(416) 555-0101",
      email: "dispatch@premiumtransport.com",
    },
    performance: {
      totalJobs: 245,
      avgResponseTime: "2.1 hours",
      customerRating: 4.8,
    },
  },
  {
    id: "CAR-003",
    name: "Reliable Carriers Inc.",
    rating: 4.7,
    onTimeRate: 98,
    responseTime: "3.2 hours",
    status: "busy",
    capacity: "6 vehicles",
    coverage: ["ON", "QC"],
    specialties: ["Express Delivery", "High-Value Cargo"],
    insurance: "$1.5M Coverage",
    equipment: ["Enclosed Trailers"],
    contact: {
      phone: "(613) 555-0303",
      email: "service@reliablecarriers.com",
    },
    performance: {
      totalJobs: 156,
      avgResponseTime: "2.8 hours",
      customerRating: 4.7,
    },
  },
  {
    id: "CAR-004",
    name: "Cross Country Logistics",
    rating: 4.6,
    onTimeRate: 94,
    responseTime: "1.8 hours",
    lastQuote: { amount: 1750, date: "Jan 5, 2025" },
    status: "available",
    capacity: "12 vehicles",
    coverage: ["ON", "QC", "BC", "AB"],
    specialties: ["Long Distance", "Multi-Vehicle"],
    insurance: "$2M Coverage",
    equipment: ["Open Trailers", "Flatbeds"],
    contact: {
      phone: "(514) 555-0202",
      email: "quotes@crosscountry.com",
    },
    performance: {
      totalJobs: 189,
      avgResponseTime: "1.9 hours",
      customerRating: 4.6,
    },
  },
  {
    id: "CAR-005",
    name: "Swift Auto Transport",
    rating: 4.4,
    onTimeRate: 92,
    responseTime: "4.1 hours",
    lastQuote: { amount: 1950, date: "Nov 23, 2024" },
    status: "available",
    capacity: "10 vehicles",
    coverage: ["ON", "BC"],
    specialties: ["Standard Transport", "Budget Options"],
    insurance: "$1M Coverage",
    equipment: ["Open Trailers"],
    contact: {
      phone: "(905) 555-0404",
      email: "dispatch@swiftauto.com",
    },
    performance: {
      totalJobs: 298,
      avgResponseTime: "3.8 hours",
      customerRating: 4.4,
    },
  },
]

// Sample quote tracking data
const sampleQuoteTracking: CarrierQuote[] = [
  {
    id: "CQ-001",
    carrierId: "CAR-002",
    carrierName: "Premium Transport Co.",
    quoteAmount: 1850,
    requestDate: "Jan 15, 2025",
    responseTime: "2.5 hours",
    status: "received",
    validUntil: "Jan 17, 2025",
    rating: 4.8,
    onTimeRate: 96,
    ageDays: 1,
    ageStatus: "fresh",
  },
  {
    id: "CQ-002",
    carrierId: "CAR-004",
    carrierName: "Cross Country Logistics",
    quoteAmount: 1750,
    requestDate: "Jan 15, 2025",
    responseTime: "1.8 hours",
    status: "received",
    validUntil: "Jan 16, 2025",
    rating: 4.6,
    onTimeRate: 94,
    ageDays: 1,
    ageStatus: "fresh",
  },
  {
    id: "CQ-003",
    carrierId: "CAR-003",
    carrierName: "Reliable Carriers Inc.",
    quoteAmount: 0,
    requestDate: "Jan 15, 2025",
    responseTime: "",
    status: "pending",
    validUntil: "",
    rating: 4.7,
    onTimeRate: 98,
    ageDays: 1,
    ageStatus: "fresh",
  },
  {
    id: "CQ-004",
    carrierId: "CAR-001",
    carrierName: "Elite Vehicle Logistics",
    quoteAmount: 2100,
    requestDate: "Dec 15, 2024",
    responseTime: "1.5 hours",
    status: "expired",
    validUntil: "Dec 17, 2024",
    rating: 4.9,
    onTimeRate: 99,
    ageDays: 32,
    ageStatus: "expired",
  },
]

export default function SourceRatesModal({ isOpen, onClose, quote, onQuoteUpdate }: SourceRatesModalProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [requestedQuotes, setRequestedQuotes] = useState<CarrierQuote[]>(sampleQuoteTracking)
  const [activeTab, setActiveTab] = useState("recommendations")
  const [statusFilter, setStatusFilter] = useState("all")
  const [ratingFilter, setRatingFilter] = useState("all")
  const [showUseQuoteModal, setShowUseQuoteModal] = useState(false)
  const [selectedQuoteForUse, setSelectedQuoteForUse] = useState<CarrierQuote | null>(null)
  const [useQuoteData, setUseQuoteData] = useState<UseQuoteData>({
    carrierId: "",
    carrierName: "",
    carrierQuoteAmount: 0,
    customerPrice: 0,
    marginPercentage: 30,
    quoteValidityDays: 7,
    specialTerms: "",
  })

  // Filter carriers based on search and filters
  const filteredCarriers = sampleCarriers.filter((carrier) => {
    const matchesSearch = searchTerm
      ? carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        carrier.specialties.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()))
      : true

    const matchesStatus = statusFilter === "all" || carrier.status === statusFilter
    const matchesRating =
      ratingFilter === "all" ||
      (ratingFilter === "high" && carrier.rating >= 4.5) ||
      (ratingFilter === "medium" && carrier.rating >= 4.0 && carrier.rating < 4.5) ||
      (ratingFilter === "low" && carrier.rating < 4.0)

    return matchesSearch && matchesStatus && matchesRating
  })

  // Get recommended carriers (top performers)
  const recommendedCarriers = filteredCarriers
    .filter((c) => c.status === "available")
    .sort((a, b) => b.rating * b.onTimeRate - a.rating * a.onTimeRate)
    .slice(0, 5)

  const handleCarrierSelect = (carrierId: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(carrierId) ? prev.filter((id) => id !== carrierId) : [...prev, carrierId],
    )
  }

  const handleSelectAll = () => {
    const availableCarriers = (activeTab === "recommendations" ? recommendedCarriers : filteredCarriers)
      .filter((c) => c.status === "available")
      .map((c) => c.id)

    setSelectedCarriers(availableCarriers)
  }

  const handleRequestQuotes = () => {
    if (selectedCarriers.length === 0) {
      alert("Please select at least one carrier")
      return
    }

    const newQuotes: CarrierQuote[] = selectedCarriers.map((carrierId) => {
      const carrier = sampleCarriers.find((c) => c.id === carrierId)!
      return {
        id: `CQ-${Date.now()}-${carrierId}`,
        carrierId,
        carrierName: carrier.name,
        quoteAmount: 0,
        requestDate: new Date().toLocaleDateString(),
        responseTime: carrier.responseTime,
        status: "pending" as const,
        validUntil: "",
        rating: carrier.rating,
        onTimeRate: carrier.onTimeRate,
        ageDays: 0,
        ageStatus: "fresh" as const,
      }
    })

    setRequestedQuotes((prev) => [...prev, ...newQuotes])
    setSelectedCarriers([])

    alert(`Quote requests sent to ${selectedCarriers.length} carriers!`)
  }

  const handleUseQuote = (carrierQuote: CarrierQuote) => {
    const suggestedPrice = Math.round(carrierQuote.quoteAmount * 1.3) // 30% markup
    setSelectedQuoteForUse(carrierQuote)
    setUseQuoteData({
      carrierId: carrierQuote.carrierId,
      carrierName: carrierQuote.carrierName,
      carrierQuoteAmount: carrierQuote.quoteAmount,
      customerPrice: suggestedPrice,
      marginPercentage: 30,
      quoteValidityDays: 7,
      specialTerms: "",
    })
    setShowUseQuoteModal(true)
  }

  const handleCreateCustomerQuote = () => {
    const quoteId = `QT-2025-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`
    alert(
      `Customer quote created successfully!\nQuote ID: ${quoteId}\nCarrier: ${useQuoteData.carrierName}\nCustomer Price: $${useQuoteData.customerPrice.toLocaleString()}\nMargin: ${useQuoteData.marginPercentage}%`,
    )
    setShowUseQuoteModal(false)
    setSelectedQuoteForUse(null)

    // Update quote status
    const updatedQuote = {
      ...quote,
      status: "ready_for_review",
      statusLabel: "Ready for Review",
      pricing: {
        pricePerVehicle: useQuoteData.customerPrice,
        totalPrice: useQuoteData.customerPrice,
        validUntil: new Date(Date.now() + useQuoteData.quoteValidityDays * 24 * 60 * 60 * 1000).toLocaleDateString(),
        margin: useQuoteData.marginPercentage,
        carrierCost: useQuoteData.carrierQuoteAmount,
      },
    }
    onQuoteUpdate(updatedQuote)
  }

  const handleRequestAgain = (carrierQuote: CarrierQuote) => {
    alert(`Requesting fresh quote from ${carrierQuote.carrierName}`)
    // Update status to pending
    setRequestedQuotes((prev) =>
      prev.map((q) =>
        q.id === carrierQuote.id
          ? { ...q, status: "pending" as const, requestDate: new Date().toLocaleDateString() }
          : q,
      ),
    )
  }

  const handleFollowUp = (carrierQuote: CarrierQuote) => {
    alert(`Sending follow-up reminder to ${carrierQuote.carrierName}`)
  }

  const calculateMargin = (customerPrice: number, carrierCost: number) => {
    if (carrierCost === 0) return 0
    return Math.round(((customerPrice - carrierCost) / customerPrice) * 100)
  }

  const updateCustomerPrice = (newPrice: number) => {
    const margin = calculateMargin(newPrice, useQuoteData.carrierQuoteAmount)
    setUseQuoteData((prev) => ({
      ...prev,
      customerPrice: newPrice,
      marginPercentage: margin,
    }))
  }

  const updateMargin = (newMargin: number) => {
    const customerPrice = Math.round(useQuoteData.carrierQuoteAmount / (1 - newMargin / 100))
    setUseQuoteData((prev) => ({
      ...prev,
      customerPrice,
      marginPercentage: newMargin,
    }))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800"
      case "busy":
        return "bg-orange-100 text-orange-800"
      case "unavailable":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getQuoteStatusColor = (status: string) => {
    switch (status) {
      case "received":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-orange-100 text-orange-800"
      case "expired":
        return "bg-red-100 text-red-800"
      case "declined":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const CarrierTableRow = ({ carrier }: { carrier: Carrier }) => {
    const isSelected = selectedCarriers.includes(carrier.id)

    return (
      <div
        className={`border rounded-lg p-4 transition-all duration-200 hover:shadow-sm cursor-pointer ${
          isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
        }`}
        onClick={() => handleCarrierSelect(carrier.id)}
      >
        <div className="grid grid-cols-7 gap-4 items-center">
          {/* Select */}
          <div className="col-span-1">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => handleCarrierSelect(carrier.id)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Carrier Name */}
          <div className="col-span-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Truck className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900 text-sm">{carrier.name}</h4>
                <p className="text-xs text-gray-500">{carrier.capacity}</p>
              </div>
            </div>
          </div>

          {/* Rating */}
          <div className="col-span-1 text-center">
            <div className="flex items-center justify-center gap-1">
              <Star className="h-3 w-3 text-yellow-500" />
              <span className="text-sm font-medium">{carrier.rating}</span>
            </div>
          </div>

          {/* On-Time % */}
          <div className="col-span-1 text-center">
            <span
              className={`text-sm font-medium ${carrier.onTimeRate >= 95 ? "text-green-600" : carrier.onTimeRate >= 90 ? "text-orange-600" : "text-red-600"}`}
            >
              {carrier.onTimeRate}%
            </span>
          </div>

          {/* Avg Response */}
          <div className="col-span-1 text-center">
            <span className="text-sm text-gray-600">{carrier.responseTime}</span>
          </div>

          {/* Last Quote */}
          <div className="col-span-1 text-center">
            {carrier.lastQuote ? (
              <div>
                <p className="text-sm font-medium text-gray-900">${carrier.lastQuote.amount.toLocaleString()}</p>
                <p className="text-xs text-gray-500">{carrier.lastQuote.date}</p>
              </div>
            ) : (
              <span className="text-sm text-gray-500">No history</span>
            )}
          </div>

          {/* Status */}
          <div className="col-span-1 text-center">
            <Badge className={`text-xs px-2 py-1 ${getStatusColor(carrier.status)}`}>{carrier.status}</Badge>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-7xl w-[95vw] max-h-[95vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-2xl font-bold text-gray-900">Source Carrier Rates</DialogTitle>
                <p className="text-sm text-gray-600 mt-1">
                  {quote?.route?.from} → {quote?.route?.to} • {quote?.vehicles?.length} vehicle
                  {quote?.vehicles?.length !== 1 ? "s" : ""}
                </p>
              </div>
              <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </DialogClose>
            </div>
          </DialogHeader>

          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              {[
                { id: "recommendations", label: "Recommendations", count: recommendedCarriers.length },
                { id: "all-carriers", label: "All Carriers", count: filteredCarriers.length },
                { id: "quote-tracking", label: "Quote Tracking", count: requestedQuotes.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-3 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.label}
                  <Badge variant="secondary" className="text-xs">
                    {tab.count}
                  </Badge>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto">
            {(activeTab === "recommendations" || activeTab === "all-carriers") && (
              <div className="space-y-6 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {activeTab === "recommendations" ? "Recommended Carriers" : "All Carriers"}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {activeTab === "recommendations"
                        ? "Top-rated carriers for your route based on performance metrics"
                        : "Search and filter all available carriers"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleSelectAll} size="sm">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Select All Available
                    </Button>
                    <Button
                      onClick={handleRequestQuotes}
                      disabled={selectedCarriers.length === 0}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Request Quotes ({selectedCarriers.length})
                    </Button>
                  </div>
                </div>

                {/* Search and Filters for All Carriers */}
                {activeTab === "all-carriers" && (
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search carriers by name or specialty..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="all">All Status</option>
                        <option value="available">Available</option>
                        <option value="busy">Busy</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                      <select
                        value={ratingFilter}
                        onChange={(e) => setRatingFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="all">All Ratings</option>
                        <option value="high">4.5+ Stars</option>
                        <option value="medium">4.0-4.4 Stars</option>
                        <option value="low">Below 4.0</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Table Header */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-7 gap-4 text-sm font-medium text-gray-700">
                    <div className="col-span-1"></div>
                    <div className="col-span-2">Carrier Name</div>
                    <div className="col-span-1 text-center">Rating</div>
                    <div className="col-span-1 text-center">On-Time %</div>
                    <div className="col-span-1 text-center">Avg Response</div>
                    <div className="col-span-1 text-center">Last Quote</div>
                    <div className="col-span-1 text-center">Status</div>
                  </div>
                </div>

                {/* Carrier Rows */}
                <div className="space-y-3">
                  {(activeTab === "recommendations" ? recommendedCarriers : filteredCarriers).map((carrier) => (
                    <CarrierTableRow key={carrier.id} carrier={carrier} />
                  ))}
                </div>
              </div>
            )}

            {activeTab === "quote-tracking" && (
              <div className="space-y-6 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Quote Tracking</h3>
                    <p className="text-sm text-gray-600">Monitor responses and manage carrier quotes</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Compare Quotes
                    </Button>
                    <Button variant="outline" size="sm">
                      <Send className="h-4 w-4 mr-2" />
                      Send Reminders
                    </Button>
                  </div>
                </div>

                {requestedQuotes.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-12">
                      <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Quote Requests Yet</h3>
                      <p className="text-gray-500 mb-6">Start by requesting quotes from recommended carriers.</p>
                      <Button onClick={() => setActiveTab("recommendations")} className="bg-blue-600 hover:bg-blue-700">
                        <Search className="h-4 w-4 mr-2" />
                        Browse Carriers
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    {/* Table Header */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="grid grid-cols-7 gap-4 text-sm font-medium text-gray-700">
                        <div className="col-span-1">Carrier Name</div>
                        <div className="col-span-1 text-center">Quote Amount</div>
                        <div className="col-span-1 text-center">Request Date</div>
                        <div className="col-span-1 text-center">Response Time</div>
                        <div className="col-span-1 text-center">Status</div>
                        <div className="col-span-1 text-center">Valid Until</div>
                        <div className="col-span-1 text-center">Actions</div>
                      </div>
                    </div>

                    {/* Quote Rows */}
                    <div className="space-y-3">
                      {requestedQuotes.map((carrierQuote) => (
                        <div
                          key={carrierQuote.id}
                          className="border rounded-lg p-4 transition-all duration-200 hover:shadow-sm"
                        >
                          <div className="grid grid-cols-7 gap-4 items-center">
                            {/* Carrier Name */}
                            <div className="col-span-1">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                  <Truck className="h-4 w-4 text-blue-600" />
                                </div>
                                <div>
                                  <h4 className="font-medium text-gray-900 text-sm">{carrierQuote.carrierName}</h4>
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Star className="h-3 w-3 text-yellow-500" />
                                    <span>{carrierQuote.rating}</span>
                                    <span>•</span>
                                    <span>{carrierQuote.onTimeRate}%</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Quote Amount */}
                            <div className="col-span-1 text-center">
                              {carrierQuote.quoteAmount > 0 ? (
                                <span className="text-lg font-bold text-gray-900">
                                  ${carrierQuote.quoteAmount.toLocaleString()}
                                </span>
                              ) : (
                                <span className="text-sm text-gray-500">--</span>
                              )}
                            </div>

                            {/* Request Date */}
                            <div className="col-span-1 text-center">
                              <span className="text-sm text-gray-600">{carrierQuote.requestDate}</span>
                            </div>

                            {/* Response Time */}
                            <div className="col-span-1 text-center">
                              {carrierQuote.responseTime ? (
                                <span className="text-sm text-gray-600">{carrierQuote.responseTime}</span>
                              ) : (
                                <span className="text-sm text-gray-500">--</span>
                              )}
                            </div>

                            {/* Status */}
                            <div className="col-span-1 text-center">
                              <Badge className={`text-xs px-2 py-1 ${getQuoteStatusColor(carrierQuote.status)}`}>
                                {carrierQuote.status}
                              </Badge>
                            </div>

                            {/* Valid Until */}
                            <div className="col-span-1 text-center">
                              {carrierQuote.validUntil ? (
                                <div>
                                  <span className="text-sm text-gray-600">{carrierQuote.validUntil}</span>
                                  <div className="text-xs text-gray-500">{carrierQuote.ageDays} days old</div>
                                </div>
                              ) : (
                                <span className="text-sm text-gray-500">--</span>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="col-span-1 text-center">
                              {carrierQuote.status === "received" && (
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 text-xs px-3 py-1 h-7"
                                  onClick={() => handleUseQuote(carrierQuote)}
                                >
                                  Use Quote
                                </Button>
                              )}
                              {carrierQuote.status === "pending" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs px-3 py-1 h-7 bg-transparent"
                                  onClick={() => handleFollowUp(carrierQuote)}
                                >
                                  Follow Up
                                </Button>
                              )}
                              {carrierQuote.status === "expired" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs px-3 py-1 h-7 bg-transparent"
                                  onClick={() => handleRequestAgain(carrierQuote)}
                                >
                                  Request Again
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="border-t pt-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {selectedCarriers.length > 0 && `${selectedCarriers.length} carriers selected`}
              {requestedQuotes.length > 0 && ` • ${requestedQuotes.length} quotes requested`}
              {requestedQuotes.filter((q) => q.status === "received").length > 0 &&
                ` • ${requestedQuotes.filter((q) => q.status === "received").length} quotes received`}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              {selectedCarriers.length > 0 && (
                <Button onClick={handleRequestQuotes} className="bg-blue-600 hover:bg-blue-700">
                  <Send className="h-4 w-4 mr-2" />
                  Request Quotes ({selectedCarriers.length})
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Use Quote Modal */}
      <Dialog open={showUseQuoteModal} onOpenChange={setShowUseQuoteModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Create Customer Quote
            </DialogTitle>
            <p className="text-sm text-gray-600">
              Convert carrier quote from {useQuoteData.carrierName} to customer quote
            </p>
          </DialogHeader>

          <div className="space-y-6">
            {/* Carrier Quote Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Carrier Quote</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${useQuoteData.carrierQuoteAmount.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">From {useQuoteData.carrierName}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-700">Suggested Customer Price</p>
                  <p className="text-xl font-bold text-blue-600">
                    ${Math.round(useQuoteData.carrierQuoteAmount * 1.3).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">30% margin</p>
                </div>
              </div>
            </div>

            {/* Customer Quote Configuration */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customerPrice">Customer Price ($)</Label>
                <Input
                  id="customerPrice"
                  type="number"
                  value={useQuoteData.customerPrice}
                  onChange={(e) => updateCustomerPrice(Number(e.target.value))}
                  className="text-lg font-semibold"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="margin">Margin (%)</Label>
                <Input
                  id="margin"
                  type="number"
                  value={useQuoteData.marginPercentage}
                  onChange={(e) => updateMargin(Number(e.target.value))}
                  className="text-lg font-semibold"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="validity">Quote Validity (days)</Label>
              <Input
                id="validity"
                type="number"
                value={useQuoteData.quoteValidityDays}
                onChange={(e) => setUseQuoteData((prev) => ({ ...prev, quoteValidityDays: Number(e.target.value) }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="terms">Special Terms (optional)</Label>
              <Input
                id="terms"
                placeholder="e.g., Enclosed transport, Door-to-door service"
                value={useQuoteData.specialTerms}
                onChange={(e) => setUseQuoteData((prev) => ({ ...prev, specialTerms: e.target.value }))}
              />
            </div>

            {/* Quote Summary */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Quote Summary</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-blue-700">Carrier Cost:</p>
                  <p className="font-semibold text-blue-900">${useQuoteData.carrierQuoteAmount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Customer Price:</p>
                  <p className="font-semibold text-blue-900">${useQuoteData.customerPrice.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Profit Margin:</p>
                  <p className="font-semibold text-blue-900">{useQuoteData.marginPercentage}%</p>
                </div>
                <div>
                  <p className="text-blue-700">Profit Amount:</p>
                  <p className="font-semibold text-blue-900">
                    ${(useQuoteData.customerPrice - useQuoteData.carrierQuoteAmount).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setShowUseQuoteModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateCustomerQuote} className="bg-green-600 hover:bg-green-700">
              <Calculator className="h-4 w-4 mr-2" />
              Create Customer Quote
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
