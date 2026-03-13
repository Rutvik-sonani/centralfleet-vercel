"use client"

import { useState, useMemo, useEffect } from "react"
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

} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"
import PaymentModal from "@/components/modals/payment-modal"
import { useRouter } from "next/navigation"
import { getInvoices, getInvoiceSummary, getInvoiceById, Invoice } from "@/lib/api/invoices"
import { useAuth } from "@/contexts/auth-context"
import { Pagination, usePagination } from "@/components/ui/pagination"
import { generateInvoicePDF } from "@/lib/pdf-generator"
import { generateInvoicePDFReact } from "@/lib/pdf-react"

// Helper function to format invoice data for display
const formatInvoiceForDisplay = (invoice: Invoice) => {
  const vehicleInfo = invoice.order?.quote?.vehicles?.[0] 
    ? `${invoice.order.quote.vehicles[0].year} ${invoice.order.quote.vehicles[0].make} ${invoice.order.quote.vehicles[0].model}${invoice.order.quote.vehicles[0].type ? ` ${invoice.order.quote.vehicles[0].type}` : ''}`.trim()
    : 'Vehicle Info N/A'
  
  const route = invoice.order?.quote 
    ? `${invoice.order.quote.pickupCity}, ${invoice.order.quote.pickupState} → ${invoice.order.quote.deliveryCity}, ${invoice.order.quote.deliveryState}`
    : 'Route N/A'
  
  const vehicleVin = invoice.order?.quote?.vehicles?.[0]?.vin?.slice(-6) || 'N/A'
  
  return {
    id: invoice.invoice_id,
    orderId: invoice.order?.orderId || invoice.order?.id || 'N/A',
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

// Helper function to transform API invoice data to PDF format
const transformInvoiceForPDF = async (apiInvoice: Invoice, userBillingAddress?: any) => {
  const vehicleInfo = apiInvoice.order?.quote?.vehicles?.[0] 
    ? `${apiInvoice.order.quote.vehicles[0].year} ${apiInvoice.order.quote.vehicles[0].make} ${apiInvoice.order.quote.vehicles[0].model}${apiInvoice.order.quote.vehicles[0].type ? ` ${apiInvoice.order.quote.vehicles[0].type}` : ''}`.trim()
    : 'Vehicle Info N/A'
  
  const route = apiInvoice.order?.quote 
    ? `${apiInvoice.order.quote.pickupCity}, ${apiInvoice.order.quote.pickupState} → ${apiInvoice.order.quote.deliveryCity}, ${apiInvoice.order.quote.deliveryState}`
    : 'Route N/A'
  
  return {
    id: apiInvoice.invoice_id,
    number: apiInvoice.invoice_id,
    status: (apiInvoice.status as "paid" | "unpaid" | "overdue" | "processing" | "cancelled") || "unpaid",
    statusLabel: apiInvoice.status.charAt(0).toUpperCase() + apiInvoice.status.slice(1),
    issueDate: new Date(apiInvoice.issue_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    dueDate: new Date(apiInvoice.due_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }),
    paidDate: apiInvoice.paid_date ? new Date(apiInvoice.paid_date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    }) : undefined,
    amount: apiInvoice.total_amount,
    subtotal: apiInvoice.subtotal,
    tax: apiInvoice.tax_amount,
    taxRate: apiInvoice.tax_rate || (apiInvoice.gst_rate || 0) + ((apiInvoice as any).qst_rate || 0) + ((apiInvoice as any).hst_rate || 0) + ((apiInvoice as any).pst_rate || 0),
    gstRate: apiInvoice.gst_rate || 0,
    gstAmount: apiInvoice.gst_amount || 0,
    qstRate: (apiInvoice as any).qst_rate || 0,
    qstAmount: (apiInvoice as any).qst_amount || 0,
    hstRate: (apiInvoice as any).hst_rate || 0,
    hstAmount: (apiInvoice as any).hst_amount || 0,
    pstRate: (apiInvoice as any).pst_rate || 0,
    pstAmount: (apiInvoice as any).pst_amount || 0,
    lineItems: apiInvoice.lineItems?.map(item => ({
      description: item.description,
      details: `Quantity: ${item.quantity}`,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      total: item.total_price,
    })) || [
      {
        description: 'Vehicle Transport Service',
        details: vehicleInfo,
        quantity: 1,
        unitPrice: apiInvoice.subtotal,
        total: apiInvoice.subtotal,
      }
    ],
    customer: {
      name: apiInvoice.customer ? `${apiInvoice.customer.first_name} ${apiInvoice.customer.last_name}` : 'N/A',
      email: apiInvoice.user?.email || apiInvoice.customer?.email || 'N/A',
      phone: apiInvoice.user?.phone || apiInvoice.customer?.phone || 'N/A',
      company: apiInvoice.customer?.company || 'N/A',
      billingAddress: userBillingAddress ? {
        street: userBillingAddress.address || 'N/A',
        city: userBillingAddress.city || 'N/A',
        province: userBillingAddress.province || 'N/A',
        postalCode: userBillingAddress.postalCode || 'N/A',
        country: userBillingAddress.country || 'Canada',
      } : {
        street: apiInvoice.customer?.billing_address?.street || 'N/A',
        city: apiInvoice.customer?.billing_address?.city || 'N/A',
        province: apiInvoice.customer?.billing_address?.province || 'N/A',
        postalCode: apiInvoice.customer?.billing_address?.postal_code || 'N/A',
        country: apiInvoice.customer?.billing_address?.country || 'Canada',
      },
    },
    company: {
      name: apiInvoice.fromCompanyName || 'Central Fleet Transport',
      address: {
        street: apiInvoice.fromStreetAddress || '456 Transport Way',
        city: apiInvoice.fromCity || 'Montreal',
        province: apiInvoice.fromProvince || 'QC',
        postalCode: apiInvoice.fromPostalCode || 'H3B 2Y7',
        country: apiInvoice.fromCountry || 'Canada',
      },
      phone: apiInvoice.fromPhone || '(514) 556-3597',
      email: apiInvoice.fromEmail || 'info@centralfleet.ca',
      taxId: apiInvoice.fromTaxId || '123456789 RT0001',
    },
    payment: apiInvoice.payment_method ? {
      method: apiInvoice.payment_method,
      reference: apiInvoice.payment_reference || 'N/A',
      processedDate: apiInvoice.paid_date ? new Date(apiInvoice.paid_date).toLocaleDateString('en-US', { 
        month: 'long', day: 'numeric', year: 'numeric' 
      }) : 'N/A',
      amount: apiInvoice.total_amount,
    } : undefined,
    terms: apiInvoice.terms ? apiInvoice.terms.split('. ').filter(term => term.trim()) : [
      'Payment is due within 30 days of invoice date',
      'Late payments may incur additional fees',
      'All services are subject to our Terms of Service',
      'Insurance coverage: $100,000 per vehicle',
    ],
    // Pickup and Delivery locations
    pickupLocation: apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.pickupAddress || 'Address not available',
      city: apiInvoice.order.quote.pickupCity || '',
      state: apiInvoice.order.quote.pickupState || '',
      zip: (apiInvoice.order.quote as any).pickupZip || ''
    } : null,
    deliveryLocation: apiInvoice.order?.quote ? {
      address: apiInvoice.order.quote.deliveryAddress || 'Address not available',
      city: apiInvoice.order.quote.deliveryCity || '',
      state: apiInvoice.order.quote.deliveryState || '',
      zip: (apiInvoice.order.quote as any).deliveryZip || ''
    } : null,
    // Vehicle details for the table
    vehicles: apiInvoice.order?.quote?.vehicles ?
      apiInvoice.order.quote.vehicles.map(v => ({
        id: v.id || 0,
        year: v.year?.toString() || '',
        make: v.make || '',
        model: v.model || '',
        vin: v.vin || '',
      })) : null,
    order: {
      id: apiInvoice.order?.orderId || 'N/A',
      status: apiInvoice.order?.status || 'N/A',
      vehicle: vehicleInfo,
      route: route,
      vehicleId: apiInvoice.order?.vehicleId || 0,
    },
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
  const [userBillingAddress, setUserBillingAddress] = useState<any>(null)
  
  // API state
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [summaryData, setSummaryData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  
  // Pagination state
  const [totalInvoices, setTotalInvoices] = useState(0)
  const itemsPerPage = 10
  const pagination = usePagination(totalInvoices, itemsPerPage)

  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  
  // Fetch user's billing address
  const fetchUserBillingAddress = async () => {
    try {
      const response = await fetch('/api/profile/me', {
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.user && data.user.billingAddress) {
          setUserBillingAddress(data.user.billingAddress)
        } else {
          setUserBillingAddress(null)
        }
      } else {
        console.warn('Profile API returned error status:', response.status)
        setUserBillingAddress(null)
      }
    } catch (err) {
      console.error('Error fetching user billing address:', err)
      setUserBillingAddress(null)
    }
  }
  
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
        getInvoices(Number(user.id), statusFilter !== "all" ? statusFilter : undefined, {
          limit: itemsPerPage,
          offset: (pagination.currentPage - 1) * itemsPerPage,
          search: searchTerm
        }),
        getInvoiceSummary(Number(user.id))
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
      fetchUserBillingAddress()
    }
  }, [statusFilter, user, isAuthLoading, pagination.currentPage, searchTerm])

  const displayedInvoices = invoices.map(formatInvoiceForDisplay) // API handles pagination and filtering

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
    pagination.setCurrentPage(1) // Reset to first page when clearing filters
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

  const handleDownloadPDF = async (invoiceId: string) => {
    setLoading(invoiceId, true)
    try {
      // Fetch the full invoice data
      const fullInvoice = await getInvoiceById(invoiceId)
      if (!fullInvoice) {
        alert(`❌ Could not load invoice ${invoiceId}`)
        return
      }
      
      // Transform to PDF format
      const pdfInvoice = await transformInvoiceForPDF(fullInvoice, userBillingAddress)
      
      // Generate and download the PDF using React-PDF for pixel-perfect design
      await generateInvoicePDFReact({
        number: pdfInvoice.number,
        issueDate: pdfInvoice.issueDate,
        dueDate: pdfInvoice.dueDate,
        subtotal: pdfInvoice.subtotal,
        tax: pdfInvoice.tax,
        taxRate: pdfInvoice.taxRate,
        gstRate: pdfInvoice.gstRate,
        gstAmount: pdfInvoice.gstAmount,
        qstRate: pdfInvoice.qstRate,
        qstAmount: pdfInvoice.qstAmount,
        hstRate: pdfInvoice.hstRate,
        hstAmount: pdfInvoice.hstAmount,
        pstRate: pdfInvoice.pstRate,
        pstAmount: pdfInvoice.pstAmount,
        amount: pdfInvoice.amount,
        customer: {
          name: pdfInvoice.customer.name,
          company: pdfInvoice.customer.company,
          phone: pdfInvoice.customer.phone || 'N/A',
          email: pdfInvoice.customer.email || 'N/A',
          billingAddress: {
            street: pdfInvoice.customer.billingAddress.street,
            city: pdfInvoice.customer.billingAddress.city,
            province: pdfInvoice.customer.billingAddress.province,
            postalCode: pdfInvoice.customer.billingAddress.postalCode,
          },
        },
        company: {
          name: pdfInvoice.company.name,
          address: {
            street: pdfInvoice.company.address.street,
            city: pdfInvoice.company.address.city,
            province: pdfInvoice.company.address.province,
            postalCode: pdfInvoice.company.address.postalCode,
          },
          phone: pdfInvoice.company.phone,
          email: pdfInvoice.company.email,
          taxId: pdfInvoice.company.taxId || '123456789 RT0001',
        },
        lineItems: pdfInvoice.lineItems,
        pickupLocation: pdfInvoice.pickupLocation,
        deliveryLocation: pdfInvoice.deliveryLocation,
        vehicles: pdfInvoice.vehicles,
        order: pdfInvoice.order,
      })
      
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert(`❌ Failed to generate PDF for invoice ${invoiceId}`)
    } finally {
      setLoading(invoiceId, false)
    }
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
          <>
            {/* Header Skeleton */}
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-96"></div>
            </div>

            {/* Summary Cards Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 3 }).map((_, index) => (
                <Card key={`summary-${index}`} className="card">
                  <CardContent className="p-4 sm:p-6">
                    <div className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                      <div className="h-8 bg-gray-200 rounded w-24 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Filters Skeleton */}
            <Card className="card">
              <CardContent className="p-4 sm:p-6">
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
                  <div className="h-10 bg-gray-200 rounded w-full"></div>
                </div>
              </CardContent>
            </Card>

            {/* Table Skeleton */}
            <Card className="card">
              <CardHeader className="p-4 sm:p-6">
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-32"></div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        {Array.from({ length: 7 }).map((_, index) => (
                          <th key={`header-${index}`} className="text-left py-3 px-6">
                            <div className="h-4 bg-gray-200 rounded w-20"></div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={`loading-${index}`} className="h-16">
                          {Array.from({ length: 7 }).map((_, cellIndex) => (
                            <td key={`cell-${index}-${cellIndex}`} className="py-3 px-6">
                              <div className="animate-pulse">
                                <div className="h-4 bg-gray-200 rounded w-16"></div>
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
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
            {/* Page Header - Responsive */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-left">
            <h1 className="text-2xl font-bold text-gray-900">Invoices & Billing</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your transport invoices and payments</p>
          </div>
        </div>

        {/* Summary Cards - Responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {summaryStats.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.title} className="card">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">{stat.subValue}</p>
                    </div>
                    <div className={`p-2 sm:p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Status Tabs - Responsive */}
        <Card className="card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex overflow-x-auto gap-2 mb-4 pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-x-visible sm:mx-0 sm:px-0 sm:pb-0">
              {statusTabs.map((tab) => {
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
                    placeholder="Search by invoice, order ID, VIN, vehicle..."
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

              {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
                <Button variant="outline" onClick={clearFilters} className="flex items-center justify-center bg-transparent w-full sm:w-auto">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter Summary - Responsive */}
            {(searchTerm || statusFilter !== "all" || dateRange.from || dateRange.to) && (
              <div className="mt-3 text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                Showing {Math.min(itemsPerPage, totalInvoices)} of {totalInvoices} invoices
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {(dateRange.from || dateRange.to) && ` in selected date range`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Invoices Table - Responsive */}
        <Card className="card">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="flex items-center justify-between">
              <span className="text-xl sm:text-2xl font-bold text-gray-900">Invoices ({totalInvoices})</span>
              <Dialog open={isDateRangeModalOpen} onOpenChange={setIsDateRangeModalOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" onClick={openDateRangeModal} className="flex-shrink-0">
                    <Filter className="h-4 w-4 mr-2" />
                    <span className="truncate">{getDateRangeButtonText()}</span>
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
            {/* Mobile Card View */}
            <div className="block sm:hidden">
              {displayedInvoices.length > 0 ? (
                <div className="p-4 space-y-4">
                  {displayedInvoices.map((invoice) => (
                    <div key={invoice.id} className="bg-gray-50 rounded-lg p-4 space-y-3">
                      {/* Invoice ID and Status */}
                      <div className="flex justify-between items-start">
                        <div
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                          onClick={() => router.push(`/invoices/${invoice.id}`)}
                        >
                          {invoice.id}
                        </div>
                        <Badge className={`${getStatusColor(invoice.status)} text-xs px-2 py-1`}>
                          {invoice.statusLabel}
                        </Badge>
                      </div>

                      {/* Order ID */}
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Order ID</p>
                        <div
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                          onClick={() => router.push(`/orders/${invoice.orderId}`)}
                        >
                          {invoice.orderId}
                        </div>
                        <Badge className={`${getStatusColor(invoice.orderStatus)} text-xs mt-1`}>
                          Order: {invoice.orderStatus.replace("_", " ")}
                        </Badge>
                      </div>

                      {/* Vehicle Info */}
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Vehicle</p>
                        <p className="text-sm font-medium text-gray-900">{invoice.vehicleInfo}</p>
                        <p className="text-xs text-gray-600">VIN: ...{invoice.vehicleVin}</p>
                      </div>

                      {/* Amount and Dates */}
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-xs text-gray-500">Amount</p>
                          <p className="text-sm font-medium text-gray-900">${invoice.amount.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">Due Date</p>
                          <p className="text-sm text-gray-900">{formatDate(invoice.dueDate)}</p>
                          {invoice.status === "overdue" && (
                            <div className="flex items-center text-xs text-red-600 mt-1">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Overdue
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Dates and Actions */}
                      <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                        <div className="text-xs text-gray-500">
                          <div className="flex items-center mb-1">
                            <CalendarIcon className="h-3 w-3 mr-1" />
                            Issued: {formatDate(invoice.issuedDate)}
                          </div>
                          {invoice.paidDate && (
                            <div className="flex items-center text-green-600">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Paid: {formatDate(invoice.paidDate)}
                            </div>
                          )}
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="View Invoice Details"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                            className="p-1"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Download PDF"
                            onClick={() => handleDownloadPDF(invoice.id)}
                            disabled={loadingStates[invoice.id]}
                            className="p-1"
                          >
                            {loadingStates[invoice.id] ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 px-4">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
                  <p className="text-gray-500 mb-4">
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
                </div>
              )}
            </div>

            {/* Desktop/Tablet Table View */}
            <div className="hidden sm:block">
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
                    {isLoading ? (
                      // Loading skeleton rows
                      Array.from({ length: 5 }).map((_, index) => (
                        <tr key={`loading-${index}`} className="h-16">
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                              <div className="h-3 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-6 bg-gray-200 rounded w-16"></div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="animate-pulse">
                              <div className="h-8 bg-gray-200 rounded w-16"></div>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      displayedInvoices.map((invoice) => (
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
                            title="View Invoice Details"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Download PDF"
                            onClick={() => handleDownloadPDF(invoice.id)}
                            disabled={loadingStates[invoice.id]}
                          >
                            {loadingStates[invoice.id] ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                    )}
                </tbody>
              </table>
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Empty State */}
        {displayedInvoices.length === 0 && (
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
        </>
        )}

        {/* Pagination Controls */}
        <Pagination
          currentPage={pagination.currentPage}
          totalItems={totalInvoices}
          itemsPerPage={itemsPerPage}
          onPageChange={pagination.handlePageChange}
          itemName="invoices"
          loading={isLoading}
        />


        {/* Bulk Actions Footer - Responsive */}
        {displayedInvoices.length > 0 && (
          <Card className="card">
            <CardContent className="p-4">
              <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                  Showing {Math.min(itemsPerPage, totalInvoices)} of {totalInvoices} invoices
                  {(dateRange.from || dateRange.to) && <span className="ml-2 text-blue-600">• Date filtered</span>}
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button variant="outline" size="sm" className="w-full sm:w-auto">
                    <Download className="h-4 w-4 mr-2" />
                    Download All
                  </Button>
                  <Button variant="outline" size="sm" className="w-full sm:w-auto">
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
