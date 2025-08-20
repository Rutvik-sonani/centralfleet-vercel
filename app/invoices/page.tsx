"use client"

import { useState, useMemo, useEffect } from "react"
import { useMobileOptimizations } from "@/hooks/use-mobile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/date-picker"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Search,
  Download,
  CalendarIcon,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  FileText,
  X,
  Clock,
  CreditCard,
  Filter,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"
import PaymentModal from "@/components/modals/payment-modal"
import { useRouter } from "next/navigation"
import { getInvoices, getInvoiceSummary, Invoice } from "@/lib/api/invoices"
import { useAuth } from "@/contexts/auth-context"

// Helper function to format invoice data for display
const formatInvoiceForDisplay = (invoice: Invoice) => {
  const vehicleInfo = invoice.order?.quote?.vehicles?.[0] 
    ? `${invoice.order.quote.vehicles[0].year} ${invoice.order.quote.vehicles[0].make} ${invoice.order.quote.vehicles[0].model}`
    : 'Vehicle Info N/A'
  
  const route = invoice.order?.quote 
    ? `${invoice.order.quote.pickupCity}, ${invoice.order.quote.pickupState} → ${invoice.order.quote.deliveryCity}, ${invoice.order.quote.deliveryState}`
    : 'Route N/A'
  
  const vehicleVin = invoice.order?.quote?.vehicles?.[0]?.vin?.slice(-6) || 'N/A'
  
  return {
    id: invoice.invoice_id,
    orderId: invoice.order?.order_id || 'N/A',
    vehicleVin,
    vehicleInfo,
    route,
    amount: invoice.total_amount,
    dueDate: invoice.due_date,
    issuedDate: invoice.issue_date,
    status: invoice.status,
    statusLabel: invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1),
    paidDate: invoice.paid_date,
    orderStatus: invoice.order?.status || 'N/A',
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "delivered":
      return "bg-purple-100 text-purple-800"
    case "inTransit":
      return "bg-yellow-100 text-yellow-800"
    case "pending":
      return "bg-gray-100 text-gray-800"
    case "awaiting_pickup":
      return "bg-indigo-100 text-indigo-800"
    case "in_transit":
      return "bg-yellow-100 text-yellow-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const formatDateLong = (date: Date) => {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

// Date range preset options
const getDateRangePresets = () => {
  const today = new Date()
  today.setHours(23, 59, 59, 999) // End of today

  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
  thirtyDaysAgo.setHours(0, 0, 0, 0) // Start of day

  const ninetyDaysAgo = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000)
  ninetyDaysAgo.setHours(0, 0, 0, 0)

  // This quarter
  const currentQuarter = Math.floor(today.getMonth() / 3)
  const quarterStart = new Date(today.getFullYear(), currentQuarter * 3, 1)
  quarterStart.setHours(0, 0, 0, 0)

  // This year
  const yearStart = new Date(today.getFullYear(), 0, 1)
  yearStart.setHours(0, 0, 0, 0)

  return {
    "Last 30 Days": { from: thirtyDaysAgo, to: today },
    "Last 90 Days": { from: ninetyDaysAgo, to: today },
    "This Quarter": { from: quarterStart, to: today },
    "This Year": { from: yearStart, to: today },
  }
}

