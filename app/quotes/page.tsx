"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import QuoteDetailsModal from "@/components/modals/quote-details-modal"
import { formatDateTime } from "@/lib/utils/date-time"
import { getQuoteExpirationStatus } from "@/lib/utils/quote-expiration"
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
  DollarSign,
  FileText,
  CheckCircle,

  Grid,
  LayoutList,
  AlertTriangle,
} from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { getQuotes, getQuoteSummary, transformQuoteForUI } from "@/lib/api/quotes"
import { useAuth } from "@/contexts/auth-context"
import { Pagination, usePagination } from "@/components/ui/pagination"

// Note: Using comprehensive quote expiration logic from lib/utils/quote-expiration.ts

// Duration calculation utility
const getQuoteDurationInfo = (createdAt?: string, updatedAt?: string, status?: string): { duration: string, isActive: boolean } => {
  if (!createdAt) {
    return { duration: '—', isActive: false }
  }

  try {
    const createdDate = new Date(createdAt)
    if (isNaN(createdDate.getTime())) {
      return { duration: '—', isActive: false }
    }

    let endDate: Date
    let isActive = true

    // Check if quote is accepted or rejected - use updated_at as end date
    if ((status?.toLowerCase() === 'accepted' || status?.toLowerCase() === 'rejected') && updatedAt) {
      endDate = new Date(updatedAt)
      isActive = false
    } else {
      // Quote is still active, use current time
      endDate = new Date()
      isActive = true
    }

    if (isNaN(endDate.getTime())) {
      endDate = new Date()
      isActive = true
    }

    // Calculate duration
    const diffInMs = endDate.getTime() - createdDate.getTime()
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

    let duration: string

    if (diffInDays > 0) {
      duration = `${diffInDays}d ${diffInHours % 24}h`
    } else if (diffInHours > 0) {
      duration = `${diffInHours}h ${diffInMinutes % 60}m`
    } else if (diffInMinutes > 0) {
      duration = `${diffInMinutes}m`
    } else {
      duration = 'Just now'
    }

    return { duration, isActive }
  } catch (error) {
    console.warn('Quote duration calculation error:', error)
    return { duration: '—', isActive: false }
  }
}

const normalizeQuoteRoute = (route: any) => {
  const pickup = route?.pickup ?? {}
  const delivery = route?.delivery ?? {}

  return {
    from: route?.from ?? "",
    to: route?.to ?? "",
    pickup: {
      address: pickup?.address ?? "",
      date: pickup?.date ?? "",
      contact: pickup?.contact ?? "",
      phone: pickup?.phone ?? "",
    },
    delivery: {
      address: delivery?.address ?? "",
      date: delivery?.date ?? "",
      contact: delivery?.contact ?? "",
      phone: delivery?.phone ?? "",
    },
    pickupAddress: route?.pickupAddress ?? "",
    pickupCity: route?.pickupCity ?? "",
    pickupState: route?.pickupState ?? "",
    pickupZip: route?.pickupZip ?? "",
    deliveryAddress: route?.deliveryAddress ?? "",
    deliveryCity: route?.deliveryCity ?? "",
    deliveryState: route?.deliveryState ?? "",
    deliveryZip: route?.deliveryZip ?? "",
  }
}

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
    pickupAddress: string
    pickupCity: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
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
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_expired"
  statusLabel: string
  expiresIn?: string
  isUrgent?: boolean
  isExpired?: boolean
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  generatedOrderIds?: string[]
  attachments?: Array<{
    name: string
    type: string
    size: string
  }>
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company?: string
  }
}



