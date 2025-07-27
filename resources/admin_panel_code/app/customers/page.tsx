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
  Eye,
  Building2,
  X,
  Phone,
  Mail,
  DollarSign,
  MoreHorizontal,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Grid3X3,
  List,
  Users,
  CreditCard,
  Calendar,
} from "lucide-react"
import { useRouter } from "next/navigation"

// Customer interface
interface Customer {
  id: string
  company_name: string
  contact_person: {
    name: string
    title: string
    email: string
    phone: string
  }
  address: {
    street: string
    city: string
    province: string
    postal_code: string
  }
  account_status: "active" | "inactive" | "suspended" | "pending"
  credit_limit: number
  payment_terms: string
  total_orders: number
  total_revenue: number
  avg_order_value: number
  last_order_date: string
  customer_since: string
  preferred_customer: boolean
  payment_status: "current" | "overdue" | "collections"
}

// Sample customers data
const customersData: Customer[] = [
  {
    id: "CUST-001",
    company_name: "Smith Auto Dealership",
    contact_person: {
      name: "John Smith",
      title: "General Manager",
      email: "john@smithauto.com",
      phone: "(416) 555-0123",
    },
    address: {
      street: "123 Main Street",
      city: "Toronto",
      province: "ON",
      postal_code: "M5V 3A8",
    },
    account_status: "active",
    credit_limit: 50000,
    payment_terms: "Net 30",
    total_orders: 156,
    total_revenue: 287500,
    avg_order_value: 1843,
    last_order_date: "2025-01-10",
    customer_since: "2022-03-15",
    preferred_customer: true,
    payment_status: "current",
  },
  {
    id: "CUST-002",
    company_name: "Metro Motors",
    contact_person: {
      name: "Sarah Wilson",
      title: "Operations Manager",
      email: "sarah@metromotors.com",
      phone: "(514) 555-0789",
    },
    address: {
      street: "456 Boulevard Saint-Laurent",
      city: "Montreal",
      province: "QC",
      postal_code: "H2X 2T1",
    },
    account_status: "active",
    credit_limit: 75000,
    payment_terms: "Net 15",
    total_orders: 89,
    total_revenue: 198750,
    avg_order_value: 2233,
    last_order_date: "2025-01-08",
    customer_since: "2021-11-22",
    preferred_customer: false,
    payment_status: "current",
  },
  {
    id: "CUST-003",
    company_name: "Atlantic Auto Group",
    contact_person: {
      name: "Michael Chen",
      title: "Fleet Manager",
      email: "michael@atlanticauto.com",
      phone: "(902) 555-0456",
    },
    address: {
      street: "789 Harbour Drive",
      city: "Halifax",
      province: "NS",
      postal_code: "B3H 4R2",
    },
    account_status: "active",
    credit_limit: 100000,
    payment_terms: "Net 30",
    total_orders: 234,
    total_revenue: 456780,
    avg_order_value: 1951,
    last_order_date: "2025-01-12",
    customer_since: "2020-08-10",
    preferred_customer: true,
    payment_status: "current",
  },
  {
    id: "CUST-004",
    company_name: "Prairie Vehicle Solutions",
    contact_person: {
      name: "Lisa Thompson",
      title: "Procurement Manager",
      email: "lisa@prairievehicles.com",
      phone: "(306) 555-0321",
    },
    address: {
      street: "321 Prairie Road",
      city: "Saskatoon",
      province: "SK",
      postal_code: "S7K 3J5",
    },
    account_status: "pending",
    credit_limit: 25000,
    payment_terms: "Net 30",
    total_orders: 23,
    total_revenue: 45600,
    avg_order_value: 1983,
    last_order_date: "2025-01-05",
    customer_since: "2024-09-15",
    preferred_customer: false,
    payment_status: "current",
  },
]

