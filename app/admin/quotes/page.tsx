"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
// import DashboardLayout from "@/components/layout/dashboard-layout"
import DashboardLayout from "@/components/layout/admin-layout";
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useAdminQuotes, useQuoteStats, AdminQuote } from "@/lib/api/admin-quotes"
import { useIsMobile } from "@/hooks/use-mobile"
import { getQuoteExpirationStatus, formatExpirationDate } from "@/lib/utils/quote-expiration"
import { toast } from "sonner"
import {
  Search,
  Filter,
  Plus,
  Eye,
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
  Phone,
  Car,
  X,
  Grid,
  LayoutList,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Table,
  Trash2
} from "lucide-react"

// Margin calculation functions (similar to orders page)
const getMarginColor = (margin: number) => {
  if (margin > 0) return "text-green-600"  // Green for profit
  if (margin < 0) return "text-red-600"    // Red for loss
  return "text-gray-400"                   // Gray for zero margin
}

const calculateMarginPercentage = (customerPrice: number, carrierCost: number): number => {
  if (!customerPrice || customerPrice <= 0 || !carrierCost || carrierCost <= 0) {
    return 0;
  }
  const profit = customerPrice - carrierCost;
  const marginPercentage = (profit / customerPrice) * 100;
  return Math.round(marginPercentage * 100) / 100; // Round to 2 decimal places
}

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

