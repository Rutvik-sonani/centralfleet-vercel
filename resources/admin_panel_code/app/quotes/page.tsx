"use client"

import { useState, useMemo, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Search,
  Filter,
  Plus,
  MapPin,
  Calendar,
  Eye,
  Package,
  X,
  Car,
  Clock,
  FileText,
  CheckCircle,
  User,
  MoreHorizontal,
  Phone,
  AlertCircle,
  Grid,
  LayoutList,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useIsMobile } from "@/components/ui/mobile-optimizations"

// Enhanced Quote interface for admin
interface AdminQuote {
  id: string
  customer_name: string
  customer_contact: {
    name: string
    email: string
    phone: string
  }
  assigned_va: string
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
    margin: number
    validUntil: string
  }
  status:
    | "quote_requested"
    | "sourcing_rates"
    | "ready_for_review"
    | "quote_sent"
    | "quote_accepted"
    | "quote_rejected"
    | "expired"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  days_active: number
  priority: "low" | "medium" | "high"
}

// Sample admin quotes data with FIXED statuses including Ready for Review
const adminQuotes: AdminQuote[] = [
  {
    id: "QT-2025-001234",
    customer_name: "Premium Auto Dealership",
    customer_contact: {
      name: "John Smith",
      email: "john@premiumauto.com",
      phone: "(416) 555-0123",
    },
    assigned_va: "Maria Rodriguez",
    route: {
      from: "Toronto, ON",
      to: "Vancouver, BC",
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
    status: "quote_requested",
    statusLabel: "New Request",
    requestDate: "2025-01-10",
    days_active: 0,
    priority: "high",
  },
  {
    id: "QT-2025-001235",
    customer_name: "Metro Motors",
    customer_contact: {
      name: "Sarah Wilson",
      email: "sarah@metromotors.com",
      phone: "(514) 555-0789",
    },
    assigned_va: "David Kim",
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
      {
        id: "2",
        year: "2023",
        make: "Audi",
        model: "Q7",
        vin: "WA1LAAF70KD123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 1200,
      totalPrice: 2400,
      margin: 25,
      validUntil: "2025-01-20",
    },
    status: "sourcing_rates",
    statusLabel: "Sourcing Rates",
    requestDate: "2025-01-09",
    days_active: 1,
    priority: "medium",
  },
  {
    id: "QT-2025-001240",
    customer_name: "Luxury Auto Gallery",
    customer_contact: {
      name: "Amanda Foster",
      email: "amanda@luxuryauto.com",
      phone: "(778) 555-0888",
    },
    assigned_va: "Operations Manager",
    route: {
      from: "Vancouver, BC",
      to: "Montreal, QC",
      pickup: {
        address: "888 Robson St, Vancouver, BC V6Z 2E7",
        date: "2025-01-16",
        contact: "Amanda Foster",
        phone: "(778) 555-0888",
      },
      delivery: {
        address: "777 Sherbrooke St, Montreal, QC H3A 0E9",
        date: "2025-01-22",
        contact: "Marc Dubois",
        phone: "(514) 555-0777",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2024",
        make: "Porsche",
        model: "911 Turbo",
        vin: "WP0AB2A99PS123456",
        condition: "running",
        transportType: "enclosed",
      },
      {
        id: "2",
        year: "2023",
        make: "BMW",
        model: "M4",
        vin: "WBA4J1C09NEP12345",
        condition: "running",
        transportType: "enclosed",
      },
      {
        id: "3",
        year: "2024",
        make: "Mercedes-Benz",
        model: "AMG GT",
        vin: "WDDYJ7JA5LA123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 950,
      totalPrice: 2850,
      margin: 32,
      validUntil: "2025-01-18",
    },
    status: "ready_for_review",
    statusLabel: "Ready for Review",
    requestDate: "2025-01-08",
    responseDate: "2025-01-10",
    days_active: 2,
    priority: "high",
  },
  {
    id: "QT-2025-001236",
    customer_name: "Premium Auto Group",
    customer_contact: {
      name: "Mike Johnson",
      email: "mike@premiumauto.com",
      phone: "(902) 555-0555",
    },
    assigned_va: "Sarah Johnson",
    route: {
      from: "Halifax, NS",
      to: "Winnipeg, MB",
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
      margin: 18,
      validUntil: "2025-01-15",
    },
    status: "quote_sent",
    statusLabel: "Awaiting Response",
    requestDate: "2025-01-08",
    responseDate: "2025-01-09",
    days_active: 2,
    priority: "low",
  },
  {
    id: "QT-2025-001237",
    customer_name: "Elite Auto Sales",
    customer_contact: {
      name: "Robert Chen",
      email: "robert@eliteauto.com",
      phone: "(604) 555-0777",
    },
    assigned_va: "Maria Rodriguez",
    route: {
      from: "Vancouver, BC",
      to: "Toronto, ON",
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
      margin: 28,
      validUntil: "2025-01-14",
    },
    status: "quote_accepted",
    statusLabel: "Accepted",
    requestDate: "2025-01-07",
    responseDate: "2025-01-08",
    acceptedDate: "2025-01-09",
    days_active: 3,
    priority: "high",
  },
  {
    id: "QT-2025-001238",
    customer_name: "Budget Auto Lot",
    customer_contact: {
      name: "Steve Wilson",
      email: "steve@budgetauto.com",
      phone: "(613) 555-0444",
    },
    assigned_va: "David Kim",
    route: {
      from: "Ottawa, ON",
      to: "Edmonton, AB",
      pickup: {
        address: "444 Rideau St, Ottawa, ON K1N 5Y4",
        date: "2025-01-11",
        contact: "Steve Wilson",
        phone: "(613) 555-0444",
      },
      delivery: {
        address: "222 Jasper Ave, Edmonton, AB T5J 1Y4",
        date: "2025-01-16",
        contact: "Mary Johnson",
        phone: "(780) 555-0222",
      },
    },
    vehicles: [
      {
        id: "1",
        year: "2022",
        make: "Honda",
        model: "Civic",
        vin: "2HGFC2F59NH123456",
        condition: "running",
        transportType: "open",
      },
    ],
    pricing: {
      pricePerVehicle: 1150,
      totalPrice: 1150,
      margin: 15,
      validUntil: "2025-01-12",
    },
    status: "quote_rejected",
    statusLabel: "Declined",
    requestDate: "2025-01-05",
    responseDate: "2025-01-06",
    rejectedDate: "2025-01-07",
    days_active: 5,
    priority: "medium",
  },
]

export default function AdminQuotesPage() {
  const [quotes] = useState<AdminQuote[]>(adminQuotes)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [vaFilter, setVaFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const router = useRouter()
  const isMobile = useIsMobile()

  const filteredQuotes = useMemo(() => {
    let filtered = quotes

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((quote) => {
        const searchableText = [
          quote.id,
          quote.customer_name,
          quote.customer_contact.name,
          quote.assigned_va,
          quote.route.from,
          quote.route.to,
          ...quote.vehicles.map((v) => `${v.year} ${v.make} ${v.model} ${v.vin}`),
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter - Updated logic for tab grouping
    if (statusFilter !== "all") {
      if (statusFilter === "sourcing") {
        // Sourcing tab includes both "sourcing_rates" and "ready_for_review"
        filtered = filtered.filter((quote) => quote.status === "sourcing_rates" || quote.status === "ready_for_review")
      } else {
        filtered = filtered.filter((quote) => quote.status === statusFilter)
      }
    }

    // Apply VA filter
    if (vaFilter !== "all") {
      filtered = filtered.filter((quote) => quote.assigned_va === vaFilter)
    }

    // Apply priority filter
    if (priorityFilter !== "all") {
      filtered = filtered.filter((quote) => quote.priority === priorityFilter)
    }

    return filtered
  }, [searchTerm, statusFilter, vaFilter, priorityFilter, quotes])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setVaFilter("all")
    setPriorityFilter("all")
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "quote_requested":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "sourcing_rates":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "ready_for_review":
        return "bg-purple-100 text-purple-800 border-purple-200"
      case "quote_sent":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FCD34D]"
      case "quote_accepted":
        return "bg-green-100 text-green-800 border-green-200"
      case "quote_rejected":
        return "bg-gray-100 text-gray-800 border-gray-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800"
      case "medium":
        return "bg-orange-100 text-orange-800"
      case "low":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getMarginColor = (margin: number) => {
    if (margin >= 25) return "text-green-600"
    if (margin >= 20) return "text-blue-600"
    if (margin >= 15) return "text-orange-600"
    return "text-red-600"
  }

  const toggleQuoteSelection = (quoteId: string) => {
    setSelectedQuotes((prev) => (prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [...prev, quoteId]))
  }

  const toggleAllQuotes = () => {
    setSelectedQuotes(selectedQuotes.length === filteredQuotes.length ? [] : filteredQuotes.map((q) => q.id))
  }

  const handleBulkAction = (action: string) => {
    if (selectedQuotes.length === 0) {
      alert("Please select quotes first")
      return
    }
    alert(`Bulk action: ${action} for ${selectedQuotes.length} quotes`)
  }

  // Auto-switch to tiles on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode("tiles")
    } else {
      setViewMode("table")
    }
  }, [isMobile])

  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quote Management</h1>
            <p className="text-gray-600 mt-1">Manage transport quote requests and responses</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="h-4 w-4 mr-2" />
            Manual Quote
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">New Requests</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {quotes.filter((q) => q.status === "quote_requested").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Awaiting response</p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Awaiting Customer</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {quotes.filter((q) => q.status === "quote_sent").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Action needed</p>
                </div>
                <div className="h-12 w-12 bg-[#FEF3C7] rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-[#D97706]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Conversion Rate</p>
                  <p className="text-2xl font-bold text-gray-900">87%</p>
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Response Time</p>
                  <p className="text-2xl font-bold text-gray-900">1.2hrs</p>
                  <p className="text-xs text-gray-500 mt-1">Target: 2hrs</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-6">
            {/* Status Tabs - Updated with new grouping logic */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: quotes.length, icon: FileText },
                {
                  key: "quote_requested",
                  label: "New Requests",
                  count: quotes.filter((q) => q.status === "quote_requested").length,
                  icon: AlertCircle,
                },
                {
                  key: "sourcing",
                  label: "Sourcing",
                  count: quotes.filter((q) => q.status === "sourcing_rates" || q.status === "ready_for_review").length,
                  icon: Search,
                },
                {
                  key: "quote_sent",
                  label: "Awaiting Response",
                  count: quotes.filter((q) => q.status === "quote_sent").length,
                  icon: Clock,
                },
                {
                  key: "quote_accepted",
                  label: "Accepted",
                  count: quotes.filter((q) => q.status === "quote_accepted").length,
                  icon: CheckCircle,
                },
                {
                  key: "quote_rejected",
                  label: "Declined",
                  count: quotes.filter((q) => q.status === "quote_rejected").length,
                  icon: X,
                },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusFilter(tab.key)}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    <Badge variant="secondary" className="ml-1">
                      {tab.count}
                    </Badge>
                  </Button>
                )
              })}
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by Quote ID, Customer, VA, VIN, vehicle, or route..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <select
                  value={vaFilter}
                  onChange={(e) => setVaFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All VAs</option>
                  <option value="Maria Rodriguez">Maria Rodriguez</option>
                  <option value="David Kim">David Kim</option>
                  <option value="Sarah Johnson">Sarah Johnson</option>
                  <option value="Operations Manager">Operations Manager</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>

                {(searchTerm || statusFilter !== "all" || vaFilter !== "all" || priorityFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || vaFilter !== "all" || priorityFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredQuotes.length} of {quotes.length} quotes
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {vaFilter !== "all" && ` assigned to "${vaFilter}"`}
                {priorityFilter !== "all" && ` with "${priorityFilter}" priority`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedQuotes.length > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedQuotes.length} quote{selectedQuotes.length !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("assign_va")}>
                    Assign VA
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("source_rates")}>
                    Source Rates
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("send_quotes")}>
                    Send Quotes
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedQuotes([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quotes Table/Tiles */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Quotes ({filteredQuotes.length})</span>
              <div className="flex items-center gap-2">
                {/* View Toggle */}
                <div className="flex items-center border border-gray-300 rounded-md">
                  <Button
                    variant={viewMode === "table" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className={`rounded-r-none ${viewMode === "table" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <LayoutList className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "tiles" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("tiles")}
                    className={`rounded-l-none ${viewMode === "tiles" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                </div>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  More Filters
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {viewMode === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedQuotes.length === filteredQuotes.length && filteredQuotes.length > 0}
                          onChange={toggleAllQuotes}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quote Details
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vehicle
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Route
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Margin
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Assigned VA
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Days Active
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="relative py-3 px-6">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredQuotes.map((quote) => (
                      <tr
                        key={quote.id}
                        className={`hover:bg-gray-50 h-16 ${selectedQuotes.includes(quote.id) ? "bg-blue-50" : ""}`}
                      >
                        <td className="py-3 px-6">
                          <input
                            type="checkbox"
                            checked={selectedQuotes.includes(quote.id)}
                            onChange={() => toggleQuoteSelection(quote.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <p
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[120px]"
                                onClick={() => router.push(`/quotes/${quote.id}`)}
                              >
                                {quote.id}
                              </p>
                            </div>
                            <div className="flex items-center text-xs text-gray-400 leading-tight">
                              <Calendar className="h-3 w-3 mr-1" />
                              {quote.requestDate}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                              {quote.customer_name}
                            </p>
                            <div className="flex items-center space-x-2 text-xs text-gray-500">
                              <Phone className="h-3 w-3" />
                              <span className="truncate max-w-[100px]">{quote.customer_contact.phone}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[160px]">
                              {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}
                              {quote.vehicles.length > 1 && ` +${quote.vehicles.length - 1} more`}
                            </p>
                            <div className="flex items-center text-xs text-gray-500 leading-tight">
                              <Car className="h-3 w-3 mr-1" />
                              <span>
                                {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center text-sm text-gray-600 leading-tight">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate max-w-[140px]">
                                {quote.route.from} → {quote.route.to}
                              </span>
                            </div>
                            {quote.route.pickup.date && (
                              <p className="text-xs text-gray-400 leading-tight truncate max-w-[140px]">
                                Pickup: {quote.route.pickup.date}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="text-sm text-gray-900 leading-tight">
                            {quote.pricing ? (
                              <p className="text-sm font-medium text-gray-900 leading-tight">
                                ${quote.pricing.totalPrice.toLocaleString()}
                              </p>
                            ) : (
                              <span className="text-gray-400 italic">Pending</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="text-sm leading-tight">
                            {quote.pricing ? (
                              <p className={`text-sm font-medium ${getMarginColor(quote.pricing.margin)}`}>
                                {quote.pricing.margin}%
                              </p>
                            ) : (
                              <span className="text-gray-400 italic">-</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-3 w-3 text-blue-600" />
                            </div>
                            <span className="text-sm text-gray-900 truncate max-w-[100px]">{quote.assigned_va}</span>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="text-sm text-gray-900 leading-tight">
                            <span className={quote.days_active > 3 ? "text-orange-600 font-medium" : ""}>
                              {quote.days_active} day{quote.days_active !== 1 ? "s" : ""}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <Badge
                            className={`status-badge ${getStatusColor(quote.status)} text-xs px-2 py-1 whitespace-nowrap`}
                          >
                            {quote.statusLabel}
                          </Badge>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/quotes/${quote.id}`)}
                              title="View Details"
                              className="h-8 px-3 text-xs"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredQuotes.map((quote) => {
                    const isSelected = selectedQuotes.includes(quote.id)
                    return (
                      <div
                        key={quote.id}
                        className={`border rounded-lg overflow-hidden transition-all duration-200 ${
                          isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header with ID, status and priority badges */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleQuoteSelection(quote.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                              />
                              <h3
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                onClick={() => router.push(`/quotes/${quote.id}`)}
                              >
                                {quote.id}
                              </h3>
                            </div>
                            <div className="flex space-x-1">
                              <Badge className={`${getStatusColor(quote.status)} text-xs px-2 py-1`}>
                                {quote.statusLabel}
                              </Badge>
                            </div>
                          </div>

                          {/* Customer info */}
                          <div className="mb-2">
                            <p className="text-sm font-medium text-gray-900 truncate">{quote.customer_name}</p>
                            <div className="flex items-center text-xs text-gray-500">
                              <Phone className="h-3 w-3 mr-1" />
                              <span className="truncate">{quote.customer_contact.phone}</span>
                            </div>
                          </div>

                          {/* Vehicle info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Car className="h-3 w-3 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">
                                {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}
                              </p>
                              <p className="text-xs text-gray-500">
                                {quote.vehicles.length > 1 ? `+${quote.vehicles.length - 1} more vehicles` : ""}
                              </p>
                            </div>
                          </div>

                          {/* Route info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700 truncate">
                                {quote.route.from} → {quote.route.to}
                              </p>
                              {quote.route.pickup.date && (
                                <p className="text-xs text-gray-500">Pickup: {quote.route.pickup.date}</p>
                              )}
                            </div>
                          </div>

                          {/* VA assignment */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <User className="h-3 w-3 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">VA: {quote.assigned_va}</p>
                              <p className="text-xs text-gray-500">
                                Active: {quote.days_active} day{quote.days_active !== 1 ? "s" : ""}
                              </p>
                            </div>
                          </div>

                          {/* Pricing info */}
                          <div className="flex justify-between items-center mb-3">
                            <div>
                              <p className="text-xs text-gray-500">Price</p>
                              <p className="text-sm font-medium">
                                {quote.pricing ? `$${quote.pricing.totalPrice.toLocaleString()}` : "Pending"}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Margin</p>
                              <p
                                className={`text-sm font-medium ${quote.pricing ? getMarginColor(quote.pricing.margin) : ""}`}
                              >
                                {quote.pricing ? `${quote.pricing.margin}%` : "-"}
                              </p>
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                            <div className="text-xs text-gray-500">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              {quote.requestDate}
                            </div>
                            <div className="flex space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/quotes/${quote.id}`)}
                                className="h-7 px-2 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {filteredQuotes.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || vaFilter !== "all" || priorityFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Quotes will appear here as they are requested."}
                </p>
                {searchTerm || statusFilter !== "all" || vaFilter !== "all" || priorityFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Manual Quote
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