export default function InvoicesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  })
  const [selectedDatePreset, setSelectedDatePreset] = useState<string>("")
  const [isDateRangeModalOpen, setIsDateRangeModalOpen] = useState(false)
  const [tempDateRange, setTempDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  })
  const [tempPreset, setTempPreset] = useState<string>("")
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)
  const [selectedPaymentInvoice, setSelectedPaymentInvoice] = useState<{ id: string; amount: number } | null>(null)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  
  // API state
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [summaryData, setSummaryData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalInvoices, setTotalInvoices] = useState(0)
  const itemsPerPage = 10

  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  
  // Load invoices data
  const loadData = async () => {
    if (!user?.id) {
      setIsLoading(false)
      setInvoices([])
      setSummaryData(null)
      setTotalInvoices(0)
      return
    }
    setIsLoading(true)
    try {
      setError(null)
      
      const [invoicesResult, summaryData] = await Promise.all([
        getInvoices(user.id, statusFilter !== "all" ? statusFilter : undefined, {
          limit: itemsPerPage,
          offset: (currentPage - 1) * itemsPerPage,
          search: searchTerm
        }),
        getInvoiceSummary(user.id)
      ])
      
      setInvoices(invoicesResult.invoices)
      setTotalInvoices(invoicesResult.total)
      setSummaryData(summaryData)
    } catch (err) {
      console.error('Error loading invoices:', err)
      setError('Failed to load invoices. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isAuthLoading) {
      loadData()
    }
  }, [statusFilter, user, isAuthLoading, currentPage, searchTerm])

  // Pagination calculations
  const totalPages = Math.ceil(totalInvoices / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const displayedInvoices = invoices.map(formatInvoiceForDisplay) // API handles pagination and filtering

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setCurrentPage(1) // Reset to first page when searching
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    setCurrentPage(1) // Reset to first page when filtering
  }

  const clearSearch = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCurrentPage(1) // Reset to first page when clearing
  }

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  // Calculate status counts for tabs
  const statusCounts = useMemo(() => {
    return {
      all: invoices.length,
      unpaid: invoices.filter((inv) => inv.status === "unpaid").length,
      paid: invoices.filter((inv) => inv.status === "paid").length,
      overdue: invoices.filter((inv) => inv.status === "overdue").length,
      processing: invoices.filter((inv) => inv.status === "processing").length,
    }
  }, [invoices])

  // Calculate summary stats based on API data or filtered results
  const summaryStats = useMemo(() => {
    if (summaryData) {
      // Use API summary data when available
      return [
        {
          title: "Total Outstanding",
          value: `$${(summaryData.unpaid_amount + (summaryData.overdue_amount || 0)).toLocaleString()}`,
          subValue: `${summaryData.unpaid_invoices + (summaryData.overdue_invoices || 0)} invoices due`,
          icon: DollarSign,
          color: "text-red-600",
          bgColor: "bg-red-50",
        },
        {
          title: "Total Amount",
          value: `$${summaryData.total_amount.toLocaleString()}`,
          subValue: `${summaryData.total_invoices} invoices`,
          icon: CheckCircle,
          color: "text-green-600",
          bgColor: "bg-green-50",
        },
        {
          title: "Overdue Invoices",
          value: `$${(summaryData.overdue_amount || 0).toLocaleString()}`,
          subValue: `${summaryData.overdue_invoices || 0} invoice${(summaryData.overdue_invoices || 0) !== 1 ? "s" : ""}`,
          icon: AlertTriangle,
          color: "text-red-600",
          bgColor: "bg-red-50",
        },
      ]
    }
    
    // Fallback to calculated stats from filtered results
    const totalOutstanding = displayedInvoices
      .filter((inv) => inv.status === "unpaid" || inv.status === "overdue")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const paidThisMonth = displayedInvoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const overdueAmount = displayedInvoices
      .filter((inv) => inv.status === "overdue")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const overdueCount = displayedInvoices.filter((inv) => inv.status === "overdue").length
    const unpaidCount = displayedInvoices.filter((inv) => inv.status === "unpaid" || inv.status === "overdue").length
    const paidCount = displayedInvoices.filter((inv) => inv.status === "paid").length

    return [
      {
        title: "Total Outstanding",
        value: `$${totalOutstanding.toLocaleString()}`,
        subValue: `${unpaidCount} invoices due`,
        icon: DollarSign,
        color: "text-red-600",
        bgColor: "bg-red-50",
      },
      {
        title: "Paid This Month",
        value: `$${paidThisMonth.toLocaleString()}`,
        subValue: `${paidCount} invoices`,
        icon: CheckCircle,
        color: "text-green-600",
        bgColor: "bg-green-50",
      },
      {
        title: "Overdue Invoices",
        value: `$${overdueAmount.toLocaleString()}`,
        subValue: `${overdueCount} invoice${overdueCount !== 1 ? "s" : ""}`,
        icon: AlertTriangle,
        color: "text-red-600",
        bgColor: "bg-red-50",
      },
    ]
  }, [displayedInvoices, summaryData])

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setDateRange({ from: undefined, to: undefined })
    setSelectedDatePreset("")
    setCurrentPage(1) // Reset to first page when clearing filters
  }

  const handleInvoiceClick = (invoiceId: string) => {
    router.push(`/invoices/${invoiceId}`)
  }

  const handleOrderClick = (orderId: string) => {
    router.push(`/orders/${orderId}`)
  }

  const handlePayNow = (invoiceId: string, amount: number) => {
    setSelectedPaymentInvoice({ id: invoiceId, amount })
    setIsPaymentModalOpen(true)
  }

  const setLoading = (invoiceId: string, isLoading: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [invoiceId]: isLoading }))
  }

  const handleDownloadPDF = (invoiceId: string) => {
    setLoading(invoiceId, true)
    setTimeout(() => {
      setLoading(invoiceId, false)
      alert(`📄 Invoice PDF downloaded for ${invoiceId}`)
    }, 1000)
  }

  const handleDateRangePreset = (presetName: string) => {
    const presets = getDateRangePresets()
    const preset = presets[presetName as keyof typeof presets]
    if (preset) {
      setTempDateRange(preset)
      setTempPreset(presetName)
    }
  }

  const handleApplyDateRange = () => {
    setDateRange(tempDateRange)
    setSelectedDatePreset(tempPreset)
    setIsDateRangeModalOpen(false)
  }

  const handleCancelDateRange = () => {
    setTempDateRange(dateRange)
    setTempPreset(selectedDatePreset)
    setIsDateRangeModalOpen(false)
  }

  const openDateRangeModal = () => {
    setTempDateRange(dateRange)
    setTempPreset(selectedDatePreset)
    setIsDateRangeModalOpen(true)
  }

  const getDateRangeButtonText = () => {
    if (selectedDatePreset) {
      return `Date Range: ${selectedDatePreset}`
    }
    if (dateRange.from && dateRange.to) {
      return `Date Range: ${formatDate(dateRange.from.toISOString())} - ${formatDate(dateRange.to.toISOString())}`
    }
    if (dateRange.from) {
      return `Date Range: From ${formatDate(dateRange.from.toISOString())}`
    }
    return "Date Range"
  }

  const getSelectedRangeText = () => {
    if (tempPreset) {
      const presets = getDateRangePresets()
      const preset = presets[tempPreset as keyof typeof presets]
      if (preset) {
        return `${formatDateLong(preset.from)} - ${formatDateLong(preset.to)}`
      }
    }
    if (tempDateRange.from && tempDateRange.to) {
      return `${formatDateLong(tempDateRange.from)} - ${formatDateLong(tempDateRange.to)}`
    }
    if (tempDateRange.from) {
      return `From ${formatDateLong(tempDateRange.from)}`
    }
    if (tempDateRange.to) {
      return `Until ${formatDateLong(tempDateRange.to)}`
    }
    return "No date range selected"
  }

  const statusTabs = [
    { key: "all", label: "All", count: statusCounts.all, icon: FileText },
    { key: "unpaid", label: "Unpaid", count: statusCounts.unpaid, icon: Clock },
    { key: "paid", label: "Paid", count: statusCounts.paid, icon: CheckCircle },
    { key: "overdue", label: "Overdue", count: statusCounts.overdue, icon: AlertTriangle },
    { key: "processing", label: "Processing", count: statusCounts.processing, icon: CreditCard },
  ]

  return (
    <DashboardLayout currentPage="invoices">
      <div className="space-y-6">
        {/* Loading State */}
        {isLoading && (
          <Card className="card">
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mr-3" />
              <span className="text-gray-600">Loading invoices...</span>
            </CardContent>
          </Card>
        )}
        
        {/* Error State */}
        {error && (
          <Card className="card">
            <CardContent className="flex items-center justify-center py-12">
              <AlertTriangle className="h-8 w-8 text-red-600 mr-3" />
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Invoices</h3>
                <p className="text-gray-500 mb-4">{error}</p>
                <Button 
                  onClick={() => window.location.reload()} 
                  variant="outline"
                >
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Main Content - Only show when not loading and no error */}
        {!isLoading && !error && (
          <>
            {/* Page Header */}
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div className="px-1">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">Invoices & Billing</h1>
            <p className="text-sm md:text-base text-gray-600 mt-1">Manage your transport invoices and payments</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {summaryStats.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.title} className="card hover:shadow-lg transition-shadow">
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs md:text-sm font-medium text-gray-600 truncate">{stat.title}</p>
                      <p className="text-lg md:text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                      <p className="text-xs md:text-sm text-gray-500 mt-1 truncate">{stat.subValue}</p>
                    </div>
                    <div className={`p-2 md:p-3 rounded-lg ${stat.bgColor} flex-shrink-0 ml-3`}>
                      <Icon className={`h-5 w-5 md:h-6 md:w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Status Tabs - Consistent with Orders Section */}
        <Card className="card">
          <CardContent className="p-4 md:p-6">
            <div className="flex overflow-x-auto gap-2 mb-4 pb-2 scrollbar-hide md:flex-wrap md:overflow-visible">
              {statusTabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusFilter(tab.key)}
                    className={`flex items-center space-x-1 md:space-x-2 whitespace-nowrap flex-shrink-0 px-3 py-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-3 w-3 md:h-4 md:w-4" />
                    <span className="text-xs md:text-sm">{tab.label}</span>
                    <Badge variant="secondary" className="ml-1 text-xs">
                      {tab.count}
                    </Badge>
                  </Button>
                )
              })}
            </div>

            {/* Enhanced Search */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by invoice number, order ID, VIN, vehicle, amount, or route..."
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

              {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
                <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {Math.min(itemsPerPage, totalInvoices)} of {totalInvoices} invoices
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {(dateRange.from || dateRange.to) && ` in selected date range`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Invoices Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoices ({totalInvoices})</span>
              <Dialog open={isDateRangeModalOpen} onOpenChange={setIsDateRangeModalOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" onClick={openDateRangeModal}>
                    <Filter className="h-4 w-4 mr-2" />
                    {getDateRangeButtonText()}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px] w-[95vw] max-h-[90vh] overflow-y-auto">
                  <DialogHeader className="pb-4">
                    <DialogTitle className="flex items-center text-base md:text-lg">
                      <CalendarIcon className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                      Select Date Range
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 md:space-y-6">
                    {/* Preset Options */}
                    <div>
                      <h4 className="text-sm font-medium mb-2 md:mb-3">Quick Filters</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.keys(getDateRangePresets()).map((presetName) => (
                          <Button
                            key={presetName}
                            variant={tempPreset === presetName ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleDateRangePreset(presetName)}
                            className="justify-start text-xs md:text-sm h-9 md:h-10"
                          >
                            {presetName}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Range */}
                    <div>
                      <h4 className="text-sm font-medium mb-2 md:mb-3">Custom Range</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                        <div>
                          <label className="text-xs md:text-sm text-gray-600 mb-2 block">From:</label>
                          <DatePicker
                            selected={tempDateRange.from}
                            onSelect={(date) => {
                              setTempDateRange((prev) => ({ ...prev, from: date }))
                              setTempPreset("")
                            }}
                          />
                        </div>
                        <div>
                          <label className="text-xs md:text-sm text-gray-600 mb-2 block">To:</label>
                          <DatePicker
                            selected={tempDateRange.to}
                            onSelect={(date) => {
                              setTempDateRange((prev) => ({ ...prev, to: date }))
                              setTempPreset("")
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Selected Range Display */}
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs md:text-sm font-medium text-blue-900">Selected:</p>
                      <p className="text-xs md:text-sm text-blue-700 break-words">{getSelectedRangeText()}</p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col-reverse sm:flex-row justify-end space-y-reverse space-y-2 sm:space-y-0 sm:space-x-3 pt-2">
                      <Button variant="outline" onClick={handleCancelDateRange} className="w-full sm:w-auto text-xs md:text-sm">
                        Cancel
                      </Button>
                      <Button onClick={handleApplyDateRange} className="w-full sm:w-auto text-xs md:text-sm">
                        Apply Filter
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto scrollbar-hide">
              <table className="w-full min-w-[800px]">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[160px]">
                      Invoice Details
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                      Order ID
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[140px]">
                      Vehicle
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                      Amount
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[110px]">
                      Due Date
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                      Status
                    </th>
                    <th className="text-left py-3 px-3 md:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {displayedInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <div>
                          <p
                            className="text-xs md:text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer truncate"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                          >
                            {invoice.id}
                          </p>
                          <div className="flex items-center text-xs text-gray-400 mt-1">
                            <CalendarIcon className="h-3 w-3 mr-1 flex-shrink-0" />
                            <span className="truncate">Issued: {formatDate(invoice.issuedDate)}</span>
                          </div>
                          {invoice.paidDate && (
                            <div className="flex items-center text-xs text-green-600 mt-1">
                              <CheckCircle className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate">Paid: {formatDate(invoice.paidDate)}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <div>
                          <p
                            className="text-xs md:text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer truncate"
                            onClick={() => router.push(`/orders/${invoice.orderId}`)}
                          >
                            {invoice.orderId}
                          </p>
                          <Badge className={`status-badge ${getStatusColor(invoice.orderStatus)} text-xs mt-1`}>
                            Order: {invoice.orderStatus.replace("_", " ")}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <div>
                          <p className="text-xs md:text-sm text-gray-900 truncate">{invoice.vehicleInfo}</p>
                          <p className="text-xs text-gray-500 truncate">VIN: ...{invoice.vehicleVin}</p>
                        </div>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <p className="text-xs md:text-sm font-medium text-gray-900">${invoice.amount.toLocaleString()}</p>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <div>
                          <p className="text-xs md:text-sm text-gray-900">{formatDate(invoice.dueDate)}</p>
                          {invoice.status === "overdue" && (
                            <div className="flex items-center text-xs text-red-600 mt-1">
                              <AlertTriangle className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span>Overdue</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <Badge className={`status-badge ${getStatusColor(invoice.status)} text-xs`}>
                          {invoice.statusLabel}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 md:py-4 md:px-6">
                        <div className="flex items-center space-x-1 md:space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="View Invoice Details"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                            className="p-1 md:p-2"
                          >
                            <Eye className="h-3 w-3 md:h-4 md:w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Download PDF"
                            onClick={() => handleDownloadPDF(invoice.id)}
                            disabled={loadingStates[invoice.id]}
                            className="p-1 md:p-2"
                          >
                            <Download className="h-3 w-3 md:h-4 md:w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Empty State */}
        {displayedInvoices.length === 0 && (
          <Card className="card">
            <CardContent className="text-center py-8 md:py-12 px-4">
              <FileText className="h-10 w-10 md:h-12 md:w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-base md:text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
              <p className="text-sm md:text-base text-gray-500 mb-4 md:mb-6">
                {searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to
                  ? "Try adjusting your search, filter, or date range criteria."
                  : "Invoices will appear here once your orders are completed."}
              </p>
              {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
                <Button variant="outline" onClick={clearFilters} size="sm" className="text-xs md:text-sm">
                  <X className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}
        </>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <Card className="card">
            <CardContent className="p-3 md:p-4">
              <div className="flex flex-col space-y-3 md:flex-row md:items-center md:justify-between md:space-y-0">
                <div className="text-xs md:text-sm text-gray-700 text-center md:text-left">
                  Showing {startIndex + 1} to {Math.min(endIndex, totalInvoices)} of {totalInvoices} results
                </div>
                
                <div className="flex items-center justify-center space-x-1 md:space-x-2">
                  {/* First Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronsLeft className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Previous Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronLeft className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Page Numbers - Responsive */}
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(window.innerWidth > 640 ? 5 : 3, totalPages) }, (_, i) => {
                      let pageNumber;
                      const maxPages = window.innerWidth > 640 ? 5 : 3;
                      
                      if (totalPages <= maxPages) {
                        pageNumber = i + 1;
                      } else if (currentPage <= Math.floor(maxPages/2) + 1) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - Math.floor(maxPages/2)) {
                        pageNumber = totalPages - maxPages + 1 + i;
                      } else {
                        pageNumber = currentPage - Math.floor(maxPages/2) + i;
                      }
                      
                      return (
                        <Button
                          key={pageNumber}
                          variant={currentPage === pageNumber ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNumber)}
                          className="min-w-[32px] md:min-w-[40px] text-xs md:text-sm"
                        >
                          {pageNumber}
                        </Button>
                      );
                    })}
                  </div>
                  
                  {/* Next Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronRight className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Last Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronsRight className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bulk Actions Footer */}
        {displayedInvoices.length > 0 && (
          <Card className="card">
            <CardContent className="p-3 md:p-4">
              <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                <div className="text-xs md:text-sm text-gray-600 text-center sm:text-left">
                  Showing {Math.min(itemsPerPage, totalInvoices)} of {totalInvoices} invoices
                  {(dateRange.from || dateRange.to) && <span className="ml-2 text-blue-600">• Date filtered</span>}
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button variant="outline" size="sm" className="text-xs md:text-sm">
                    <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Download All
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs md:text-sm">
                    Export to CSV
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      <EnhancedOrderDetailsModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        orderId={selectedOrderId || ""}
      />
      <InvoiceDetailsModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        invoiceId={selectedInvoiceId || ""}
        onViewOrder={handleOrderClick}
      />
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        invoice={selectedPaymentInvoice}
      />
    </DashboardLayout>
  )
}
