"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Search,
  Plus,
  Eye,
  MoreHorizontal,
  Calendar,
  User,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  TrendingUp,
  Package,
  Truck,
  Users,
  FileText,
  RefreshCw,
} from "lucide-react"

interface Quote {
  id: string
  customer: {
    id: string
    name: string
    contact: string
  }
  route: {
    from: string
    to: string
    distance: string
  }
  vehicles: Array<{
    year: string
    make: string
    model: string
    vin: string
  }>
  pricing?: {
    totalPrice: number
    validUntil: string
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
  assignedVA: string
  priority: "low" | "medium" | "high" | "urgent"
}

// FIXED: Sample data with corrected statuses to match detail pages
const sampleQuotes: Quote[] = [
  {
    id: "QT-2025-001234",
    customer: {
      id: "CUST-001",
      name: "Premium Auto Dealership",
      contact: "John Smith",
    },
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
      distance: "4,400 km",
    },
    vehicles: [
      {
        year: "2024",
        make: "BMW",
        model: "X5",
        vin: "5UXCR6C0XL9123456",
      },
    ],
    status: "new_request",
    statusLabel: "New Request",
    requestDate: "2025-01-10",
    assignedVA: "Maria Rodriguez",
    priority: "high",
  },
  {
    id: "QT-2025-001235",
    customer: {
      id: "CUST-002",
      name: "Metro Motors",
      contact: "Sarah Wilson",
    },
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      distance: "3,500 km",
    },
    vehicles: [
      {
        year: "2023",
        make: "Audi",
        model: "Q7",
        vin: "WA1BVAF70DD123456",
      },
    ],
    status: "sourcing_rates",
    statusLabel: "Sourcing Rates",
    requestDate: "2025-01-09",
    assignedVA: "David Kim",
    priority: "medium",
  },
  // FIXED: QT-2025-001236 - Status matches detail page (sent_to_customer = "Awaiting Response")
  {
    id: "QT-2025-001236",
    customer: {
      id: "CUST-003",
      name: "Premium Auto Group",
      contact: "Mike Johnson",
    },
    route: {
      from: "Halifax, NS",
      to: "Winnipeg, MB",
      distance: "2,800 km",
    },
    vehicles: [
      {
        year: "2023",
        make: "Ford",
        model: "F-150",
        vin: "1FTFW1E50NFA12345",
      },
    ],
    pricing: {
      totalPrice: 1650,
      validUntil: "2025-01-15",
    },
    status: "sent_to_customer", // FIXED: Changed from ready_for_review to sent_to_customer
    statusLabel: "Awaiting Response", // FIXED: Changed from "Ready for Review" to "Awaiting Response"
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    assignedVA: "Sarah Johnson",
    priority: "low",
  },
  // FIXED: QT-2025-001237 - Status matches detail page (quote_accepted = "Accepted")
  {
    id: "QT-2025-001237",
    customer: {
      id: "CUST-004",
      name: "Elite Auto Sales",
      contact: "Robert Chen",
    },
    route: {
      from: "Vancouver, BC",
      to: "Toronto, ON",
      distance: "4,400 km",
    },
    vehicles: [
      {
        year: "2024",
        make: "Mercedes-Benz",
        model: "S-Class",
        vin: "WDDUG8CB0LA123456",
      },
    ],
    pricing: {
      totalPrice: 2250,
      validUntil: "2025-01-14",
    },
    status: "quote_accepted", // FIXED: Changed from sent_to_customer to quote_accepted
    statusLabel: "Accepted", // FIXED: Changed from "Awaiting Response" to "Accepted"
    requestDate: "2025-01-07",
    responseDate: "2025-01-08",
    assignedVA: "Maria Rodriguez",
    priority: "high",
  },
  {
    id: "QT-2025-001238",
    customer: {
      id: "CUST-005",
      name: "Budget Auto Lot",
      contact: "Steve Wilson",
    },
    route: {
      from: "Ottawa, ON",
      to: "Edmonton, AB",
      distance: "3,200 km",
    },
    vehicles: [
      {
        year: "2022",
        make: "Honda",
        model: "Civic",
        vin: "2HGFC2F59NH123456",
      },
    ],
    pricing: {
      totalPrice: 1150,
      validUntil: "2025-01-12",
    },
    status: "quote_rejected",
    statusLabel: "Declined",
    requestDate: "2025-01-05",
    responseDate: "2025-01-06",
    assignedVA: "David Kim",
    priority: "medium",
  },
  {
    id: "QT-2025-001239",
    customer: {
      id: "CUST-006",
      name: "Luxury Motors Inc.",
      contact: "Amanda Taylor",
    },
    route: {
      from: "Calgary, AB",
      to: "Montreal, QC",
      distance: "3,500 km",
    },
    vehicles: [
      {
        year: "2024",
        make: "Porsche",
        model: "Cayenne",
        vin: "WP1AB2A28NLA12345",
      },
    ],
    status: "ready_for_review",
    statusLabel: "Ready for Review",
    requestDate: "2025-01-06",
    responseDate: "2025-01-07",
    assignedVA: "Sarah Johnson",
    priority: "urgent",
  },
]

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

const getStatusIcon = (status: string) => {
  switch (status) {
    case "new_request":
      return <Plus className="h-4 w-4" />
    case "sourcing_rates":
      return <Clock className="h-4 w-4" />
    case "ready_for_review":
      return <AlertCircle className="h-4 w-4" />
    case "sent_to_customer":
      return <Clock className="h-4 w-4" />
    case "quote_accepted":
      return <CheckCircle className="h-4 w-4" />
    case "quote_rejected":
      return <XCircle className="h-4 w-4" />
    default:
      return <Clock className="h-4 w-4" />
  }
}

