"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/date-picker"
import { Checkbox } from "@/components/ui/checkbox"
import AdminLayout from "@/components/layout/admin-layout"
import {
  Search,
  Download,
  FileText,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  Filter,
  MoreHorizontal,
  X,
  Loader2,
  CalendarIcon,
  Trash2,
  Eye,
  Mail,
  Plus,
  Calendar,
  Table
} from "lucide-react"
import { 
  getAllInvoices, 
  getInvoiceStats, 
  bulkUpdateInvoiceStatus, 
  exportInvoicesData,
  markOverdueInvoices,
  getInvoiceById,
  Invoice 
} from "@/lib/api/invoices"
import { generateInvoicePDFReact } from "@/lib/pdf-react"
import { useRouter } from "next/navigation"

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
    case "paid":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
    case "awaiting_pickup":
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "pending":
    case "order_received":
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
    case "overdue":
    case "refunded":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const formatStatus = (status: string) => {
  return status
    .replace(/_/g, ' ') // Replace underscores with spaces
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case "paid":
      return <CheckCircle className="h-3 w-3" />
    case "unpaid":
      return <Clock className="h-3 w-3" />
    case "overdue":
      return <AlertTriangle className="h-3 w-3" />
    case "processing":
      return <Clock className="h-3 w-3" />
    case "cancelled":
    case "refunded":
      return <FileText className="h-3 w-3" />
    default:
      return <FileText className="h-3 w-3" />
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

// Helper function to transform API invoice data to PDF format
const transformInvoiceForPDF = async (apiInvoice: Invoice) => {
  // Extract vehicle information - try multiple sources
  const vehicle = apiInvoice.order?.vehicle || apiInvoice.order?.quote?.vehicles?.[0]
  const vehicleInfo = vehicle 
    ? `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.type ? ` ${vehicle.type}` : ''}`.trim()
    : 'Vehicle Info N/A'
  
  const route = apiInvoice.order?.quote 
    ? `${apiInvoice.order.quote.pickupCity}, ${apiInvoice.order.quote.pickupState} → ${apiInvoice.order.quote.deliveryCity}, ${apiInvoice.order.quote.deliveryState}`
    : 'Route N/A'
  
  // Extract pickup and delivery addresses with proper structure
  const pickupLocation = apiInvoice.order?.quote ? {
    address: apiInvoice.order.quote.pickupAddress || 'Address not available',
    city: apiInvoice.order.quote.pickupCity || '',
    state: apiInvoice.order.quote.pickupState || '',
    zip: (apiInvoice.order.quote as any).pickupZip || ''
  } : null
    
  const deliveryLocation = apiInvoice.order?.quote ? {
    address: apiInvoice.order.quote.deliveryAddress || 'Address not available', 
    city: apiInvoice.order.quote.deliveryCity || '',
    state: apiInvoice.order.quote.deliveryState || '',
    zip: (apiInvoice.order.quote as any).deliveryZip || ''
  } : null
  
  return {
    id: apiInvoice.invoice_id,
    number: apiInvoice.invoice_id,
    status: (apiInvoice.status as "paid" | "unpaid" | "overdue" | "processing" | "cancelled") || "unpaid",
    statusLabel: formatStatus(apiInvoice.status),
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
    taxRate: (apiInvoice.tax_rate || (apiInvoice.gst_rate || 0) + (apiInvoice.pst_rate || 0)) * 100,
    gstRate: apiInvoice.gst_rate || 0,
    gstAmount: apiInvoice.gst_amount || 0,
    qstRate: (apiInvoice as any).qst_rate || 0,
    qstAmount: (apiInvoice as any).qst_amount || 0,
    hstRate: (apiInvoice as any).hst_rate || 0,
    hstAmount: (apiInvoice as any).hst_amount || 0,
    pstRate: (apiInvoice as any).pst_rate || 0,
    pstAmount: (apiInvoice as any).pst_amount || 0,
    lineItems: apiInvoice.order?.quote?.vehicles && apiInvoice.order.quote.vehicles.length > 1 ? 
      apiInvoice.order.quote.vehicles.map((v, index) => ({
        description: `Vehicle Transport Service (${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''})`.trim(),
        details: `Quantity: 1`,
        quantity: 1,
        unitPrice: apiInvoice.subtotal / (apiInvoice.order?.quote?.vehicles?.length || 1),
        total: apiInvoice.subtotal / (apiInvoice.order?.quote?.vehicles?.length || 1),
      })) :
      (vehicle ? [
        {
          description: `Vehicle Transport Service`,
          details: `Quantity: 1`,
          quantity: 1,
          unitPrice: apiInvoice.subtotal,
          total: apiInvoice.subtotal,
        }
      ] : apiInvoice.lineItems?.map(item => ({
        description: item.description.length > 30 ? item.description.substring(0, 30) + '...' : item.description,
        details: `Quantity: ${item.quantity}`,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        total: item.total_price,
      })) || [
        {
          description: 'Vehicle Transport Service',
          details: `Quantity: 1`,
          quantity: 1,
          unitPrice: apiInvoice.subtotal,
          total: apiInvoice.subtotal,
        }
      ]),
    customer: {
      name: apiInvoice.customer ? `${apiInvoice.customer.first_name} ${apiInvoice.customer.last_name}` : 
             apiInvoice.user ? `${apiInvoice.user.firstName} ${apiInvoice.user.lastName}` : 'Customer Name',
      company: apiInvoice.customer?.company || apiInvoice.user?.company || 'Individual',
      phone: apiInvoice.customer?.phone || apiInvoice.user?.phone || 'N/A',
      email: apiInvoice.customer?.email || apiInvoice.user?.email || 'N/A',
      billingAddress: {
        street: apiInvoice.customer?.billing_address?.street || 
                apiInvoice.user?.billingAddress?.address || 'Address not provided',
        city: apiInvoice.customer?.billing_address?.city || 
              apiInvoice.user?.billingAddress?.city || 'City not provided',
        province: apiInvoice.customer?.billing_address?.province || 
                  apiInvoice.user?.billingAddress?.province || 'Province not provided',
        postalCode: apiInvoice.customer?.billing_address?.postal_code || 
                    apiInvoice.user?.billingAddress?.postalCode || 'Postal code not provided',
      },
    },
    company: {
      name: apiInvoice.fromCompanyName || 'Central Fleet Transport',
      address: {
        street: apiInvoice.fromStreetAddress || '456 Transport Way',
        city: apiInvoice.fromCity || 'Montreal',
        province: apiInvoice.fromProvince || 'QC',
        postalCode: apiInvoice.fromPostalCode || 'H3B 2Y7',
      },
      phone: apiInvoice.fromPhone || '(514) 556-3597',
      email: apiInvoice.fromEmail || 'info@centralfleet.ca',
      taxId: apiInvoice.fromTaxId || '123456789 RT0001',
    },
    // Additional data for enhanced PDF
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
    vehicles: apiInvoice.order?.quote?.vehicles ? 
      apiInvoice.order.quote.vehicles.map(v => ({
        id: v.id || 0,
        year: v.year?.toString() || '',
        make: v.make || '',
        model: v.model || '',
        vin: v.vin || '',
      })) : 
      (vehicle ? [{
        id: vehicle.id || 0,
        year: vehicle.year?.toString() || '',
        make: vehicle.make || '',
        model: vehicle.model || '',
        vin: vehicle.vin || '',
      }] : null),
    order: {
      id: apiInvoice.order?.orderId || 'N/A',
      status: apiInvoice.order?.status || 'N/A',
      vehicle: vehicleInfo,
      route: route,
      vehicleId: apiInvoice.order?.vehicleId || 0,
    },
  }
}

export default function AdminInvoicesPage() {
  const router = useRouter()
  
  // Data state
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filter state
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [customerFilter, setCustomerFilter] = useState("all")
  const [dateRangeFilter, setDateRangeFilter] = useState("all")
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  })
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(20)
  const [totalCount, setTotalCount] = useState(0)
  
  // Selection state
  const [selectedInvoices, setSelectedInvoices] = useState<Set<number>>(new Set())
  const [isSelectAll, setIsSelectAll] = useState(false)
  
  // Bulk actions state
  const [isBulkActionLoading, setIsBulkActionLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isMarkingOverdue, setIsMarkingOverdue] = useState(false)
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  const [showColumnCustomizer, setShowColumnCustomizer] = useState(false)
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    invoiceInfo: true,
    customer: true,
    order: true,
    vehicle: true,
    amount: true,
    dueDate: true,
    status: true,
    actions: true
  })

  // Enhanced filtering with customer and date range filters
  const filteredInvoices = useMemo(() => {
    let filtered = invoices

    // Apply search filter (enhanced to include VIN and vehicle info)
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((invoice) => {
        const customerName = invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : ''
        const vehicleInfo = invoice.order?.vehicle 
          ? `${invoice.order.vehicle.year} ${invoice.order.vehicle.make} ${invoice.order.vehicle.model}${invoice.order.vehicle.type ? ` ${invoice.order.vehicle.type}` : ''}`.trim()
          : ''
        const vinLast6 = invoice.order?.vehicle?.vin?.slice(-6) || ''
        
        const searchableText = [
          invoice.invoice_id,
          invoice.order?.orderId || '',
          customerName,
          invoice.customer?.email || '',
          vehicleInfo,
          vinLast6,
        ].join(" ").toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply customer filter
    if (customerFilter !== "all") {
      filtered = filtered.filter((invoice) => {
        const customerName = invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : ''
        return customerName === customerFilter
      })
    }

    // Apply date range filter
    if (dateRangeFilter !== "all") {
      const now = new Date()
      const filterDate = new Date()

      switch (dateRangeFilter) {
        case "last_30_days":
          filterDate.setDate(now.getDate() - 30)
          break
        case "last_90_days":
          filterDate.setDate(now.getDate() - 90)
          break
        case "this_year":
          filterDate.setFullYear(now.getFullYear(), 0, 1)
          break
      }

      if (dateRangeFilter !== "all") {
        filtered = filtered.filter((invoice) => new Date(invoice.issue_date) >= filterDate)
      }
    }

    return filtered
  }, [invoices, searchTerm, customerFilter, dateRangeFilter])

  // Get unique customers for filter dropdown
  const uniqueCustomers = useMemo(() => {
    const customers = invoices
      .filter(invoice => invoice.customer)
      .map(invoice => `${invoice.customer!.first_name} ${invoice.customer!.last_name}`)
      .filter((name, index, arr) => arr.indexOf(name) === index)
      .sort()
    return customers
  }, [invoices])

  // Load data
  const loadData = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const filters = {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchTerm || undefined,
        start_date: dateRange.from?.toISOString(),
        end_date: dateRange.to?.toISOString(),
        limit: pageSize,
        offset: (currentPage - 1) * pageSize,
      }
      
      const [invoicesResponse, statsData] = await Promise.all([
        getAllInvoices(filters),
        getInvoiceStats()
      ])
      
      setInvoices(invoicesResponse.invoices)
      setTotalCount(invoicesResponse.total)
      setStats(statsData)
    } catch (err) {
      console.error('Error loading admin invoices:', err)
      setError('Failed to load invoices. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [currentPage, statusFilter, searchTerm, dateRange])

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCustomerFilter("all")
    setDateRangeFilter("all")
    setDateRange({ from: undefined, to: undefined })
  }

  // Selection handlers
  const handleSelectInvoice = (invoiceId: number, checked: boolean) => {
    const newSelected = new Set(selectedInvoices)
    if (checked) {
      newSelected.add(invoiceId)
    } else {
      newSelected.delete(invoiceId)
    }
    setSelectedInvoices(newSelected)
    setIsSelectAll(newSelected.size === invoices.length && invoices.length > 0)
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInvoices(new Set(invoices.map(inv => inv.id)))
    } else {
      setSelectedInvoices(new Set())
    }
    setIsSelectAll(checked)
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
      // If all are visible, hide all except Invoice Info column
      setVisibleColumns({
        invoiceInfo: true, // Keep Invoice Info selected by default
        customer: false,
        order: false,
        vehicle: false,
        amount: false,
        dueDate: false,
        status: false,
        actions: false // Also uncheck Actions column
      })
    } else {
      // If not all are visible, show all
      setVisibleColumns({
        invoiceInfo: true,
        customer: true,
        order: true,
        vehicle: true,
        amount: true,
        dueDate: true,
        status: true,
        actions: true
      })
    }
  }

  // Enhanced bulk actions
  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedInvoices.size === 0) return
    
    try {
      setIsBulkActionLoading(true)
      const result = await bulkUpdateInvoiceStatus(Array.from(selectedInvoices), status)
      
      if (result.success) {
        setSelectedInvoices(new Set())
        setIsSelectAll(false)
        await loadData()
        alert(`Successfully updated ${result.updated_count} invoices to ${status}`)
      } else {
        alert('Failed to update invoices')
      }
    } catch (error) {
      console.error('Error updating invoices:', error)
      alert('Failed to update invoices')
    } finally {
      setIsBulkActionLoading(false)
    }
  }

  const handleBulkAction = (action: string) => {
    if (selectedInvoices.size === 0) {
      alert("Please select invoices first")
      return
    }
    
    switch (action) {
      case "send_reminder":
        alert(`Sending payment reminders for ${selectedInvoices.size} invoices`)
        break
      case "mark_paid":
        handleBulkStatusUpdate("paid")
        break
      case "export":
        handleExport()
        break
      default:
        alert(`Bulk action: ${action} for ${selectedInvoices.size} invoices`)
    }
  }

  const handleExport = async () => {
    try {
      setIsExporting(true)
      const filters = {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchTerm || undefined,
        start_date: dateRange.from?.toISOString(),
        end_date: dateRange.to?.toISOString(),
      }
      
      const data = await exportInvoicesData(filters)
      
      // Convert to CSV and download
      if (data.length > 0) {
        const headers = Object.keys(data[0])
        const csvContent = [
          headers.join(','),
          ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
        ].join('\n')
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`
        link.click()
      } else {
        alert('No data to export')
      }
    } catch (error) {
      console.error('Error exporting invoices:', error)
      alert('Failed to export invoices')
    } finally {
      setIsExporting(false)
    }
  }

  const handleMarkOverdue = async () => {
    try {
      setIsMarkingOverdue(true)
      const result = await markOverdueInvoices()
      
      if (result.success) {
        await loadData()
        alert(`Marked ${result.count} invoices as overdue`)
      } else {
        alert('Failed to mark overdue invoices')
      }
    } catch (error) {
      console.error('Error marking overdue invoices:', error)
      alert('Failed to mark overdue invoices')
    } finally {
      setIsMarkingOverdue(false)
    }
  }

  // Enhanced status tabs
  const statusTabs = [
    { key: "all", label: "All", count: filteredInvoices.length, icon: FileText },
    { key: "unpaid", label: "Unpaid", count: filteredInvoices.filter(i => i.status === "unpaid").length, icon: Clock },
    { key: "paid", label: "Paid", count: filteredInvoices.filter(i => i.status === "paid").length, icon: CheckCircle },
    { key: "overdue", label: "Overdue", count: filteredInvoices.filter(i => i.status === "overdue").length, icon: AlertTriangle },
    { key: "processing", label: "Processing", count: filteredInvoices.filter(i => i.status === "processing").length, icon: CreditCard },
    { key: "cancelled", label: "Cancelled", count: filteredInvoices.filter(i => i.status === "cancelled").length, icon: X },
  ]

  // Enhanced summary stats
  const totalOutstanding = invoices
    .filter((i) => i.status === "unpaid" || i.status === "overdue")
    .reduce((sum, i) => sum + i.total_amount, 0)

  const overdueInvoices = invoices.filter((i) => i.status === "overdue")
  const overdueAmount = overdueInvoices.reduce((sum, i) => sum + i.total_amount, 0)

  const paidThisMonth = invoices
    .filter(
      (i) =>
        i.status === "paid" && 
        i.paid_date && 
        new Date(i.paid_date).getMonth() === new Date().getMonth() &&
        new Date(i.paid_date).getFullYear() === new Date().getFullYear()
    )
    .reduce((sum, i) => sum + i.total_amount, 0)

  const paidThisMonthCount = invoices.filter(
    (i) =>
      i.status === "paid" && 
      i.paid_date && 
      new Date(i.paid_date).getMonth() === new Date().getMonth() &&
      new Date(i.paid_date).getFullYear() === new Date().getFullYear()
  ).length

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
      const pdfInvoice = await transformInvoiceForPDF(fullInvoice)
      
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

  const totalPages = Math.ceil(totalCount / pageSize)

  if (isLoading && !stats) {
    return (
      <AdminLayout currentPage="invoices">
        <div className="space-y-6">
          {/* Header Skeleton */}
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-96"></div>
          </div>

          {/* Summary Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={`summary-${index}`} className="card">
                <CardContent className="p-6">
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
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
                <div className="h-10 bg-gray-200 rounded w-full"></div>
              </div>
            </CardContent>
          </Card>

          {/* Table Skeleton */}
          <Card className="card">
            <CardHeader>
              <div className="animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-32"></div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {Array.from({ length: 9 }).map((_, index) => (
                        <th key={`header-${index}`} className="text-left py-3 px-6">
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <tr key={`loading-${index}`} className="h-16">
                        {Array.from({ length: 9 }).map((_, cellIndex) => (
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
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout currentPage="invoices">
      <div className="space-y-6">
        {/* Enhanced Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Finance & Invoicing</h1>
            <p className="text-gray-600 mt-1">Manage invoices, payments, and financial operations</p>
          </div>
          <div className="flex space-x-3">
            <Button 
              onClick={handleMarkOverdue} 
              variant="outline"
              disabled={isMarkingOverdue}
              className="bg-transparent"
            >
              {isMarkingOverdue && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Mark Overdue
            </Button>
            <Button 
              onClick={handleExport} 
              variant="outline"
              disabled={isExporting}
              className="bg-transparent"
            >
              {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              Export Report
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </div>
        </div>

        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Outstanding</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalOutstanding)}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {invoices.filter((i) => i.status === "unpaid" || i.status === "overdue").length} invoices
                  </p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Overdue Invoices</p>
                  <p className="text-2xl font-bold text-gray-900">{overdueInvoices.length}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatCurrency(overdueAmount)}</p>
                </div>
                <div className="h-12 w-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Paid This Month</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(paidThisMonth)}</p>
                  <p className="text-xs text-gray-500 mt-1">{paidThisMonthCount} invoices</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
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
              {statusTabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => setStatusFilter(tab.key)}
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

            {/* Enhanced Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by invoice number, order ID, customer, or VIN..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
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
                  value={customerFilter}
                  onChange={(e) => setCustomerFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Customers</option>
                  {uniqueCustomers.map((customer) => (
                    <option key={customer} value={customer}>
                      {customer}
                    </option>
                  ))}
                </select>

                <select
                  value={dateRangeFilter}
                  onChange={(e) => setDateRangeFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Time</option>
                  <option value="last_30_days">Last 30 Days</option>
                  <option value="last_90_days">Last 90 Days</option>
                  <option value="this_year">This Year</option>
                </select>

                {(searchTerm || statusFilter !== "all" || customerFilter !== "all" || dateRangeFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || customerFilter !== "all" || dateRangeFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredInvoices.length} of {invoices.length} invoices
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {customerFilter !== "all" && ` for "${customerFilter}"`}
                {dateRangeFilter !== "all" && ` from "${dateRangeFilter.replace("_", " ")}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Enhanced Bulk Actions */}
        {selectedInvoices.size > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedInvoices.size} invoice{selectedInvoices.size !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("send_reminder")}>
                    Send Reminder
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("mark_paid")}>
                    Mark as Paid
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    Export Selected
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => {
                      setSelectedInvoices(new Set())
                      setIsSelectAll(false)
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enhanced Invoices Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoices ({filteredInvoices.length})</span>
              <div className="flex items-center gap-2">
                {/* Customize Table Button */}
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
                      className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-xl w-64 border border-gray-200 z-50"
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
                            { key: 'invoiceInfo', label: 'Invoice Details' },
                            { key: 'customer', label: 'Customer' },
                            { key: 'order', label: 'Order ID' },
                            { key: 'vehicle', label: 'Vehicle' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'dueDate', label: 'Due Date' },
                            { key: 'status', label: 'Payment Status' },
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
                
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  More Filters
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {error && (
              <div className="p-6 text-center">
                <AlertTriangle className="h-8 w-8 text-red-600 mx-auto mb-3" />
                <p className="text-gray-600 mb-4">{error}</p>
                <Button onClick={loadData} variant="outline">
                  Retry
                </Button>
              </div>
            )}
            
            {!error && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedInvoices.size === filteredInvoices.length && filteredInvoices.length > 0}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      {visibleColumns.invoiceInfo && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Invoice Details
                        </th>
                      )}
                      {visibleColumns.order && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Order ID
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
                      {visibleColumns.amount && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                      )}
                      {visibleColumns.dueDate && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Due Date
                        </th>
                      )}
                      {visibleColumns.status && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Payment Status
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
                    {isLoading ? (
                      // Loading skeleton rows
                      Array.from({ length: 5 }).map((_, index) => (
                        <tr key={`loading-${index}`} className="h-16">
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-4"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                              <div className="h-3 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-36"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-20"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-6 bg-gray-200 rounded w-16"></div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="animate-pulse">
                              <div className="h-8 bg-gray-200 rounded w-16"></div>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : filteredInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center">
                          <div className="text-gray-400 mb-4">
                            <FileText className="h-12 w-12 mx-auto" />
                          </div>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
                          <p className="text-gray-500 mb-4">
                            {searchTerm || statusFilter !== "all" || customerFilter !== "all" || dateRangeFilter !== "all"
                              ? "Try adjusting your search or filter criteria."
                              : "Invoices will appear here as they are generated."}
                          </p>
                          {searchTerm || statusFilter !== "all" || customerFilter !== "all" || dateRangeFilter !== "all" ? (
                            <Button variant="outline" onClick={clearFilters}>
                              <X className="h-4 w-4 mr-2" />
                              Clear Filters
                            </Button>
                          ) : (
                            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                              <Plus className="h-4 w-4 mr-2" />
                              Create Invoice
                            </Button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredInvoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className={`hover:bg-gray-50 h-16 ${selectedInvoices.has(invoice.id) ? "bg-blue-50" : ""}`}
                        >
                          <td className="py-3 px-6">
                            <input
                              type="checkbox"
                              checked={selectedInvoices.has(invoice.id)}
                              onChange={(e) => handleSelectInvoice(invoice.id, e.target.checked)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          {visibleColumns.invoiceInfo && (
                            <td className="py-3 px-6">
                              <div className="space-y-0.5">
                                <p
                                  className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]"
                                  onClick={() => router.push(`/admin/invoices/${invoice.invoice_id}`)}
                                >
                                  {invoice.invoice_id}
                                </p>
                                <div className="flex items-center text-xs text-gray-400 leading-tight">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  Issued: {formatDate(invoice.issue_date)}
                                </div>
                                {/* <p className="text-xs text-gray-500 leading-tight">Terms: {invoice.terms || 'Net 30'}</p> */}
                              </div>
                            </td>
                          )}
                          {visibleColumns.order && (
                            <td className="py-3 px-6">
                              <p
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[120px]"
                                onClick={() => router.push(`/admin/orders/${invoice.order?.id}`)}
                              >
                                {invoice.order?.orderId || 'N/A'}
                              </p>
                            </td>
                          )}
                          {visibleColumns.customer && (
                            <td className="py-3 px-6">
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                                  {invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : 'N/A'}
                                </p>
                              </div>
                            </td>
                          )}
                          {visibleColumns.vehicle && (
                            <td className="py-3 px-6">
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                                  {invoice.order?.quote?.vehicles?.[0] 
                                    ? `${invoice.order.quote.vehicles[0].year} ${invoice.order.quote.vehicles[0].make} ${invoice.order.quote.vehicles[0].model}${invoice.order.quote.vehicles[0].type ? ` ${invoice.order.quote.vehicles[0].type}` : ''}`.trim()
                                    : 'N/A'
                                  }
                                </p>
                                {invoice.order?.quote?.vehicles?.[0]?.vin && (
                                  <p className="text-xs text-gray-500 leading-tight">
                                    VIN: ...{invoice.order.quote.vehicles[0].vin.slice(-6)}
                                  </p>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.amount && (
                            <td className="py-3 px-6">
                              <p className="text-sm font-medium text-gray-900 leading-tight">
                                {formatCurrency(invoice.total_amount)}
                              </p>
                            </td>
                          )}
                          {visibleColumns.dueDate && (
                            <td className="py-3 px-6">
                              <div className="space-y-0.5">
                                <p
                                  className={`text-sm leading-tight ${
                                    invoice.status === "overdue" ? "text-red-600 font-medium" : "text-gray-900"
                                  }`}
                                >
                                  {formatDate(invoice.due_date)}
                                </p>
                                {invoice.status === 'overdue' && (
                                  <p className="text-xs text-red-500 leading-tight">Overdue</p>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="py-3 px-6">
                              <div className="space-y-0.5">
                                <Badge
                                  className={`status-badge ${getStatusColor(invoice.status)} text-xs px-2 py-1 whitespace-nowrap flex items-center space-x-1`}
                                >
                                  {getStatusIcon(invoice.status)}
                                  <span>
                                    {formatStatus(invoice.status)}
                                  </span>
                                </Badge>
                                {invoice.paid_date && (
                                  <p className="text-xs text-gray-500 leading-tight">Paid: {formatDate(invoice.paid_date)}</p>
                                )}
                                {invoice.payment_method && (
                                  <p className="text-xs text-gray-500 leading-tight">{invoice.payment_method}</p>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.actions && (
                            <td className="py-3 px-6">
                              <div className="flex items-center space-x-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => router.push(`/admin/invoices/${invoice.invoice_id}`)}
                                  title="View Details"
                                  className="h-8 px-3 text-xs"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  title="Download PDF"
                                  onClick={() => handleDownloadPDF(invoice.invoice_id)}
                                  disabled={loadingStates[invoice.invoice_id]}
                                  className="h-8 px-3 text-xs bg-transparent"
                                >
                                  {loadingStates[invoice.invoice_id] ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Download className="h-3 w-3" />
                                  )}
                                </Button>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <Card className="card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} invoices
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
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
    </AdminLayout>
  )
}