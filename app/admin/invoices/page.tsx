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
} from "lucide-react"
import { 
  getAllInvoices, 
  getInvoiceStats, 
  bulkUpdateInvoiceStatus, 
  exportInvoicesData,
  markOverdueInvoices,
  Invoice 
} from "@/lib/api/invoices"
import { useRouter } from "next/navigation"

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
    case "cancelled":
      return "bg-gray-100 text-gray-800"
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

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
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

  // Bulk actions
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

  // Status tabs
  const statusTabs = [
    { key: "all", label: "All", count: stats?.total_invoices || 0, icon: FileText },
    { key: "unpaid", label: "Unpaid", count: stats?.unpaid_invoices || 0, icon: Clock },
    { key: "paid", label: "Paid", count: stats?.paid_invoices || 0, icon: CheckCircle },
    { key: "overdue", label: "Overdue", count: stats?.overdue_invoices || 0, icon: AlertTriangle },
    { key: "processing", label: "Processing", count: stats?.processing_invoices || 0, icon: CreditCard },
    { key: "cancelled", label: "Cancelled", count: stats?.cancelled_invoices || 0, icon: X },
  ]

  // Summary stats
  const summaryStats = [
    {
      title: "Total Revenue",
      value: formatCurrency(stats?.total_revenue || 0),
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Unpaid Amount",
      value: formatCurrency(stats?.unpaid_amount || 0),
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-50",
    },
    {
      title: "This Month Revenue",
      value: formatCurrency(stats?.this_month_revenue || 0),
      icon: CheckCircle,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Collection Rate",
      value: `${stats?.collection_rate || 0}%`,
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
  ]

  const totalPages = Math.ceil(totalCount / pageSize)

  if (isLoading && !stats) {
    return (
      <AdminLayout currentPage="invoices">
        <div className="space-y-6">
          <Card className="card">
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mr-3" />
              <span className="text-gray-600">Loading admin invoices...</span>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout currentPage="invoices">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Invoice Management</h1>
            <p className="text-gray-600 mt-1">Manage and track all customer invoices</p>
          </div>
          <div className="flex gap-3 mt-4 sm:mt-0">
            <Button 
              onClick={handleMarkOverdue} 
              variant="outline"
              disabled={isMarkingOverdue}
            >
              {isMarkingOverdue && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Mark Overdue
            </Button>
            <Button 
              onClick={handleExport} 
              variant="outline"
              disabled={isExporting}
            >
              {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              Export
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {summaryStats.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.title} className="card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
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

        {/* Status Tabs */}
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
                    onClick={() => setStatusFilter(tab.key)}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200"
                        : "bg-white text-gray-600 border-gray-200"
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
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by invoice ID, order ID, customer name, email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <DatePicker
                  selected={dateRange.from}
                  onSelect={(date) => setDateRange(prev => ({ ...prev, from: date }))}
                  placeholderText="Start Date"
                />
                <DatePicker
                  selected={dateRange.to}
                  onSelect={(date) => setDateRange(prev => ({ ...prev, to: date }))}
                  placeholderText="End Date"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedInvoices.size > 0 && (
          <Card className="card border-blue-200 bg-blue-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedInvoices.size} invoice{selectedInvoices.size !== 1 ? 's' : ''} selected
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      onClick={() => handleBulkStatusUpdate('paid')}
                      disabled={isBulkActionLoading}
                    >
                      Mark as Paid
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleBulkStatusUpdate('processing')}
                      disabled={isBulkActionLoading}
                    >
                      Mark as Processing
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleBulkStatusUpdate('cancelled')}
                      disabled={isBulkActionLoading}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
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
            </CardContent>
          </Card>
        )}

        {/* Invoices Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoices ({totalCount})</span>
              <div className="text-sm text-gray-500">
                Page {currentPage} of {totalPages}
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
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left py-3 px-6 w-12">
                        <Checkbox
                          checked={isSelectAll}
                          onCheckedChange={handleSelectAll}
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Invoice
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Customer
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Order
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Amount
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Due Date
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {isLoading ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center">
                          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
                          <p className="text-gray-600 mt-2">Loading invoices...</p>
                        </td>
                      </tr>
                    ) : invoices.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center">
                          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
                          <p className="text-gray-500">
                            {searchTerm || statusFilter !== 'all' || dateRange.from || dateRange.to
                              ? "Try adjusting your search or filter criteria."
                              : "Invoices will appear here once orders are completed."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      invoices.map((invoice) => (
                        <tr key={invoice.id} className="hover:bg-gray-50">
                          <td className="py-4 px-6">
                            <Checkbox
                              checked={selectedInvoices.has(invoice.id)}
                              onCheckedChange={(checked) => handleSelectInvoice(invoice.id, !!checked)}
                            />
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p 
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                onClick={() => router.push(`/admin/invoices/${invoice.invoice_id}`)}
                              >
                                {invoice.invoice_id}
                              </p>
                              <p className="text-xs text-gray-500">
                                Issued: {formatDate(invoice.issue_date)}
                              </p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : 'N/A'}
                              </p>
                              <p className="text-xs text-gray-500">{invoice.customer?.email || 'N/A'}</p>
                              <p className="text-xs text-gray-500">{invoice.customer?.company || 'N/A'}</p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <p 
                              className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => router.push(`/admin/orders/${invoice.order?.order_id}`)}
                            >
                              {invoice.order?.order_id || 'N/A'}
                            </p>
                          </td>
                          <td className="py-4 px-6">
                            <p className="text-sm font-medium text-gray-900">
                              {formatCurrency(invoice.total_amount)}
                            </p>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-sm text-gray-900">{formatDate(invoice.due_date)}</p>
                              {invoice.status === 'overdue' && (
                                <p className="text-xs text-red-600 flex items-center mt-1">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Overdue
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <Badge className={`${getStatusColor(invoice.status)}`}>
                              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                            </Badge>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`/admin/invoices/${invoice.invoice_id}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => alert(`Email invoice ${invoice.invoice_id}`)}
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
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
      </div>
    </AdminLayout>
  )
}