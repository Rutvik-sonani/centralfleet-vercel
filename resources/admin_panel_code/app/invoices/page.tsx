"use client"

import { useState, useMemo } from "react"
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
} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"
import PaymentModal from "@/components/modals/payment-modal"
import { useRouter } from "next/navigation"

// Sample invoices data with more comprehensive data
const invoices = [
  {
    id: "INV-2025-001236",
    orderId: "CF-2025-001236",
    vehicleVin: "123458",
    vehicleInfo: "2023 Ford F-150",
    route: "Halifax, NS → Toronto, ON",
    amount: 1850.0,
    dueDate: "2025-04-15",
    issuedDate: "2025-03-16",
    status: "unpaid",
    statusLabel: "Unpaid",
    orderStatus: "awaiting_pickup",
  },
  {
    id: "INV-2025-001238",
    orderId: "CF-2025-001238",
    vehicleVin: "123460",
    vehicleInfo: "2024 Tesla Model 3",
    route: "Ottawa, ON → Saskatoon, SK",
    amount: 1650.0,
    dueDate: "2025-04-12",
    issuedDate: "2025-03-12",
    status: "paid",
    statusLabel: "Paid",
    paidDate: "2025-03-15",
    orderStatus: "in_transit",
  },
  {
    id: "INV-2025-001239",
    orderId: "CF-2025-001239",
    vehicleVin: "123461",
    vehicleInfo: "2023 Mercedes C-Class",
    route: "Victoria, BC → Montreal, QC",
    amount: 2100.0,
    dueDate: "2025-04-10",
    issuedDate: "2025-03-10",
    status: "unpaid",
    statusLabel: "Unpaid",
    orderStatus: "delivered",
  },
  {
    id: "INV-2025-001234",
    orderId: "CF-2025-001234",
    vehicleVin: "123456",
    vehicleInfo: "2023 Honda Civic",
    route: "Toronto, ON → Vancouver, BC",
    amount: 1250.0,
    dueDate: "2025-04-15",
    issuedDate: "2025-03-25",
    status: "paid",
    statusLabel: "Paid",
    paidDate: "2025-03-28",
    orderStatus: "delivered",
  },
  {
    id: "INV-2025-001240",
    orderId: "CF-2025-001240",
    vehicleVin: "123462",
    vehicleInfo: "2022 BMW X5",
    route: "Calgary, AB → Winnipeg, MB",
    amount: 1750.0,
    dueDate: "2025-03-20",
    issuedDate: "2025-02-18",
    status: "overdue",
    statusLabel: "Overdue",
    orderStatus: "delivered",
  },
  {
    id: "INV-2025-001241",
    orderId: "CF-2025-001241",
    vehicleVin: "123463",
    vehicleInfo: "2024 Audi Q7",
    route: "Vancouver, BC → Edmonton, AB",
    amount: 1950.0,
    dueDate: "2025-04-25",
    issuedDate: "2025-03-28",
    status: "processing",
    statusLabel: "Processing",
    orderStatus: "awaiting_pickup",
  },
]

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

  const router = useRouter()

  // Enhanced search and filtering with useMemo for performance
  const filteredInvoices = useMemo(() => {
    let filtered = invoices

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((invoice) => {
        const searchableText = [
          invoice.id,
          invoice.orderId,
          invoice.vehicleVin,
          invoice.vehicleInfo,
          invoice.route,
          invoice.statusLabel,
          invoice.amount.toString(),
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((invoice) => invoice.status === statusFilter)
    }

    // Apply date range filter
    if (dateRange.from || dateRange.to) {
      filtered = filtered.filter((invoice) => {
        const invoiceDate = new Date(invoice.issuedDate)
        invoiceDate.setHours(0, 0, 0, 0)

        if (dateRange.from) {
          const fromDate = new Date(dateRange.from)
          fromDate.setHours(0, 0, 0, 0)
          if (invoiceDate < fromDate) return false
        }

        if (dateRange.to) {
          const toDate = new Date(dateRange.to)
          toDate.setHours(23, 59, 59, 999)
          if (invoiceDate > toDate) return false
        }

        return true
      })
    }

    return filtered
  }, [searchTerm, statusFilter, dateRange])

  // Calculate status counts for tabs
  const statusCounts = useMemo(() => {
    return {
      all: invoices.length,
      unpaid: invoices.filter((inv) => inv.status === "unpaid").length,
      paid: invoices.filter((inv) => inv.status === "paid").length,
      overdue: invoices.filter((inv) => inv.status === "overdue").length,
      processing: invoices.filter((inv) => inv.status === "processing").length,
    }
  }, [])

  // Calculate summary stats based on filtered results
  const summaryStats = useMemo(() => {
    const totalOutstanding = filteredInvoices
      .filter((inv) => inv.status === "unpaid" || inv.status === "overdue")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const paidThisMonth = filteredInvoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const overdueAmount = filteredInvoices
      .filter((inv) => inv.status === "overdue")
      .reduce((sum, inv) => sum + inv.amount, 0)

    const overdueCount = filteredInvoices.filter((inv) => inv.status === "overdue").length
    const unpaidCount = filteredInvoices.filter((inv) => inv.status === "unpaid" || inv.status === "overdue").length
    const paidCount = filteredInvoices.filter((inv) => inv.status === "paid").length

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
  }, [filteredInvoices])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setDateRange({ from: undefined, to: undefined })
    setSelectedDatePreset("")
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
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Invoices & Billing</h1>
            <p className="text-gray-600 mt-1">Manage your transport invoices and payments</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {summaryStats.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.title} className="card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                      <p className="text-sm text-gray-500 mt-1">{stat.subValue}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Status Tabs - Consistent with Orders Section */}
        <Card className="card">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {statusTabs.map((tab) => {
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
                Showing {filteredInvoices.length} of {invoices.length} invoices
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
              <span>Invoices ({filteredInvoices.length})</span>
              <Dialog open={isDateRangeModalOpen} onOpenChange={setIsDateRangeModalOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" onClick={openDateRangeModal}>
                    <Filter className="h-4 w-4 mr-2" />
                    {getDateRangeButtonText()}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px]">
                  <DialogHeader>
                    <DialogTitle className="flex items-center">
                      <CalendarIcon className="h-5 w-5 mr-2" />
                      Select Date Range
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6">
                    {/* Preset Options */}
                    <div>
                      <h4 className="text-sm font-medium mb-3">Quick Filters</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.keys(getDateRangePresets()).map((presetName) => (
                          <Button
                            key={presetName}
                            variant={tempPreset === presetName ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleDateRangePreset(presetName)}
                            className="justify-start"
                          >
                            {presetName}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Range */}
                    <div>
                      <h4 className="text-sm font-medium mb-3">Custom Range</h4>
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 mb-2 block">From:</label>
                          <DatePicker
                            selected={tempDateRange.from}
                            onSelect={(date) => {
                              setTempDateRange((prev) => ({ ...prev, from: date }))
                              setTempPreset("")
                            }}
                          />
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 mb-2 block">To:</label>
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
                      <p className="text-sm font-medium text-blue-900">Selected:</p>
                      <p className="text-sm text-blue-700">{getSelectedRangeText()}</p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end space-x-3">
                      <Button variant="outline" onClick={handleCancelDateRange}>
                        Cancel
                      </Button>
                      <Button onClick={handleApplyDateRange}>Apply Filter</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Invoice Details
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vehicle
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div>
                          <p
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                          >
                            {invoice.id}
                          </p>
                          <div className="flex items-center text-xs text-gray-400 mt-1">
                            <CalendarIcon className="h-3 w-3 mr-1" />
                            Issued: {formatDate(invoice.issuedDate)}
                          </div>
                          {invoice.paidDate && (
                            <div className="flex items-center text-xs text-green-600 mt-1">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Paid: {formatDate(invoice.paidDate)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                            onClick={() => router.push(`/orders/${invoice.orderId}`)}
                          >
                            {invoice.orderId}
                          </p>
                          <Badge className={`status-badge ${getStatusColor(invoice.orderStatus)} text-xs mt-1`}>
                            Order: {invoice.orderStatus.replace("_", " ")}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="text-sm text-gray-900">{invoice.vehicleInfo}</p>
                          <p className="text-xs text-gray-500">VIN: ...{invoice.vehicleVin}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm font-medium text-gray-900">${invoice.amount.toLocaleString()}</p>
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="text-sm text-gray-900">{formatDate(invoice.dueDate)}</p>
                          {invoice.status === "overdue" && (
                            <div className="flex items-center text-xs text-red-600 mt-1">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Overdue
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <Badge className={`status-badge ${getStatusColor(invoice.status)}`}>
                          {invoice.statusLabel}
                        </Badge>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Download PDF"
                            onClick={() => handleDownloadPDF(invoice.id)}
                            disabled={loadingStates[invoice.id]}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          {(invoice.status === "unpaid" || invoice.status === "overdue") && (
                            <Button
                              variant="outline"
                              size="sm"
                              className={`text-xs ${invoice.status === "overdue" ? "bg-green-600 hover:bg-green-700 text-white animate-pulse" : "bg-green-600 hover:bg-green-700 text-white"}`}
                              onClick={() => handlePayNow(invoice.id, invoice.amount)}
                            >
                              Pay Now
                            </Button>
                          )}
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
        {filteredInvoices.length === 0 && (
          <Card className="card">
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
              <p className="text-gray-500 mb-6">
                {searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to
                  ? "Try adjusting your search, filter, or date range criteria."
                  : "Invoices will appear here once your orders are completed."}
              </p>
              {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
                <Button variant="outline" onClick={clearFilters}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Bulk Actions Footer */}
        {filteredInvoices.length > 0 && (
          <Card className="card">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-gray-600 mb-3 sm:mb-0">
                  Showing {filteredInvoices.length} of {invoices.length} invoices
                  {(dateRange.from || dateRange.to) && <span className="ml-2 text-blue-600">• Date filtered</span>}
                </div>
                <div className="flex space-x-3">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Download All
                  </Button>
                  <Button variant="outline" size="sm">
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