export default function CustomersPage() {
  const [customers] = useState<Customer[]>(customersData)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [paymentFilter, setPaymentFilter] = useState("all")
  const [provinceFilter, setProvinceFilter] = useState("all")
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "cards">("table")
  const router = useRouter()

  const filteredCustomers = useMemo(() => {
    let filtered = customers

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((customer) => {
        const searchableText = [
          customer.company_name,
          customer.contact_person.name,
          customer.contact_person.email,
          customer.contact_person.phone,
          customer.address.city,
          customer.address.province,
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((customer) => customer.account_status === statusFilter)
    }

    // Apply payment filter
    if (paymentFilter !== "all") {
      filtered = filtered.filter((customer) => customer.payment_status === paymentFilter)
    }

    // Apply province filter
    if (provinceFilter !== "all") {
      filtered = filtered.filter((customer) => customer.address.province === provinceFilter)
    }

    return filtered
  }, [searchTerm, statusFilter, paymentFilter, provinceFilter, customers])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setPaymentFilter("all")
    setProvinceFilter("all")
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "pending":
        return "bg-orange-100 text-orange-800"
      case "suspended":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "current":
        return "bg-green-100 text-green-800"
      case "overdue":
        return "bg-orange-100 text-orange-800"
      case "collections":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const toggleCustomerSelection = (customerId: string) => {
    setSelectedCustomers((prev) =>
      prev.includes(customerId) ? prev.filter((id) => id !== customerId) : [...prev, customerId],
    )
  }

  const toggleAllCustomers = () => {
    setSelectedCustomers(
      selectedCustomers.length === filteredCustomers.length ? [] : filteredCustomers.map((c) => c.id),
    )
  }

  const handleBulkAction = (action: string) => {
    if (selectedCustomers.length === 0) {
      alert("Please select customers first")
      return
    }
    alert(`Bulk action: ${action} for ${selectedCustomers.length} customers`)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(amount)
  }

  const handleAddCustomer = () => {
    router.push("/customers/new")
  }

  // Auto-switch to cards on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode("cards")
      }
    }

    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return (
    <DashboardLayout currentPage="customers">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Customer Directory</h1>
            <p className="text-gray-600 mt-1">Manage your customer relationships and accounts</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddCustomer}>
            <Plus className="h-4 w-4 mr-2" />
            Add Customer
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Customers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customers.filter((c) => c.account_status === "active").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Current accounts</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(customers.reduce((sum, c) => sum + c.total_revenue, 0))}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">All time</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(customers.reduce((sum, c) => sum + c.avg_order_value, 0) / customers.length)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Per order</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {customers.reduce((sum, c) => sum + c.total_orders, 0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Completed</p>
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
                { key: "all", label: "All", count: customers.length, icon: Building2 },
                {
                  key: "active",
                  label: "Active",
                  count: customers.filter((c) => c.account_status === "active").length,
                  icon: CheckCircle,
                },
                {
                  key: "inactive",
                  label: "Inactive",
                  count: customers.filter((c) => c.account_status === "inactive").length,
                  icon: Clock,
                },
                {
                  key: "pending",
                  label: "Pending",
                  count: customers.filter((c) => c.account_status === "pending").length,
                  icon: AlertTriangle,
                },
                {
                  key: "suspended",
                  label: "Suspended",
                  count: customers.filter((c) => c.account_status === "suspended").length,
                  icon: X,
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
                    placeholder="Search by company name, contact, email, phone, or location..."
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
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Payment Status</option>
                  <option value="current">Current</option>
                  <option value="overdue">Overdue</option>
                  <option value="collections">Collections</option>
                </select>

                <select
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Provinces</option>
                  <option value="ON">Ontario</option>
                  <option value="QC">Quebec</option>
                  <option value="BC">British Columbia</option>
                  <option value="AB">Alberta</option>
                  <option value="SK">Saskatchewan</option>
                  <option value="MB">Manitoba</option>
                  <option value="NS">Nova Scotia</option>
                  <option value="NB">New Brunswick</option>
                </select>

                {(searchTerm || statusFilter !== "all" || paymentFilter !== "all" || provinceFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || paymentFilter !== "all" || provinceFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredCustomers.length} of {customers.length} customers
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {paymentFilter !== "all" && ` with payment status "${paymentFilter}"`}
                {provinceFilter !== "all" && ` in "${provinceFilter}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedCustomers.length > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedCustomers.length} customer{selectedCustomers.length !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("send_statement")}>
                    Send Statement
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("update_status")}>
                    Update Status
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    Export Selected
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedCustomers([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Customers Table/Cards */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Customers ({filteredCustomers.length})</span>
              <div className="flex items-center gap-2">
                {/* View Toggle */}
                <div className="flex items-center border border-gray-300 rounded-md">
                  <Button
                    variant={viewMode === "table" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className={`rounded-r-none ${viewMode === "table" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "cards" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("cards")}
                    className={`rounded-l-none ${viewMode === "cards" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid3X3 className="h-4 w-4" />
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
                          checked={
                            selectedCustomers.length === filteredCustomers.length && filteredCustomers.length > 0
                          }
                          onChange={toggleAllCustomers}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Company Details
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Orders
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Payment Status
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Account Status
                      </th>
                      <th className="relative py-3 px-6">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className={`hover:bg-gray-50 h-16 ${selectedCustomers.includes(customer.id) ? "bg-blue-50" : ""}`}
                      >
                        <td className="py-3 px-6">
                          <input
                            type="checkbox"
                            checked={selectedCustomers.includes(customer.id)}
                            onChange={() => toggleCustomerSelection(customer.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <p
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[160px]"
                                onClick={() => router.push(`/customers/${customer.id}`)}
                              >
                                {customer.company_name}
                              </p>
                              {customer.preferred_customer && <CreditCard className="h-4 w-4 text-yellow-500" />}
                            </div>
                            <p className="text-xs text-gray-500 leading-tight">{customer.id}</p>
                            <p className="text-xs text-gray-500 leading-tight">
                              Customer since: {new Date(customer.customer_since).toLocaleDateString()}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[120px]">
                              {customer.contact_person.name}
                            </p>
                            <p className="text-xs text-gray-500 leading-tight">{customer.contact_person.title}</p>
                            <div className="flex items-center space-x-1 text-xs text-gray-500">
                              <Phone className="h-3 w-3" />
                              <span className="truncate max-w-[100px]">{customer.contact_person.phone}</span>
                            </div>
                            <div className="flex items-center space-x-1 text-xs text-gray-500">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[100px]">{customer.contact_person.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center text-sm text-gray-600 leading-tight">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate max-w-[120px]">
                                {customer.address.city}, {customer.address.province}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500">{customer.address.postal_code}</p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900">
                              {formatCurrency(customer.total_revenue)}
                            </p>
                            <p className="text-xs text-gray-500">Avg: {formatCurrency(customer.avg_order_value)}</p>
                            <p className="text-xs text-gray-500">Credit: {formatCurrency(customer.credit_limit)}</p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="text-center">
                            <p className="text-sm font-medium text-gray-900">{customer.total_orders}</p>
                            <p className="text-xs text-gray-500">total</p>
                            <p className="text-xs text-gray-500">Last: {customer.last_order_date}</p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <Badge
                            className={`status-badge ${getPaymentStatusColor(customer.payment_status)} text-xs px-2 py-1 whitespace-nowrap`}
                          >
                            {customer.payment_status.charAt(0).toUpperCase() + customer.payment_status.slice(1)}
                          </Badge>
                        </td>
                        <td className="py-3 px-6">
                          <Badge
                            className={`status-badge ${getStatusColor(customer.account_status)} text-xs px-2 py-1 whitespace-nowrap`}
                          >
                            {customer.account_status.charAt(0).toUpperCase() + customer.account_status.slice(1)}
                          </Badge>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/customers/${customer.id}`)}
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
                  {filteredCustomers.map((customer) => {
                    const isSelected = selectedCustomers.includes(customer.id)
                    return (
                      <div
                        key={customer.id}
                        className={`border rounded-lg overflow-hidden transition-all duration-200 ${
                          isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header with company name and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleCustomerSelection(customer.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                              />
                              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                                <Building2 className="h-3 w-3 text-blue-600" />
                              </div>
                              <h3
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                onClick={() => router.push(`/customers/${customer.id}`)}
                              >
                                {customer.company_name}
                              </h3>
                            </div>
                            <Badge className={`${getStatusColor(customer.account_status)} text-xs px-2 py-1`}>
                              {customer.account_status.charAt(0).toUpperCase() + customer.account_status.slice(1)}
                            </Badge>
                          </div>

                          {/* Customer ID */}
                          <div className="mb-2">
                            <p className="text-sm text-gray-500">{customer.id}</p>
                          </div>

                          {/* Empty spacer line */}
                          <div className="mb-2"></div>

                          {/* Location info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">
                                {customer.address.city}, {customer.address.province}
                              </p>
                            </div>
                          </div>

                          {/* Contact info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Phone className="h-3 w-3 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">{customer.contact_person.phone}</p>
                            </div>
                          </div>

                          {/* Revenue info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-orange-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <DollarSign className="h-3 w-3 text-orange-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">Revenue: {formatCurrency(customer.total_revenue)}</p>
                            </div>
                          </div>

                          {/* Orders info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <TrendingUp className="h-3 w-3 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">
                                {customer.total_orders} orders • Avg: {formatCurrency(customer.avg_order_value)}
                              </p>
                            </div>
                          </div>

                          {/* Empty spacer line */}
                          <div className="mb-2"></div>

                          {/* Customer since */}
                          <div className="mb-2">
                            <p className="text-xs text-gray-500">
                              Customer since: {new Date(customer.customer_since).toLocaleDateString()}
                            </p>
                          </div>

                          {/* Last activity */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                            <div className="text-xs text-gray-500">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              Last order: {customer.last_order_date}
                            </div>
                            <div className="flex space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/customers/${customer.id}`)}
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

            {filteredCustomers.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Building2 className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No customers found</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || paymentFilter !== "all" || provinceFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Customers will appear here as they are added to your directory."}
                </p>
                {searchTerm || statusFilter !== "all" || paymentFilter !== "all" || provinceFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddCustomer}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Customer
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
