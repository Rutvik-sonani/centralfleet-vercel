"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Search,
  Filter,
  Plus,
  Eye,
  DollarSign,
  X,
  Calendar,
  Download,
  MoreHorizontal,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
} from "lucide-react"
import { useRouter } from "next/navigation"

// Enhanced Invoice interface for admin
interface AdminInvoice {
  id: string
  invoice_number: string
  order_id: string
  customer_name: string
  customer_id: string
  vehicle_info: {
    vin_last_6: string
    year: string
    make: string
    model: string
  }
  amount: number
  due_date: string
  issue_date: string
  payment_status: "unpaid" | "paid" | "overdue" | "processing" | "refunded"
  payment_method?: string
  payment_date?: string
  days_overdue?: number
  payment_terms: string
}

// Sample admin invoices data
const adminInvoices: AdminInvoice[] = [
  {
    id: "INV-001",
    invoice_number: "INV-2025-001234",
    order_id: "CF-2025-001236",
    customer_name: "Smith Auto Dealership",
    customer_id: "CUST-001",
    vehicle_info: {
      vin_last_6: "123458",
      year: "2023",
      make: "Ford",
      model: "F-150",
    },
    amount: 1850.0,
    due_date: "2025-02-15",
    issue_date: "2025-01-16",
    payment_status: "unpaid",
    payment_terms: "Net 30",
  },
  {
    id: "INV-002",
    invoice_number: "INV-2025-001235",
    order_id: "CF-2025-001238",
    customer_name: "Metro Motors",
    customer_id: "CUST-002",
    vehicle_info: {
      vin_last_6: "123460",
      year: "2024",
      make: "Tesla",
      model: "Model 3",
    },
    amount: 1650.0,
    due_date: "2025-01-27",
    issue_date: "2025-01-12",
    payment_status: "overdue",
    payment_terms: "Net 15",
    days_overdue: 5,
  },
  {
    id: "INV-003",
    invoice_number: "INV-2025-001236",
    order_id: "CF-2025-001239",
    customer_name: "Premium Auto Group",
    customer_id: "CUST-003",
    vehicle_info: {
      vin_last_6: "123461",
      year: "2023",
      make: "Mercedes",
      model: "C-Class",
    },
    amount: 2100.0,
    due_date: "2025-02-24",
    issue_date: "2025-01-25",
    payment_status: "paid",
    payment_method: "Credit Card",
    payment_date: "2025-01-23",
    payment_terms: "Net 30",
  },
  {
    id: "INV-004",
    invoice_number: "INV-2025-001237",
    order_id: "CF-2025-001240",
    customer_name: "West Coast Automotive",
    customer_id: "CUST-004",
    vehicle_info: {
      vin_last_6: "123462",
      year: "2024",
      make: "BMW",
      model: "X5",
    },
    amount: 1750.0,
    due_date: "2025-02-10",
    issue_date: "2025-01-11",
    payment_status: "processing",
    payment_method: "Bank Transfer",
    payment_terms: "Net 30",
  },
]