export default function QuotesPage() {
  const router = useRouter()
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [sortBy, setSortBy] = useState("newest")

  useEffect(() => {
    const fetchQuotes = async () => {
      setIsLoading(true)
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setQuotes(sampleQuotes)
      setIsLoading(false)
    }

    fetchQuotes()
  }, [])

  const filteredQuotes = quotes.filter((quote) => {
    const matchesSearch =
      searchTerm === "" ||
      quote.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.route.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.route.to.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || quote.status === statusFilter
    const matchesPriority = priorityFilter === "all" || quote.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  const sortedQuotes = [...filteredQuotes].sort((a, b) => {
    switch (sortBy) {
      case "newest":
        return new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()
      case "oldest":
        return new Date(a.requestDate).getTime() - new Date(b.requestDate).getTime()
      case "priority":
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      case "customer":
        return a.customer.name.localeCompare(b.customer.name)
      default:
        return 0
    }
  })

  const getStatusCounts = () => {
    return {
      all: quotes.length,
      new_request: quotes.filter((q) => q.status === "new_request").length,
      sourcing_rates: quotes.filter((q) => q.status === "sourcing_rates").length,
      ready_for_review: quotes.filter((q) => q.status === "ready_for_review").length,
      sent_to_customer: quotes.filter((q) => q.status === "sent_to_customer").length,
      quote_accepted: quotes.filter((q) => q.status === "quote_accepted").length,
      quote_rejected: quotes.filter((q) => q.status === "quote_rejected").length,
    }
  }

  const statusCounts = getStatusCounts()

  const handleQuoteClick = (quoteId: string) => {
    router.push(`/quotes/${quoteId}`)
  }

  const handleNewQuote = () => {
    router.push("/quote-request")
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="quotes">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quotes</h1>
            <p className="text-gray-600">Manage and track all quote requests</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleNewQuote} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              New Quote Request
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Quotes</p>
                  <p className="text-2xl font-bold text-gray-900">{statusCounts.all}</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Awaiting Response</p>
                  <p className="text-2xl font-bold text-gray-900">{statusCounts.sent_to_customer}</p>
                </div>
                <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Accepted</p>
                  <p className="text-2xl font-bold text-gray-900">{statusCounts.quote_accepted}</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Conversion Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statusCounts.quote_accepted > 0
                      ? Math.round(
                          (statusCounts.quote_accepted / (statusCounts.quote_accepted + statusCounts.quote_rejected)) *
                            100,
                        )
                      : 0}
                    %
                  </p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search quotes by ID, customer, or route..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status ({statusCounts.all})</option>
                  <option value="new_request">New Request ({statusCounts.new_request})</option>
                  <option value="sourcing_rates">Sourcing Rates ({statusCounts.sourcing_rates})</option>
                  <option value="ready_for_review">Ready for Review ({statusCounts.ready_for_review})</option>
                  <option value="sent_to_customer">Awaiting Response ({statusCounts.sent_to_customer})</option>
                  <option value="quote_accepted">Accepted ({statusCounts.quote_accepted})</option>
                  <option value="quote_rejected">Declined ({statusCounts.quote_rejected})</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Priority</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="priority">Priority</option>
                  <option value="customer">Customer A-Z</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quotes List */}
        <div className="space-y-4">
          {sortedQuotes.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
                <p className="text-gray-600 mb-6">
                  {searchTerm || statusFilter !== "all" || priorityFilter !== "all"
                    ? "Try adjusting your search or filters"
                    : "Get started by creating your first quote request"}
                </p>
                <Button onClick={handleNewQuote} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Quote Request
                </Button>
              </CardContent>
            </Card>
          ) : (
            sortedQuotes.map((quote) => (
              <Card key={quote.id} className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6" onClick={() => handleQuoteClick(quote.id)}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{quote.id}</h3>
                        <Badge className={`${getStatusColor(quote.status)} text-sm px-3 py-1`}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(quote.status)}
                            {quote.statusLabel}
                          </div>
                        </Badge>
                        <Badge className={`${getPriorityColor(quote.priority)} text-xs px-2 py-1`}>
                          {quote.priority.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          <span>{quote.customer.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          <span>VA: {quote.assignedVA}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{quote.requestDate}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-1 text-gray-700">
                          <Package className="h-4 w-4" />
                          <span>
                            {quote.vehicles.length === 1
                              ? `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model}`
                              : `${quote.vehicles[0]?.year} ${quote.vehicles[0]?.make} ${quote.vehicles[0]?.model} +${quote.vehicles.length - 1} more`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-700">
                          <MapPin className="h-4 w-4" />
                          <span>
                            {quote.route.from} → {quote.route.to}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-700">
                          <Truck className="h-4 w-4" />
                          <span>{quote.route.distance}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {quote.pricing && (
                        <div className="mb-2">
                          <p className="text-2xl font-bold text-gray-900">
                            ${quote.pricing.totalPrice.toLocaleString()}
                          </p>
                          <p className="text-sm text-gray-500">Valid until {quote.pricing.validUntil}</p>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleQuoteClick(quote.id)
                          }}
                          className="bg-transparent"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            // Handle more actions
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Pagination */}
        {sortedQuotes.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-700">
              Showing {sortedQuotes.length} of {quotes.length} quotes
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