// Sample data (fallback)
const sampleQuotes: Quote[] = [
  {
    id: "QT-2025-001234",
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
      pickupAddress: "123 Main St",
      pickupCity: "Toronto",
      pickupState: "ON",
      pickupZip: "M5V 3A8",
      deliveryAddress: "456 Oak Ave",
      deliveryCity: "Vancouver",
      deliveryState: "BC",
      deliveryZip: "V6B 1A1",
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
        vin: "4T1BF1FK5CU123456",
        condition: "running",
        transportType: "open",
      },
    ],
    status: "quote_requested",
    statusLabel: "Awaiting Quote",
    requestDate: "2025-01-10",
  },
  {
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
      pickupAddress: "789 Rue Saint-Denis",
      pickupCity: "Montreal",
      pickupState: "QC",
      pickupZip: "H2X 3L4",
      deliveryAddress: "321 17th Ave SW",
      deliveryCity: "Calgary",
      deliveryState: "AB",
      deliveryZip: "T2S 0A1",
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
  {
    id: "QT-2025-001236",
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
      pickupAddress: "555 Spring Garden Rd",
      pickupCity: "Halifax",
      pickupState: "NS",
      pickupZip: "B3J 3R4",
      deliveryAddress: "888 Portage Ave",
      deliveryCity: "Winnipeg",
      deliveryState: "MB",
      deliveryZip: "R3G 0P1",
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
    },
    status: "quote_accepted",
    statusLabel: "Quote Accepted",
    requestDate: "2025-01-05",
    responseDate: "2025-01-06",
    acceptedDate: "2025-01-07",
    generatedOrderIds: ["ORD-2025-789012"],
  },
  {
    id: "QT-2025-001237",
    route: {
      from: "Ottawa, ON",
      to: "Edmonton, AB",
      pickup: {
        address: "100 Rideau St, Ottawa, ON K1N 9J7",
        date: "2025-01-20",
        contact: "David Brown",
        phone: "(613) 555-0100",
      },
      delivery: {
        address: "200 Jasper Ave, Edmonton, AB T5J 3N4",
        date: "2025-01-28",
        contact: "Emma Taylor",
        phone: "(780) 555-0200",
      },
      pickupAddress: "100 Rideau St",
      pickupCity: "Ottawa",
      pickupState: "ON",
      pickupZip: "K1N 9J7",
      deliveryAddress: "200 Jasper Ave",
      deliveryCity: "Edmonton",
      deliveryState: "AB",
      deliveryZip: "T5J 3N4",
    },
    vehicles: [
      {
        id: "1",
        year: "2021",
        make: "Audi",
        model: "A4",
        vin: "WAUENAF41MA123456",
        condition: "running",
        transportType: "enclosed",
      },
      {
        id: "2",
        year: "2020",
        make: "Mercedes-Benz",
        model: "C-Class",
        vin: "55SWF4KB5LU123456",
        condition: "running",
        transportType: "enclosed",
      },
    ],
    pricing: {
      pricePerVehicle: 2100,
      totalPrice: 4200,
      validUntil: "2025-01-12",
    },
    status: "quote_rejected",
    statusLabel: "Quote Rejected",
    requestDate: "2025-01-03",
    responseDate: "2025-01-04",
    rejectedDate: "2025-01-05",
    rejectionReason: "Price too high",
  },
]

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  // Pagination state
  const [totalQuotes, setTotalQuotes] = useState(0)
  const [viewMode, setViewMode] = useState<"table" | "grid">("table")
  const itemsPerPage = 10
  const pagination = usePagination(totalQuotes, itemsPerPage)
  
  // Status counts state - fetched from server instead of calculated client-side
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    quote_requested: 0,
    quote_sent: 0,
    quote_accepted: 0,
    quote_rejected: 0,
    quote_expired: 0
  })
  
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()

  // Load quotes data and status counts
  const loadData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      setQuotes([])
      setTotalQuotes(0)
      setStatusCounts({
        all: 0,
        quote_requested: 0,
        quote_sent: 0,
        quote_accepted: 0,
        quote_rejected: 0,
        quote_expired: 0
      })
      return
    }
    setLoading(true)
    try {
      const backendStatus = mapUIStatusToBackend(statusFilter)
      console.log('Loading quotes with filter:', { statusFilter, backendStatus, userId: user.id })
      
      const result = await getQuotes(Number(user.id), backendStatus, {
        limit: itemsPerPage,
        offset: (pagination.currentPage - 1) * itemsPerPage,
        search: searchTerm,
        organizationId: user.organizationId
      })
      
      console.log('Quotes API result:', result)
      
      const transformedQuotes = result.quotes.map(transformQuoteForUI).map(quote => {
        // Add expiry information using comprehensive expiration logic for ALL quotes
        const expirationStatus = getQuoteExpirationStatus(quote.pricing?.validUntil, quote.status)
        
        return {
          ...quote,
          route: normalizeQuoteRoute((quote as any)?.route),
          expiresIn: expirationStatus.timeLeft,
          isUrgent: expirationStatus.isUrgent,
          isExpired: expirationStatus.isExpired,
          // Only change status to expired if shouldAutoTransition is true
          status: expirationStatus.shouldAutoTransition ? "quote_expired" as const : quote.status
        }
      })
      setQuotes(transformedQuotes)
      setTotalQuotes(result.total)
      
      // Load fresh status counts from the API
      await loadStatusCounts()
      
    } catch (error) {
      console.error('Failed to load quotes:', error)
      // Fallback to sample data on error
      setQuotes(sampleQuotes)
      setTotalQuotes(sampleQuotes.length)
      // Calculate counts from sample data
      setStatusCounts({
        all: sampleQuotes.length,
        quote_requested: sampleQuotes.filter(q => q.status === "quote_requested").length,
        quote_sent: sampleQuotes.filter(q => q.status === "quote_sent").length,
        quote_accepted: sampleQuotes.filter(q => q.status === "quote_accepted").length,
        quote_rejected: sampleQuotes.filter(q => q.status === "quote_rejected").length,
        quote_expired: sampleQuotes.filter(q => q.status === "quote_expired").length
      })
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.organizationId, statusFilter, pagination.currentPage, searchTerm, itemsPerPage])

  // Load status counts from API - simplified approach
  const loadStatusCounts = useCallback(async () => {
    if (!user?.id) return
    
    try {
      console.log('Loading status counts for user:', user.id)
      
      // Get all quotes first to calculate counts
      const allResult = await getQuotes(Number(user.id), undefined, {
        limit: 1000,
        offset: 0,
        organizationId: user.organizationId
      })
      console.log('All quotes result:', allResult)
      
      const allQuotes = allResult.quotes || []
      
      // Transform quotes to UI format first, then count by UI status
      const transformedQuotes = allQuotes.map(transformQuoteForUI).map(quote => {
        // Add expiry information using comprehensive expiration logic for ALL quotes
        const expirationStatus = getQuoteExpirationStatus(quote.pricing?.validUntil, quote.status)
        
        return {
          ...quote,
          route: normalizeQuoteRoute((quote as any)?.route),
          expiresIn: expirationStatus.timeLeft,
          isUrgent: expirationStatus.isUrgent,
          isExpired: expirationStatus.isExpired,
          // Only change status to expired if shouldAutoTransition is true
          status: expirationStatus.shouldAutoTransition ? "quote_expired" as const : quote.status
        }
      })
      
      // Calculate counts from the transformed quote data (same format as displayed)
      const counts = {
        all: transformedQuotes.length,
        quote_requested: transformedQuotes.filter(q => q.status === 'quote_requested').length,
        quote_sent: transformedQuotes.filter(q => q.status === 'quote_sent').length,
        quote_accepted: transformedQuotes.filter(q => q.status === 'quote_accepted').length,
        quote_rejected: transformedQuotes.filter(q => q.status === 'quote_rejected').length,
        quote_expired: transformedQuotes.filter(q => q.status === 'quote_expired').length
      }
      
      console.log('Calculated status counts:', counts)
      console.log('Sample raw quotes:', allQuotes.slice(0, 3).map(q => ({ id: q.quote_id, status: q.status })))
      console.log('Sample transformed quotes:', transformedQuotes.slice(0, 3).map(q => ({ id: q.id, status: q.status })))
      
      setStatusCounts(counts)
    } catch (error) {
      console.error('Failed to load status counts:', error)
      // Set counts to 0 on error so at least the UI shows something
      setStatusCounts({
        all: 0,
        quote_requested: 0,
        quote_sent: 0,
        quote_accepted: 0,
        quote_rejected: 0,
        quote_expired: 0
      })
    }
  }, [user?.id, user?.organizationId])

  useEffect(() => {
    if (!isAuthLoading) {
      loadData()
    }
  }, [statusFilter, user, isAuthLoading, pagination.currentPage, searchTerm, loadData])

  // Refresh counts when window gains focus (user returns from another tab/window)
  useEffect(() => {
    const handleFocus = () => {
      if (user?.id && !loading) {
        loadStatusCounts()
      }
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [user?.id, loading, loadStatusCounts])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    pagination.setCurrentPage(1) // Reset to first page when searching
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    pagination.setCurrentPage(1) // Reset to first page when filtering
  }

  const clearSearch = () => {
    setSearchTerm("")
    setStatusFilter("all")
    pagination.setCurrentPage(1) // Reset to first page when clearing
  }

  const handleViewQuote = (quote: Quote) => {
    router.push(`/quotes/${quote.id}`)
  }

  // Refresh data and counts (useful for when user returns from quote details)
  const refreshData = useCallback(async () => {
    await loadData()
  }, [loadData])

  const handleRequestNewQuote = () => {
    window.location.href = "/quote-request"
  }

  // Map frontend status to backend status for API calls
  const mapUIStatusToBackend = (uiStatus: string): string | undefined => {
    if (uiStatus === 'all') return undefined
    const mapping: Record<string, string> = {
      'quote_requested': 'requested',
      'quote_sent': 'sent',
      'quote_accepted': 'accepted',
      'quote_rejected': 'rejected',
      'quote_expired': 'sent' // Expired quotes are still 'sent' in backend, we handle expiry in frontend
    }
    return mapping[uiStatus] || uiStatus
  }

  // Get display name for status filter
  const getStatusDisplayName = (uiStatus: string): string => {
    const mapping: Record<string, string> = {
      'quote_requested': 'Awaiting',
      'quote_sent': 'Ready',
      'quote_accepted': 'Accepted',
      'quote_rejected': 'Rejected',
      'quote_expired': 'Expired'
    }
    return mapping[uiStatus] || uiStatus
  }

  const getStatusColor = (status: string, isExpired?: boolean, isUrgent?: boolean) => {
    // Override with expired styling if quote is expired
    if (isExpired || status === "quote_expired") {
      return "bg-red-100 text-red-800 border-red-200"
    }
    
    // Show urgent styling if quote is urgent but not expired
    if (isUrgent) {
      return "bg-orange-100 text-orange-800 border-orange-200"
    }
    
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

  const getCustomStatusLabel = (status: string, hasQuote: boolean, isExpired?: boolean) => {
    if (isExpired) {
      return "Expired"
    }
    
    if (status === "quote_requested" || (status === "quote_sent" && !hasQuote)) {
      return "Requested"
    }
    
    switch (status) {
      case "quote_sent":
        return "Ready"
      case "quote_accepted":
        return "Accepted"
      case "quote_rejected":
        return "Rejected"
      case "quote_expired":
        return "Expired"
      default:
        return "Requested"
    }
  }



  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        {/* Header - Responsive */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-left">
            <h1 className="text-2xl font-bold text-gray-900">Quotes</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your transport quote requests</p>
          </div>
          <Link
            href="/quote-request"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center px-4 py-2.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm w-full sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            Request New Quote
          </Link>
        </div>

        {/* Summary Cards - Responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <Card className="card">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Pending Quotes</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">
                    {statusCounts.quote_requested}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Awaiting response</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Ready to Review</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">
                    {statusCounts.quote_sent}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Action needed</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Eye className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card sm:col-span-2 lg:col-span-1">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Total Quote Value</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">
                    ${quotes.reduce((sum, q) => sum + (q.pricing?.totalPrice || 0), 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{statusCounts.all} quotes total</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Filters - Responsive */}
        <Card className="card">
          <CardContent className="p-4 sm:p-6">
            {/* Status Tabs - Responsive */}
            <div className="flex overflow-x-auto gap-2 mb-4 pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-x-visible sm:mx-0 sm:px-0 sm:pb-0">
              {[
                { key: "all", label: "All", count: statusCounts.all, icon: FileText },
                {
                  key: "quote_requested",
                  label: "Awaiting",
                  count: statusCounts.quote_requested,
                  icon: Clock,
                },
                {
                  key: "quote_sent",
                  label: "Ready",
                  count: statusCounts.quote_sent,
                  icon: Eye,
                },
                {
                  key: "quote_accepted",
                  label: "Accepted",
                  count: statusCounts.quote_accepted,
                  icon: CheckCircle,
                },
                {
                  key: "quote_rejected",
                  label: "Rejected",
                  count: statusCounts.quote_rejected,
                  icon: X,
                },
                {
                  key: "quote_expired",
                  label: "Expired",
                  count: statusCounts.quote_expired,
                  icon: AlertTriangle,
                },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusFilter(tab.key)}
                    className={`flex items-center justify-center space-x-1 sm:space-x-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span>{tab.label}</span>
                    <Badge variant="secondary" className="ml-1 text-xs">
                      {tab.count}
                    </Badge>
                  </Button>
                )
              })}
            </div>

            {/* Enhanced Search - Responsive */}
            <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by Quote ID, VIN, vehicle, route..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10 text-sm"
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

              {(searchTerm || statusFilter !== "all") && (
                <Button variant="outline" onClick={clearSearch} className="flex items-center justify-center bg-transparent w-full sm:w-auto">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter Summary - Responsive */}
            {(searchTerm || statusFilter !== "all") && (
              <div className="mt-3 text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                Showing {Math.min(itemsPerPage, totalQuotes)} of {totalQuotes} quotes
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${getStatusDisplayName(statusFilter)}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quotes Table - Responsive */}
        <Card className="card">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="flex items-center justify-between">
              <span className="text-xl sm:text-2xl font-bold text-gray-900">Quotes ({totalQuotes})</span>
              <div className="flex items-center gap-2">
                {/* View Toggle - Now visible on all screen sizes */}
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
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className={`rounded-l-none ${viewMode === "grid" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile Card View */}
            <div className="block sm:hidden">
              {loading ? (
                <div className="p-4 space-y-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={`mobile-loading-${index}`} className="bg-gray-50 rounded-lg p-4">
                      <div className="animate-pulse space-y-3">
                        <div className="flex justify-between">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                        </div>
                        <div className="h-3 bg-gray-200 rounded w-32"></div>
                        <div className="h-3 bg-gray-200 rounded w-48"></div>
                        <div className="h-3 bg-gray-200 rounded w-20"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : quotes.length > 0 ? (
                viewMode === "table" ? (
                  // Mobile Table View
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                            Quote ID
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-44">
                            Vehicle
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-48">
                            Route
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                            Status
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                            Amount
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {quotes.map((quote: Quote) => (
                          <tr key={quote.id} className="hover:bg-gray-50">
                            <td className="py-3 px-3 w-40">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  <p className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer truncate">
                                    {quote.id}
                                  </p>
                                  <div className="flex items-center text-xs text-gray-400">
                                    <Calendar className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span className="text-xs truncate">{formatDateTime(quote.requestDate)}</span>
                                  </div>
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-44">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  <p className="text-xs font-medium text-gray-900 truncate">
                                    {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}{quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}
                                    {quote.vehicles.length > 1 && ` +${quote.vehicles.length - 1}`}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">
                                    VIN: {quote.vehicles[0].vin}
                                  </p>
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-48">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center text-xs text-gray-600">
                                    <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span 
                                      className="whitespace-normal break-words" 
                                      title={`${quote.route.pickupAddress && quote.route.pickupCity ? (
                                        `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                      ) : quote.route.pickup.address} → ${
                                        quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                          `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                        ) : quote.route.delivery.address
                                      }`}
                                    >
                                      {quote.route.pickupAddress && quote.route.pickupCity ? (
                                        `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                      ) : quote.route.pickup.address} → {
                                        quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                          `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                        ) : quote.route.delivery.address
                                      }
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-20">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <Badge
                                  className={`${getStatusColor(quote.status)} text-xs px-2 py-1 whitespace-nowrap`}
                                >
                                  {getCustomStatusLabel(quote.status, !!quote.pricing, quote.isExpired)}
                                </Badge>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-24">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="text-xs text-gray-900">
                                  {quote.pricing ? (
                                    <>
                                      <p className="text-xs font-medium text-gray-900 whitespace-nowrap">
                                        ${quote.pricing.totalPrice.toLocaleString()}
                                      </p>
                                      {(() => {
                                        const durationInfo = getQuoteDurationInfo(
                                          quote.requestDate,
                                          quote.responseDate || quote.acceptedDate || quote.rejectedDate,
                                          quote.status
                                        )
                                        return (
                                          <p className="text-xs whitespace-nowrap text-gray-500">
                                            {durationInfo.duration}
                                          </p>
                                        )
                                      })()}
                                    </>
                                  ) : (
                                    <span className="text-gray-400 italic text-xs">Pending</span>
                                  )}
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-16">
                              <Link
                                href={`/quotes/${quote.id}`}
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center px-2 py-1 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                                title="View Details"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  // Grid View for Mobile
                  <div className="p-4">
                    <div className="grid grid-cols-1 gap-4">
                      {quotes.map((quote: Quote) => (
                        <div key={quote.id} className="border border-gray-300 rounded-lg p-4 space-y-3 bg-white">
                          {/* Quote ID and Status */}
                          <div className="flex justify-between items-start">
                            <Link
                              href={`/quotes/${quote.id}`}
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-blue-600 hover:text-blue-800"
                            >
                              {quote.id}
                            </Link>
                            <Badge
                              className={`${getStatusColor(quote.status)} text-xs px-2 py-1`}
                            >
                              {getCustomStatusLabel(quote.status, !!quote.pricing, quote.isExpired)}
                            </Badge>
                          </div>

                          {/* Vehicle Info */}
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Vehicle</p>
                            <p className="text-sm font-medium text-gray-900">
                              {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}{quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}
                              {quote.vehicles.length > 1 && ` +${quote.vehicles.length - 1} more`}
                            </p>
                            <p className="text-xs text-gray-600">VIN: {quote.vehicles[0].vin}</p>
                          </div>

                          {/* Route Info */}
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Route</p>
                            <div className="text-sm text-gray-900">
                              <div className="flex items-start">
                                <MapPin className="h-3 w-3 mr-1 flex-shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs leading-tight">
                                    <div className="truncate">
                                      {quote.route.pickupAddress && quote.route.pickupCity ? (
                                        `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                      ) : quote.route.pickup.address}
                                    </div>
                                    <div className="flex items-center mt-1">
                                      <span className="text-gray-400 mr-1">→</span>
                                      <div className="truncate">
                                        {quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                          `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                        ) : quote.route.delivery.address}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {quote.status !== "quote_requested" && quote.route.pickup.date && (
                              <p className="text-xs text-gray-600 mt-1">
                                Pickup: {quote.route.pickup.date}
                              </p>
                            )}
                          </div>

                          {/* Price and Days Active */}
                          <div className="flex justify-between items-center mb-2">
                            <div>
                              <p className="text-xs text-gray-500">Amount</p>
                              <p className="text-sm font-medium text-gray-900">
                                {quote.pricing ? `$${quote.pricing.totalPrice.toLocaleString()}` : <span className="text-gray-400 italic">Pending</span>}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-gray-500">Duration</p>
                              <p className="text-sm font-medium">
                                {(() => {
                                  const durationInfo = getQuoteDurationInfo(
                                    quote.requestDate,
                                    quote.responseDate || quote.acceptedDate || quote.rejectedDate,
                                    quote.status
                                  )
                                  return durationInfo.duration
                                })()}
                              </p>
                            </div>
                          </div>

                          {/* Vehicle Count */}
                          <div className="flex items-center text-sm text-gray-700 mb-2">
                            <Car className="h-4 w-4 mr-1 text-gray-400" />
                            {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                          </div>

                          {/* Date and Action */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                            <div className="flex items-center text-xs text-gray-500">
                              <Calendar className="h-3 w-3 mr-1" />
                              {formatDateTime(quote.requestDate)}
                            </div>
                            <Link
                              href={`/quotes/${quote.id}`}
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              ) : (
                <div className="text-center py-12 px-4">
                  <div className="text-gray-400 mb-4">
                    <Package className="h-12 w-12 mx-auto" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm || statusFilter !== "all"
                      ? "Try adjusting your search or filter criteria."
                      : "You haven't requested any quotes yet."}
                  </p>
                  {searchTerm || statusFilter !== "all" ? (
                    <Button variant="outline" onClick={clearSearch}>
                      <X className="h-4 w-4 mr-2" />
                      Clear Filters
                    </Button>
                  ) : (
                    <Link
                      href="/quote-request"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Request Your First Quote
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Desktop/Tablet Table View */}
            <div className="hidden sm:block">
            {viewMode === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider w-48">
                      Quote Details
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vehicle
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Route
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quote Status
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      # Vehicles
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Days Active
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    // Loading skeleton rows
                    Array.from({ length: 3 }).map((_, index) => (
                      <tr key={`loading-${index}`} className="h-16">
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-20"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-28"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-36"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-6 bg-gray-200 rounded w-16"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-20"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-16"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-20"></div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="animate-pulse">
                            <div className="h-8 bg-gray-200 rounded w-16"></div>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : quotes.map((quote: Quote) => (
                    <tr
                      key={quote.id}
                      className="hover:bg-gray-50 h-16"
                    >
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight whitespace-nowrap">
                              {quote.id}
                            </p>
                            <div className="flex items-center text-xs text-gray-400 leading-tight">
                              <Calendar className="h-3 w-3 mr-1" />
                              {formatDateTime(quote.requestDate)}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[200px]">
                              {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}{quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}
                              {quote.vehicles.length > 1 && ` +${quote.vehicles.length - 1} more`}
                            </p>
                            <p className="text-xs text-gray-500 leading-tight truncate max-w-[200px]">
                              VIN: {quote.vehicles[0].vin}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center text-sm text-gray-600 leading-tight">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span 
                                className="whitespace-normal break-words" 
                                title={`${quote.route.pickupAddress && quote.route.pickupCity ? (
                                  `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                ) : quote.route.pickup.address} → ${
                                  quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                    `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                  ) : quote.route.delivery.address
                                }`}
                              >
                                {quote.route.pickupAddress && quote.route.pickupCity ? (
                                  `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                ) : quote.route.pickup.address} → {
                                  quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                    `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                  ) : quote.route.delivery.address
                                }
                              </span>
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <Badge
                            className={`status-badge ${getStatusColor(quote.status, quote.isExpired, quote.isUrgent)} text-xs px-2 py-1 whitespace-nowrap`}
                          >
                            {getCustomStatusLabel(quote.status, !!quote.pricing, quote.isExpired)}
                          </Badge>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="flex items-center text-sm text-gray-900 leading-tight">
                            <Car className="h-4 w-4 mr-1 text-gray-400" />
                            {quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="text-sm text-gray-900 leading-tight">
                            {quote.pricing ? (
                              <p className="text-sm font-medium text-gray-900 leading-tight">
                                ${quote.pricing.totalPrice.toLocaleString()}
                              </p>
                            ) : (
                              <span className="text-gray-400 italic">Pending</span>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <div className="text-sm text-gray-900 leading-tight">
                            {(() => {
                              const durationInfo = getQuoteDurationInfo(
                                quote.requestDate,
                                quote.responseDate || quote.acceptedDate || quote.rejectedDate,
                                quote.status
                              )
                              
                              if (durationInfo.isActive) {
                                // Quote is still active - show duration in blue
                                return (
                                  <span className="text-sm font-medium text-blue-600">
                                    {durationInfo.duration}
                                  </span>
                                )
                              } else {
                                // Quote is completed (accepted/rejected) - show final duration in gray
                                return (
                                  <span className="text-sm font-medium text-gray-700">
                                    {durationInfo.duration}
                                  </span>
                                )
                              }
                            })()}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-6">
                        <Link
                          href={`/quotes/${quote.id}`}
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center h-8 px-3 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {!loading && quotes.length === 0 && quotes.length > 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-500">
                        No quotes match your current filters
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            ) : (
              /* Grid View */
              <div className="p-6">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quotes.map((quote: Quote) => (
                      <div
                        key={quote.id}
                        className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200"
                      >
                        <div className="p-4">
                          {/* Header with ID and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/quotes/${quote.id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                {quote.id}
                              </Link>
                            </div>
                            <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColor(quote.status, quote.isExpired, quote.isUrgent)} text-xs px-2 py-1`}>
                              {getCustomStatusLabel(quote.status, !!quote.pricing, quote.isExpired)}
                            </div>
                          </div>

                          {/* Customer info */}
                          <div className="mb-2">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {quote.customer?.first_name} {quote.customer?.last_name}
                            </p>
                            {quote.customer?.company && (
                              <p className="text-xs text-gray-500 truncate">{quote.customer.company}</p>
                            )}
                          </div>

                          {/* Vehicle info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Package className="h-3 w-3 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">
                                {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}{quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}
                                {quote.vehicles.length > 1 && ` +${quote.vehicles.length - 1} more`}
                              </p>
                              <p className="text-xs text-gray-500">VIN: {quote.vehicles[0].vin}</p>
                            </div>
                          </div>

                          {/* Route info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs text-gray-700 leading-tight">
                                <div className="truncate">
                                  {quote.route.pickupAddress && quote.route.pickupCity ? (
                                    `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                                  ) : quote.route.pickup.address}
                                </div>
                                <div className="flex items-center mt-1">
                                  <span className="text-gray-400 mr-1">→</span>
                                  <div className="truncate">
                                    {quote.route.deliveryAddress && quote.route.deliveryCity ? (
                                      `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                                    ) : quote.route.delivery.address}
                                  </div>
                                </div>
                              </div>
                              {quote.status !== "quote_requested" && quote.route.pickup.date && (
                                <p className="text-xs text-gray-500 mt-1">Pickup: {quote.route.pickup.date}</p>
                              )}
                            </div>
                          </div>

                          {/* Pricing and Days Active info */}
                          <div className="flex justify-between items-center mb-3">
                            <div>
                              <p className="text-xs text-gray-500">Amount</p>
                              <p className="text-sm font-medium">
                                {quote.pricing ? `$${quote.pricing.totalPrice.toLocaleString()}` : "Pending"}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Duration</p>
                              <p className="text-sm font-medium">
                                {(() => {
                                  const durationInfo = getQuoteDurationInfo(
                                    quote.requestDate,
                                    quote.responseDate || quote.acceptedDate || quote.rejectedDate,
                                    quote.status
                                  )
                                  return durationInfo.duration
                                })()}
                              </p>
                            </div>
                          </div>

                          {/* Vehicle count */}
                          <div className="flex items-center mb-2">
                            <Car className="h-4 w-4 text-gray-400 mr-2" />
                            <p className="text-sm text-gray-700">{quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""}</p>
                          </div>

                          {/* Action buttons */}
                          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              {formatDateTime(quote.requestDate)}
                            </div>
                            <div className="flex space-x-1">
                              <Link
                                href={`/quotes/${quote.id}`}
                                className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-7 px-2 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!loading && quotes.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "You haven't requested any quotes yet."}
                </p>
                {searchTerm || statusFilter !== "all" ? (
                  <Button variant="outline" onClick={clearSearch}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Link
                    href="/quote-request"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Request Your First Quote
                  </Link>
                )}
              </div>
            )}
            </div>
          </CardContent>
        </Card>

        {/* Pagination Controls */}
        <Pagination
          currentPage={pagination.currentPage}
          totalItems={totalQuotes}
          itemsPerPage={itemsPerPage}
          onPageChange={pagination.handlePageChange}
          itemName="quotes"
          loading={loading}
        />
      </div>

      {/* Quote Details Modal */}
      <QuoteDetailsModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} selectedQuote={selectedQuote as any} />
    </DashboardLayout>
  )
}