const formatVehicleName = (vehicle: AdminQuote["vehicles"][number] | undefined) => {
  if (!vehicle) return "No vehicle data"
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.type ? ` ${vehicle.type}` : ""}`.trim()
}

const formatCityState = (city?: string, state?: string) => {
  const parts = [city, state].filter(Boolean)
  return parts.length ? parts.join(", ") : "N/A"
}

const getQuoteRouteSummary = (quote: AdminQuote) => {
  const pickup = formatCityState(
    quote.pickup_city || quote.route?.pickup?.city,
    quote.pickup_state || quote.route?.pickup?.state
  )
  const delivery = formatCityState(
    quote.delivery_city || quote.route?.delivery?.city,
    quote.delivery_state || quote.route?.delivery?.state
  )

  return `${pickup} \u2192 ${delivery}`
}

function AdminQuotesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isMobile = useIsMobile()
  
  // Initialize state from URL parameters
  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams?.get('page')
    return page ? parseInt(page, 10) : 1
  })
  const [pageSize, setPageSize] = useState(() => {
    const limit = searchParams?.get('limit')
    return limit ? parseInt(limit, 10) : 10
  })
  
  // API integration
  const {
    quotes: apiQuotes,
    pagination,
    filters: apiFilters,
    currentFilters,
    loading,
    error,
    updateFilters,
    performBulkActionAndRefresh,
    clearFilters: clearApiFilters
  } = useAdminQuotes({
    page: currentPage,
    limit: pageSize,
    sort_by: 'created_at',
    sort_order: 'desc'
  })
  
  const { stats } = useQuoteStats()
  
  // Local state for UI
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const [openVehiclePopover, setOpenVehiclePopover] = useState<string | number | null>(null)
  const [searchTerm, setSearchTerm] = useState(() => searchParams?.get('search') || "")
  const [statusFilter, setStatusFilter] = useState(() => searchParams?.get('status') || "all")
  const [vaFilter, setVaFilter] = useState(() => searchParams?.get('assigned_va') || "all")
  const [carrierFilter, setCarrierFilter] = useState(() => {
    const carrier = searchParams?.get('carrier') || ""
    return decodeURIComponent(carrier)
  })
  const [showColumnCustomizer, setShowColumnCustomizer] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTargetQuoteIds, setDeleteTargetQuoteIds] = useState<number[]>([])
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    quoteDetails: true,
    customer: true,
    vehicle: true,
    route: true,
    amount: true,
    margin: true,
    daysActive: true,
    status: true,
    actions: true
  })

  
  // Use API quotes or fallback to empty array
  const quotes = apiQuotes || []
  
  // Sync local filters with API when they change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Map UI filter keys to database statuses
      const statusMapping: Record<string, string> = {
        'quote_requested': 'REQUESTED',
        'sourcing_rates': 'SOURCING_RATES',
        'ready_for_review': 'READY_FOR_REVIEW',
        'carrier_assigned': 'CARRIER_ASSIGNED',
        'quote_sent': 'SENT',
        'quote_accepted': 'ACCEPTED',
        'quote_rejected': 'REJECTED',
        'quote_cancelled': 'CANCELLED'
      }
      
      const dbStatus = statusFilter !== "all" ? statusMapping[statusFilter] || statusFilter : undefined
      
      updateFilters({
        search: searchTerm?.trim() || undefined,
        status: dbStatus,
        assigned_va: vaFilter !== "all" ? vaFilter : undefined,
        carrier: carrierFilter?.trim() || undefined
      })
    }, 500) // Debounce API calls
    
    return () => clearTimeout(timeoutId)
  }, [searchTerm, statusFilter, vaFilter, carrierFilter]) // Removed updateFilters from dependencies
  
  const filteredQuotes = quotes // API handles filtering
  const hasActiveFilters = Boolean(searchTerm || statusFilter !== "all" || vaFilter !== "all" || carrierFilter)

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    updateUrlParams({ search: term, page: 1 }) // Reset to page 1 when searching
  }

  const handleStatusFilter = (status: string) => {
    // Map UI filter keys to database statuses (uppercase)
    const statusMapping: Record<string, string> = {
      'quote_requested': 'REQUESTED',
      'sourcing_rates': 'SOURCING_RATES',
      'ready_for_review': 'READY_FOR_REVIEW',
      'carrier_assigned': 'CARRIER_ASSIGNED',
      'quote_sent': 'SENT',
      'quote_accepted': 'ACCEPTED',
      'quote_rejected': 'REJECTED',
      'quote_cancelled': 'CANCELLED'
    }
    
    const dbStatus = status === 'all' ? 'all' : statusMapping[status] || status
    setStatusFilter(status)
    updateUrlParams({ status: dbStatus, page: 1 }) // Reset to page 1 when filtering
  }

  // Helper function to get display status for filter summary
  const getDisplayStatus = (statusFilter: string) => {
    const statusLabels: Record<string, string> = {
      'quote_requested': 'New Requests',
      'sourcing_rates': 'Sourcing',
      'ready_for_review': 'Ready for Review',
      'carrier_assigned': 'Carrier Assigned',
      'quote_sent': 'Awaiting Response',
      'quote_accepted': 'Accepted',
      'quote_rejected': 'Declined',
      'quote_cancelled': 'Cancelled'
    }
    return statusLabels[statusFilter] || statusFilter
  }

  const handleVaFilter = (va: string) => {
    setVaFilter(va)
    updateUrlParams({ assigned_va: va, page: 1 }) // Reset to page 1 when filtering
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setVaFilter("all")
    updateUrlParams({ search: null, status: null, assigned_va: null, page: 1 })
    clearApiFilters()
  }

  const getStatusColor = (status: string, expirationStatus?: any) => {
    // Override with expired styling if quote is expired
    if (expirationStatus?.isExpired) {
      return "bg-red-100 text-red-800 border-red-200"
    }
    
    // Show urgent styling if quote is urgent but not expired
    if (expirationStatus?.isUrgent) {
      return "bg-orange-100 text-orange-800 border-orange-200"
    }
    
    switch (status) {
      case "requested":
        return "bg-amber-100 text-amber-800 border-amber-200"
      case "sourcing_rates":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "ready_for_review":
        return "bg-purple-100 text-purple-800 border-purple-200"
      case "carrier_assigned":
        return "bg-indigo-100 text-indigo-800 border-indigo-200"
      case "sent":
        return "bg-indigo-100 text-indigo-800 border-indigo-200"
      case "accepted":
        return "bg-emerald-100 text-emerald-800 border-emerald-200"
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200"
      case "expired":
        return "bg-gray-100 text-gray-800 border-gray-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }




  const toggleQuoteSelection = (quoteId: string) => {
    setSelectedQuotes((prev) => (prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [...prev, quoteId]))
  }

  const toggleAllQuotes = () => {
    setSelectedQuotes(
      selectedQuotes.length === filteredQuotes.length
        ? []
        : filteredQuotes.map((q) => String(q.id))
    )
  }

  const handleDeleteQuote = (quoteId: number) => {
    setDeleteTargetQuoteIds([quoteId])
    setDeleteOpen(true)
  }

  // Column customization handlers
  const toggleColumnVisibility = (columnKey: string) => {
    // Ensure at least one column remains visible (excluding Actions column)
    const currentVisibleCount = Object.entries(visibleColumns).filter(([key, value]) => key !== 'actions' && value).length
    if (currentVisibleCount <= 1 && visibleColumns[columnKey as keyof typeof visibleColumns] && columnKey !== 'actions') {
      return // Don't allow hiding the last visible column (excluding Actions)
    }
    
    // Allow Actions column to be toggled freely
    if (columnKey === 'actions') {
      setVisibleColumns(prev => ({
        ...prev,
        [columnKey]: !prev[columnKey as keyof typeof visibleColumns]
      }))
      return
    }
    
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey as keyof typeof visibleColumns]
    }))
  }

  const toggleAllColumns = () => {
    const currentVisibleCount = Object.values(visibleColumns).filter(Boolean).length
    const allVisible = currentVisibleCount === Object.keys(visibleColumns).length
    
    if (allVisible) {
      // If all are visible, hide all except Quote Details column
      setVisibleColumns({
        quoteDetails: true, // Keep Quote Details selected by default
        customer: false,
        vehicle: false,
        route: false,
        amount: false,
        margin: false,
        daysActive: false,
        status: false,
        actions: false // Also uncheck Actions column
      })
    } else {
      // If not all are visible, show all
      setVisibleColumns({
        quoteDetails: true,
        customer: true,
        vehicle: true,
        route: true,
        amount: true,
        margin: true,
        daysActive: true,
        status: true,
        actions: true
      })
    }
  }

  const handleBulkAction = async (action: string) => {
    if (selectedQuotes.length === 0) {
      toast.error("Please select quotes first")
      return
    }

    if (action === "bulk_delete") {
      setDeleteTargetQuoteIds([])
      setDeleteOpen(true)
      return
    }
    
    try {
      const quote_ids = selectedQuotes.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
      const actionMap: Record<string, any> = {
        assign_va: "bulk_assign_va",
        source_rates: "bulk_source_rates",
        send_quotes: "bulk_send_quotes",
        bulk_delete: "bulk_delete",
      }
      
      const response = await performBulkActionAndRefresh({
        action: actionMap[action] || action,
        quote_ids,
        admin_notes: `Bulk action: ${action}`
      })
      
      if (response.success) {
        setSelectedQuotes([]) // Clear selection
        toast.success(response.message || "Bulk action completed")
      }
    } catch (error) {
      console.error('Bulk action error:', error)
      toast.error('Failed to perform bulk action')
    }
  }

  // Auto-switch to tiles on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode("tiles")
    } else {
      setViewMode("table")
    }
  }, [isMobile])

  // Update URL parameters while maintaining state
  const updateUrlParams = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams?.toString() || '')
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '' || value === 'all') {
        params.delete(key)
      } else {
        params.set(key, value.toString())
      }
    })
    
    router.replace(`/admin/quotes?${params.toString()}`, { scroll: false })
  }

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    updateUrlParams({ page: page })
    // useAdminQuotes will automatically trigger API call when currentPage changes
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    updateUrlParams({ page: 1, limit: size })
    // useAdminQuotes will automatically trigger API call when pageSize and currentPage change
  }

  // Calculate pagination info
  const totalPages = pagination?.total_pages || 0
  const totalItems = pagination?.total_items || 0
  const startIndex = ((currentPage - 1) * pageSize) + 1
  const endIndex = Math.min(startIndex + pageSize - 1, totalItems)




  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open)
            if (!open) setDeleteTargetQuoteIds([])
          }}
          title={`Delete ${(deleteTargetQuoteIds.length || selectedQuotes.length)} quote(s)?`}
          description="This will soft-delete selected quotes and their related orders/invoices."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            try {
              const quote_ids = (
                deleteTargetQuoteIds.length > 0
                  ? deleteTargetQuoteIds
                  : selectedQuotes.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
              )
              const response = await performBulkActionAndRefresh({
                action: "bulk_delete",
                quote_ids,
                admin_notes: "Bulk action: bulk_delete"
              })
              if (response.success) {
                setSelectedQuotes((prev) => prev.filter((id) => !quote_ids.includes(Number(id))))
                setDeleteTargetQuoteIds([])
                toast.success(response.message || "Quotes deleted")
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("sidebar-counts:refresh"))
                }
                return
              }
              toast.error("Failed to delete selected quotes")
            } catch (error) {
              console.error("Bulk delete quotes error:", error)
              toast.error("Failed to delete selected quotes")
            }
          }}
        />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Quote Management
              {carrierFilter && (
                <span className="text-lg font-normal text-blue-600 ml-2">
                  - {carrierFilter}
                </span>
              )}
            </h1>
            <p className="text-gray-600 mt-1">
              {carrierFilter 
                ? `Showing quotes for carrier: ${carrierFilter}`
                : "Manage transport quote requests and responses"
              }
            </p>
          </div>
          <Link
            href="/admin/quote-request"
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Quote
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">New Requests</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.pending_quotes || 0}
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
                    {stats?.sent_quotes || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Action needed</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Conversion Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.conversion_rate != null ? `${stats.conversion_rate}%` : "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Accepted vs declined + expired</p>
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
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.avg_response_time != null ? `${stats.avg_response_time}hrs` : "—"}
                  </p>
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
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: hasActiveFilters ? (pagination?.total_items || quotes.length) : (pagination?.total_all_items || pagination?.total_items || quotes.length), icon: FileText },
                {
                  key: "quote_requested",
                  label: "New Requests",
                  count: apiFilters?.status_counts?.requested || 0,
                  icon: AlertCircle,
                },
                {
                  key: "sourcing_rates",
                  label: "Sourcing",
                  count: apiFilters?.status_counts?.sourcing_rates || 0,
                  icon: Search,
                },
                {
                  key: "ready_for_review",
                  label: "Ready for Review",
                  count: apiFilters?.status_counts?.ready_for_review || 0,
                  icon: Clock,
                },
                {
                  key: "carrier_assigned",
                  label: "Carrier Assigned",
                  count: apiFilters?.status_counts?.carrier_assigned || 0,
                  icon: CheckCircle,
                },
                {
                  key: "quote_sent",
                  label: "Awaiting Response",
                  count: apiFilters?.status_counts?.sent || 0,
                  icon: Clock,
                },
                {
                  key: "quote_accepted",
                  label: "Accepted",
                  count: apiFilters?.status_counts?.accepted || 0,
                  icon: CheckCircle,
                },
                {
                  key: "quote_rejected",
                  label: "Declined",
                  count: apiFilters?.status_counts?.rejected || 0,
                  icon: X,
                },
                {
                  key: "quote_cancelled",
                  label: "Cancelled",
                  count: apiFilters?.status_counts?.cancelled || 0,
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
                    disabled={loading}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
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
                  onChange={(e) => handleVaFilter(e.target.value)}
                  disabled={loading}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="all">All VAs</option>
                  <option value="Unassigned">Unassigned</option>
                  {(apiFilters?.available_vas || []).map((va) => (
                    <option key={va} value={va}>
                      {va}
                    </option>
                  ))}
                </select>



                {(searchTerm || statusFilter !== "all" || vaFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} disabled={loading} className="flex items-center bg-transparent">
                    {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || vaFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Filtering quotes...</span>
                  </div>
                ) : (
                  <>
                    Showing {filteredQuotes.length} of {pagination?.total_items || 0} quotes
                    {searchTerm && ` matching "${searchTerm}"`}
                    {statusFilter !== "all" && ` with status "${getDisplayStatus(statusFilter)}"`}
                    {vaFilter !== "all" && ` assigned to "${vaFilter}"`}
                  </>
                )}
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
                  <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleBulkAction("bulk_delete")}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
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
              <span>
                Quotes
                {!loading && ` (${hasActiveFilters ? (pagination?.total_items || filteredQuotes.length) : (pagination?.total_all_items || pagination?.total_items || filteredQuotes.length)})`}
              </span>
              <div className="flex items-center gap-2">
                {/* Customize Table Button - only show in table view */}
                {viewMode === "table" && (
                  <div className="relative">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowColumnCustomizer(true)}
                      className="flex items-center gap-2"
                    >
                      <Table className="h-4 w-4" />
                      Customize Table
                    </Button>
                    
                    {/* Column Customizer Dropdown */}
                    {showColumnCustomizer && (
                      <div 
                        className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl w-64 border border-gray-200 z-50"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="p-4">
                          {/* Header */}
                          <div className="text-center mb-4">
                            <h3 className="text-base font-semibold text-gray-900">Customize table</h3>
                          </div>
                          
                          {/* Column List */}
                          <div className="space-y-3 mb-4">
                            {[
                              { key: 'quoteDetails', label: 'Quote Details' },
                              { key: 'customer', label: 'Customer' },
                              { key: 'vehicle', label: 'Vehicle' },
                              { key: 'route', label: 'Route' },
                              { key: 'amount', label: 'Amount' },
                              { key: 'margin', label: 'Margin' },
                              { key: 'daysActive', label: 'Days Active' },
                              { key: 'status', label: 'Status' },
                              { key: 'actions', label: 'Actions' }
                            ].map((column) => {
                              const isVisible = visibleColumns[column.key as keyof typeof visibleColumns]
                              const currentVisibleCount = Object.entries(visibleColumns).filter(([key, value]) => key !== 'actions' && value).length
                              const canToggle = column.key === 'actions' || (currentVisibleCount > 1 || !isVisible)
                              
                              return (
                                <div key={column.key} className="flex items-center space-x-3">
                                  <button
                                    onClick={() => canToggle && toggleColumnVisibility(column.key)}
                                    disabled={!canToggle}
                                    className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                                      isVisible 
                                        ? 'bg-blue-600 border-blue-600' 
                                        : 'border-gray-300 hover:border-gray-400'
                                    } ${!canToggle ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                                  >
                                    {isVisible && (
                                      <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                    )}
                                  </button>
                                  <span className="text-sm text-gray-900 flex-1">
                                    {column.label}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                          
                          {/* Footer */}
                          <div className="flex justify-end pt-2 border-t border-gray-100">
                            <button
                              onClick={toggleAllColumns}
                              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                            >
                              {Object.values(visibleColumns).filter(Boolean).length === Object.keys(visibleColumns).length 
                                ? 'Unselect All' 
                                : 'Select All'
                              }
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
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
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                  <p className="text-sm text-gray-600">Loading quotes...</p>
                </div>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <div className="text-red-400 mb-4">
                  <AlertCircle className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading quotes</h3>
                <p className="text-gray-500 mb-4">
                  {error || "There was an error loading the quotes. Please try again."}
                </p>
                <Button variant="outline" onClick={() => window.location.reload()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </div>
            ) : filteredQuotes.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm || statusFilter !== "all" || vaFilter !== "all"
                    ? "No quotes match your filters"
                    : "No quotes found"}
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || vaFilter !== "all"
                    ? "Try adjusting your search terms or filter criteria to find more quotes."
                    : "Quotes will appear here as they are requested by customers."}
                </p>
                {searchTerm || statusFilter !== "all" || vaFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Link
                    href="/admin/quote-request"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors font-medium text-sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Manual Quote
                  </Link>
                )}
              </div>
            ) : viewMode === "table" ? (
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
                      {visibleColumns.quoteDetails && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Quote Details
                        </th>
                      )}
                      {visibleColumns.customer && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Customer
                        </th>
                      )}
                      {visibleColumns.vehicle && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Vehicle
                        </th>
                      )}
                      {visibleColumns.route && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Route
                        </th>
                      )}
                      {visibleColumns.amount && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                      )}
                      {visibleColumns.margin && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Margin
                        </th>
                      )}
                      {visibleColumns.daysActive && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Days Active
                        </th>
                      )}
                      {visibleColumns.status && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                      )}
                      {visibleColumns.actions && (
                        <th className="relative py-3 px-6">
                          <span className="sr-only">Actions</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredQuotes.map((quote) => (
                      <tr
                        key={quote.quote_id || quote.id}
                        className={`hover:bg-gray-50 h-16 ${selectedQuotes.includes(String(quote.id)) ? "bg-blue-50" : ""}`}
                      >
                        <td className="py-3 px-6">
                          <input
                            type="checkbox"
                            checked={selectedQuotes.includes(String(quote.id))}
                            onChange={() => toggleQuoteSelection(String(quote.id))}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        {visibleColumns.quoteDetails && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center space-x-2">
                                  <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[120px]">
                                    {quote.quote_id || quote.id}
                                  </p>
                                </div>
                                <div className="flex items-center text-xs text-gray-400 leading-tight">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  {quote.request_date || new Date(quote.created_at).toLocaleDateString()}
                                </div>
                              </div>
                            </Link>
                          </td>
                        )}
                        {visibleColumns.customer && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <Link
                                  href={`/admin/customers/${quote.customer?.id}`}
                                  className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                >
                                  <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                                    {quote.customer?.name || 'Unknown Customer'}
                                  </p>
                                </Link>
                                {typeof quote.customer?.contact?.phone === "string" && quote.customer?.contact?.phone.trim().toUpperCase() !== "N/A" && (
                                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                                    <Phone className="h-3 w-3" />
                                    <span className="truncate max-w-[100px]">{quote.customer?.contact?.phone}</span>
                                  </div>
                                )}
                              </div>
                            </Link>
                          </td>
                        )}
                        {visibleColumns.vehicle && (
                          <td className="py-3 px-6">
                            <div className="space-y-1.5">
                              <Link
                                href={`/admin/quotes/${quote.quote_id || quote.id}`}
                                className="block"
                              >
                                <p className="text-sm font-semibold text-gray-900 leading-tight">
                                  {formatVehicleName(quote.vehicles?.[0])}
                                </p>
                                <p className="text-xs text-gray-500 leading-tight">
                                  VIN: {quote.vehicles?.[0]?.vin || "N/A"}
                                </p>
                              </Link>
                              {(quote.vehicles?.length || 0) > 1 && (
                                <Popover
                                  open={openVehiclePopover === (quote.quote_id || quote.id)}
                                  onOpenChange={(open) =>
                                    setOpenVehiclePopover(open ? (quote.quote_id || quote.id) : null)
                                  }
                                >
                                  <PopoverTrigger asChild>
                                    <button
                                      type="button"
                                      className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                                    >
                                      +{(quote.vehicles?.length || 1) - 1} more vehicle{(quote.vehicles?.length || 0) - 1 > 1 ? "s" : ""}
                                    </button>
                                  </PopoverTrigger>
                                  <PopoverContent align="start" className="w-[320px] p-0">
                                    <div className="p-3 border-b border-gray-100">
                                      <p className="text-sm font-semibold text-gray-900">
                                        All Vehicles ({quote.vehicles?.length || 0})
                                      </p>
                                    </div>
                                    <div className="max-h-72 overflow-y-auto">
                                      {quote.vehicles?.map((vehicle, index) => (
                                        <div key={`${quote.quote_id || quote.id}-vehicle-${index}`} className="px-3 py-3 border-b border-gray-100 last:border-b-0">
                                          <p className="text-sm font-medium text-gray-900">
                                            {index + 1}. {formatVehicleName(vehicle)}
                                          </p>
                                          <p className="text-xs text-gray-500 mt-0.5">
                                            VIN: {vehicle.vin || "N/A"}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  </PopoverContent>
                                </Popover>
                              )}
                            </div>
                          </td>
                        )}
                        {visibleColumns.route && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center text-sm text-gray-600 leading-tight">
                                  <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                  <span className="whitespace-normal break-words">
                                    {getQuoteRouteSummary(quote)}
                                  </span>
                                </div>
                              </div>
                            </Link>
                          </td>
                        )}
                        {visibleColumns.amount && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="text-sm text-gray-900 leading-tight">
                                {quote.pricing ? (
                                  <p className="text-sm font-medium text-gray-900 leading-tight">
                                    ${(quote.pricing?.total_price || quote.total_price || 0).toLocaleString()}
                                  </p>
                                ) : (
                                  <span className="text-gray-400 italic">Pending</span>
                                )}
                              </div>
                            </Link>
                          </td>
                        )}
                        {visibleColumns.margin && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="text-sm text-gray-900 leading-tight">
                                {(() => {
                                  // First check if marginPercentage is directly available
                                  const marginPercentage = quote.marginPercentage || quote.margin_percentage
                                  if (marginPercentage && marginPercentage > 0) {
                                    const margin = Number(marginPercentage)
                                    return (
                                      <span className={`text-sm font-medium ${getMarginColor(margin)}`}>
                                        {margin.toFixed(2)}%
                                      </span>
                                    )
                                  }
                                  
                                  // Fallback to calculating from customer price and carrier cost
                                  const customerPrice = quote.pricing?.total_price || quote.total_price || 0
                                  const carrierCost = quote.pricing?.carrier_cost || quote.carrier_cost || quote.carrierCost || 0
                                  
                                  if (customerPrice > 0 && carrierCost > 0) {
                                    const margin = calculateMarginPercentage(customerPrice, carrierCost)
                                    return (
                                      <span className={`text-sm font-medium ${getMarginColor(margin)}`}>
                                        {margin.toFixed(2)}%
                                      </span>
                                    )
                                  } else {
                                    return (
                                      <span className="text-gray-400 italic">—</span>
                                    )
                                  }
                                })()}
                              </div>
                            </Link>
                          </td>
                        )}
                        {visibleColumns.daysActive && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              <div className="text-sm text-gray-900 leading-tight">
                                {(() => {
                                  const durationInfo = getQuoteDurationInfo(
                                    quote.created_at,
                                    quote.updated_at,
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
                        )}
                        {visibleColumns.status && (
                          <td className="py-3 px-6">
                            <Link
                              href={`/admin/quotes/${quote.quote_id || quote.id}`}
                              className="block"
                            >
                              {(() => {
                                const expirationStatus = getQuoteExpirationStatus(quote.valid_until || quote.validUntil, quote.status)
                                const statusLabel = expirationStatus.isExpired ? 'EXPIRED' : (quote.status_label || quote.status)
                                return (
                                  <Badge
                                    className={`status-badge ${getStatusColor(quote.status, expirationStatus)} text-xs px-2 py-1 whitespace-nowrap`}
                                  >
                                    {statusLabel}
                                  </Badge>
                                )
                              })()}
                            </Link>
                          </td>
                        )}
                        {visibleColumns.actions && (
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <Link
                                href={`/admin/quotes/${quote.quote_id || quote.id}`}
                                className="inline-flex items-center h-8 px-3 text-xs border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                                title="View Details"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Link>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => handleDeleteQuote(Number(quote.id))}
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredQuotes.map((quote) => {
                    const isSelected = selectedQuotes.includes(String(quote.id))
                    return (
                      <div
                        key={quote.quote_id || quote.id}
                        className={`border rounded-lg overflow-hidden transition-all duration-200 border-gray-200 ${
                          isSelected ? "ring-2 ring-blue-500 border-blue-200" : ""
                        }`}
                      >
                        <div className="p-4">
                          {/* Header with ID and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleQuoteSelection(String(quote.id))}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                              />
                              <Link
                                href={`/admin/quotes/${quote.quote_id || quote.id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                {quote.quote_id || quote.id}
                              </Link>
                            </div>
                                                         {(() => {
                               const expirationStatus = getQuoteExpirationStatus(quote.valid_until || quote.validUntil, quote.status)
                               const statusLabel = expirationStatus.isExpired ? 'EXPIRED' : (quote.status_label || quote.status)
                               return (
                                 <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColor(quote.status, expirationStatus)} text-xs px-2 py-1`}>
                                   {statusLabel}
                                 </div>
                               )
                             })()}
                          </div>

                                                     {/* Customer info */}
                           <div className="mb-3">
                            <Link
                              href={`/admin/customers/${quote.customer?.id}`}
                              className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                            >
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {quote.customer?.name || 'Unknown Customer'}
                              </p>
                            </Link>
                             {quote.customer?.contact?.phone && (
                               <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
                                 <Phone className="h-3 w-3" />
                                 <span className="truncate">{quote.customer?.contact?.phone}</span>
                               </div>
                             )}
                           </div>

                           {/* Vehicle info */}
                           {quote.vehicles?.[0] && (
                             <div className="flex items-center mb-2">
                               <Car className="h-4 w-4 text-blue-600 mr-2" />
                               <div>
                                 <p className="text-xs text-gray-700">
                                   {quote.vehicles[0].year} {quote.vehicles[0].make} {quote.vehicles[0].model}{quote.vehicles[0].type ? ` ${quote.vehicles[0].type}` : ''}
                                 </p>
                                 {quote.vehicles.length > 1 && (
                                   <p className="text-xs text-gray-500">+{quote.vehicles.length - 1} more vehicles</p>
                                 )}
                               </div>
                             </div>
                           )}

                           {/* Route info */}
                           <div className="flex items-center mb-2">
                             <MapPin className="h-4 w-4 text-green-600 mr-2" />
                             <div className="flex-1 min-w-0">
                               <div className="text-xs text-gray-700 leading-tight">
                                 <div className="truncate">
                                   {quote.pickup_address && quote.pickup_city ? (
                                     `${quote.pickup_address}, ${quote.pickup_city}, ${quote.pickup_state} ${quote.pickup_zip || ''}`
                                   ) : quote.route?.pickup?.address || quote.pickup_city || 'N/A'}
                                 </div>
                                 <div className="flex items-center mt-1">
                                   <span className="text-gray-400 mr-1">→</span>
                                   <div className="truncate">
                                     {quote.delivery_address && quote.delivery_city ? (
                                       `${quote.delivery_address}, ${quote.delivery_city}, ${quote.delivery_state} ${quote.delivery_zip || ''}`
                                     ) : quote.route?.delivery?.address || quote.delivery_city || 'N/A'}
                                   </div>
                                 </div>
                                 {quote.route?.pickup?.date && (
                                   <p className="text-xs text-gray-500 mt-1">Pickup: {quote.route.pickup.date}</p>
                                 )}
                               </div>
                             </div>
                           </div>


                           {/* VA info with Days Active */}
                           <div className="flex items-start mb-4">
                             <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                               <User className="h-3 w-3 text-purple-600" />
                             </div>
                             <div>
                               <p className="text-xs text-gray-700">
                                 VA: {quote.assigned_va || "Not assigned"}
                               </p>
                               <p className="text-xs text-gray-500">
                                 Duration: {(() => {
                                   const durationInfo = getQuoteDurationInfo(
                                     quote.created_at,
                                     quote.updated_at,
                                     quote.status
                                   )
                                   return durationInfo.duration
                                 })()}
                               </p>
                             </div>
                           </div>
                               {/* Price and Margin row */}
                               <div className="flex justify-between items-center mb-3">
                             <div>
                               <p className="text-xs text-gray-500">Price</p>
                               <p className="text-sm font-medium">
                                 {quote.pricing ? 
                                   `$${(quote.pricing?.total_price || quote.total_price || 0).toLocaleString()}` : 
                                   "Pending"
                                 }
                               </p>
                             </div>
                             <div>
                               <p className="text-xs text-gray-500">Margin</p>
                               <p className="text-sm font-medium">
                                 {(() => {
                                   // First check if marginPercentage is directly available
                                   const marginPercentage = quote.marginPercentage || quote.margin_percentage
                                   if (marginPercentage && marginPercentage > 0) {
                                     const margin = Number(marginPercentage)
                                     return (
                                       <span className={getMarginColor(margin)}>
                                         {margin.toFixed(2)}%
                                       </span>
                                     )
                                   }
                                   
                                   // Fallback to calculating from customer price and carrier cost
                                   const customerPrice = quote.pricing?.total_price || quote.total_price || 0
                                   const carrierCost = quote.pricing?.carrier_cost || quote.carrier_cost || quote.carrierCost || 0
                                   
                                   if (customerPrice > 0 && carrierCost > 0) {
                                     const margin = calculateMarginPercentage(customerPrice, carrierCost)
                                     return (
                                       <span className={getMarginColor(margin)}>
                                         {margin.toFixed(2)}%
                                       </span>
                                     )
                                   } else {
                                     return "—"
                                   }
                                 })()}
                               </p>
                             </div>
                           </div>

                                                     {/* Bottom row with date and View button */}
                           <div className="flex justify-between items-center pt-2">
                             <div className="text-xs text-gray-500 flex items-center">
                               <Calendar className="h-3 w-3 mr-1" />
                               {quote.request_date || new Date(quote.created_at).toLocaleDateString()}
                             </div>
                            <div className="flex items-center gap-1">
                              <Link
                                href={`/admin/quotes/${quote.quote_id || quote.id}`}
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-900 rounded-md h-7 px-3 text-xs"
                              >
                                <Eye className="h-3 w-3" />
                                View
                              </Link>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => handleDeleteQuote(Number(quote.id))}
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Delete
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
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalItems > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {startIndex} to {endIndex} of {totalItems} quotes
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={pageSize.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))} disabled={loading}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-gray-600">per page</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                    className="h-8 px-3"
                  >
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronLeft className="h-3 w-3" />}
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1 mx-2">
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum
                      if (totalPages <= 5) {
                        pageNum = i + 1
                      } else if (currentPage <= 3) {
                        pageNum = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i
                      } else {
                        pageNum = currentPage - 2 + i
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                    
                    {totalPages > 5 && currentPage < totalPages - 2 && (
                      <>
                        <span className="text-xs text-gray-400 mx-1">...</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(totalPages)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {totalPages}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || loading}
                    className="h-8 px-3"
                  >
                    Next
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronRight className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Backdrop for Column Customizer */}
        {showColumnCustomizer && (
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setShowColumnCustomizer(false)}
          />
        )}
      </div>
    </DashboardLayout>
  )
}

// Loading component for Suspense fallback
function QuotesPageLoading() {
  return (
    <DashboardLayout currentPage="quotes">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quote Management</h1>
            <p className="text-gray-600 mt-1">Loading quotes...</p>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-sm text-gray-600">Loading quote management...</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

// Main export with Suspense wrapper
export default function AdminQuotesPage() {
  return (
    <Suspense fallback={<QuotesPageLoading />}>
      <AdminQuotesContent />
    </Suspense>
  )
}