export default function FinancePage() {
  const [invoices] = useState<AdminInvoice[]>(adminInvoices)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [customerFilter, setCustomerFilter] = useState("all")
  const [dateRangeFilter, setDateRangeFilter] = useState("all")
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const router = useRouter()

  const filteredInvoices = useMemo(() => {
    let filtered = invoices

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((invoice) => {
        const searchableText = [
          invoice.invoice_number,
          invoice.order_id,
          invoice.customer_name,
          invoice.vehicle_info.vin_last_6,
          `${invoice.vehicle_info.year} ${invoice.vehicle_info.make} ${invoice.vehicle_info.model}`,
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((invoice) => invoice.payment_status === statusFilter)
    }

    // Apply customer filter
    if (customerFilter !== "all") {
      filtered = filtered.filter((invoice) => invoice.customer_name === customerFilter)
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
  }, [searchTerm, statusFilter, customerFilter, dateRangeFilter, invoices])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCustomerFilter("all")
    setDateRangeFilter("all")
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
      case "refunded":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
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
      case "refunded":
        return <FileText className="h-3 w-3" />
      default:
        return <FileText className="h-3 w-3" />
    }
  }

  const toggleInvoiceSelection = (invoiceId: string) => {
    setSelectedInvoices((prev) =>
      prev.includes(invoiceId) ? prev.filter((id) => id !== invoiceId) : [...prev, invoiceId],
    )
  }

  const toggleAllInvoices = () => {
    setSelectedInvoices(selectedInvoices.length === filteredInvoices.length ? [] : filteredInvoices.map((i) => i.id))
  }

  const handleBulkAction = (action: string) => {
    if (selectedInvoices.length === 0) {
      alert("Please select invoices first")
      return
    }
    alert(`Bulk action: ${action} for ${selectedInvoices.length} invoices`)
  }

  // Calculate summary metrics
  const totalOutstanding = invoices
    .filter((i) => i.payment_status === "unpaid" || i.payment_status === "overdue")
    .reduce((sum, i) => sum + i.amount, 0)

  const overdueInvoices = invoices.filter((i) => i.payment_status === "overdue")
  const overdueAmount = overdueInvoices.reduce((sum, i) => sum + i.amount, 0)

  const paidThisMonth = invoices
    .filter(
      (i) =>
        i.payment_status === "paid" && i.payment_date && new Date(i.payment_date).getMonth() === new Date().getMonth(),
    )
    .reduce((sum, i) => sum + i.amount, 0)

  const paidThisMonthCount = invoices.filter(
    (i) =>
      i.payment_status === "paid" && i.payment_date && new Date(i.payment_date).getMonth() === new Date().getMonth(),
  ).length

  return (
    <DashboardLayout currentPage="finance">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Finance & Invoicing</h1>
            <p className="text-gray-600 mt-1">Manage invoices, payments, and financial operations</p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" className="bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Outstanding</p>
                  <p className="text-2xl font-bold text-gray-900">${totalOutstanding.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {invoices.filter((i) => i.payment_status === "unpaid" || i.payment_status === "overdue").length}{" "}
                    invoices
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
                  <p className="text-xs text-gray-500 mt-1">${overdueAmount.toLocaleString()}</p>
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
                  <p className="text-2xl font-bold text-gray-900">${paidThisMonth.toLocaleString()}</p>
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
              {[
                { key: "all", label: "All", count: invoices.length, icon: FileText },
                {
                  key: "unpaid",
                  label: "Unpaid",
                  count: invoices.filter((i) => i.payment_status === "unpaid").length,
                  icon: Clock,
                },
                {
                  key: "paid",
                  label: "Paid",
                  count: invoices.filter((i) => i.payment_status === "paid").length,
                  icon: CheckCircle,
                },
                {
                  key: "overdue",
                  label: "Overdue",
                  count: invoices.filter((i) => i.payment_status === "overdue").length,
                  icon: AlertTriangle,
                },
                {
                  key: "processing",
                  label: "Processing",
                  count: invoices.filter((i) => i.payment_status === "processing").length,
                  icon: CreditCard,
                },
              ].map((tab) => {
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

            {/* Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by invoice number, order ID, customer, or VIN..."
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
                  value={customerFilter}
                  onChange={(e) => setCustomerFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Customers</option>
                  <option value="Smith Auto Dealership">Smith Auto Dealership</option>
                  <option value="Metro Motors">Metro Motors</option>
                  <option value="Premium Auto Group">Premium Auto Group</option>
                  <option value="West Coast Automotive">West Coast Automotive</option>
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

        {/* Bulk Actions */}
        {selectedInvoices.length > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedInvoices.length} invoice{selectedInvoices.length !== 1 ? "s" : ""} selected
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
                  <Button size="sm" variant="ghost" onClick={() => setSelectedInvoices([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invoices Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoices ({filteredInvoices.length})</span>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                More Filters
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                        onChange={toggleAllInvoices}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Invoice Details
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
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
                      Payment Status
                    </th>
                    <th className="relative py-3 px-6">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className={`hover:bg-gray-50 h-16 ${selectedInvoices.includes(invoice.id) ? "bg-blue-50" : ""}`}
                    >
                      <td className="py-3 px-6">
                        <input
                          type="checkbox"
                          checked={selectedInvoices.includes(invoice.id)}
                          onChange={() => toggleInvoiceSelection(invoice.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]"
                            onClick={() => router.push(`/invoices/${invoice.invoice_number}`)}
                          >
                            {invoice.invoice_number}
                          </p>
                          <div className="flex items-center text-xs text-gray-400 leading-tight">
                            <Calendar className="h-3 w-3 mr-1" />
                            Issued: {invoice.issue_date}
                          </div>
                          <p className="text-xs text-gray-500 leading-tight">Terms: {invoice.payment_terms}</p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <p
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[120px]"
                          onClick={() => router.push(`/orders/${invoice.order_id}`)}
                        >
                          {invoice.order_id}
                        </p>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                            {invoice.customer_name}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                            {invoice.vehicle_info.year} {invoice.vehicle_info.make} {invoice.vehicle_info.model}
                          </p>
                          <p className="text-xs text-gray-500 leading-tight">
                            VIN: ...{invoice.vehicle_info.vin_last_6}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <p className="text-sm font-medium text-gray-900 leading-tight">
                          ${invoice.amount.toLocaleString()}
                        </p>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p
                            className={`text-sm leading-tight ${
                              invoice.payment_status === "overdue" ? "text-red-600 font-medium" : "text-gray-900"
                            }`}
                          >
                            {invoice.due_date}
                          </p>
                          {invoice.days_overdue && (
                            <p className="text-xs text-red-500 leading-tight">{invoice.days_overdue} days overdue</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <Badge
                            className={`status-badge ${getStatusColor(invoice.payment_status)} text-xs px-2 py-1 whitespace-nowrap flex items-center space-x-1`}
                          >
                            {getStatusIcon(invoice.payment_status)}
                            <span>
                              {invoice.payment_status.charAt(0).toUpperCase() + invoice.payment_status.slice(1)}
                            </span>
                          </Badge>
                          {invoice.payment_date && (
                            <p className="text-xs text-gray-500 leading-tight">Paid: {invoice.payment_date}</p>
                          )}
                          {invoice.payment_method && (
                            <p className="text-xs text-gray-500 leading-tight">{invoice.payment_method}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/invoices/${invoice.id}`)}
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
                            className="h-8 px-3 text-xs bg-transparent"
                          >
                            <Download className="h-3 w-3" />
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

            {filteredInvoices.length === 0 && (
              <div className="text-center py-12">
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
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
