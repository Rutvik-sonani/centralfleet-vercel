"use client"

import { useState, useEffect, useMemo, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { formatDate, formatCurrency } from "@/lib/utils/date-time"
import OrderCard from "@/components/ui/order-card"
import {
  Search,
  Filter,
  Plus,
  MapPin,
  Calendar,
  Eye,
  Package,
  X,
  Truck,
  CheckCircle,
  Shield,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LayoutList,
  Grid,
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"
import { getOrders, getOrderSummary } from "@/lib/api/orders"
import { useAuth } from "@/contexts/auth-context"
import { useMobileOptimizations } from "@/components/ui/mobile-optimizations"

// Updated Order interface
interface Order {
  id: number | string
  order_id: string
  orderId: string
  quote_id: number
  quoteId?: number
  user_id: number
  userId?: number
  vehicle_id?: number
  vehicleId?: number
  status: string
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  tracking_number?: string
  estimated_pickup_date?: string
  actual_pickup_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
  created_at: string
  updated_at: string
  createdAt?: string
  updatedAt?: string
  assigned_va?: string
  revenue?: number
  quote?: {
    id: number
    quoteId: string
    pickupAddress: string
    pickupCity: string
    pickupState: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    totalPrice?: number
    vehicles?: Array<{
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }>
  }
  vehicle?: {
    id: number
    year: number
    make: string
    model: string
    vin?: string
    condition: string
    transportType: string
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
}

interface OrderSummary {
  total_orders: number
  pending_orders: number
  in_transit_orders: number
  delivered_orders: number
  orders_this_month: number
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
      return "bg-blue-100 text-blue-800"
    case "pending":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}



const getPaymentStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "pending":
      return "bg-gray-100 text-gray-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

function OrdersContent() {
  const searchParams = useSearchParams()
  const statusParam = searchParams.get("status")
  const quoteParam = searchParams.get("quote")
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  const { isMobile } = useMobileOptimizations()

  const [orders, setOrders] = useState<Order[]>([])
  const [summary, setSummary] = useState<OrderSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState(statusParam || "all")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)
  const [viewMode, setViewMode] = useState<"table" | "grid">("table")
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalOrders, setTotalOrders] = useState(0)
  const itemsPerPage = 10

  // Load orders data
  const loadData = async () => {
    if (!user?.id) {
      setLoading(false)
      setOrders([])
      setSummary(null)
      setTotalOrders(0)
      return
    }
    setLoading(true)
    try {
      const userId = parseInt(user.id, 10)
      const [ordersResult, summaryData] = await Promise.all([
        getOrders(userId, statusFilter !== "all" ? statusFilter : undefined, {
          limit: itemsPerPage,
          offset: (currentPage - 1) * itemsPerPage,
          search: searchTerm,
          quote_id: quoteParam || undefined
        }),
        getOrderSummary(userId, {
          quote_id: quoteParam || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          search: searchTerm || undefined
        })
      ])
      
      setOrders(ordersResult.orders)
      setTotalOrders(ordersResult.total)
      setSummary(summaryData)
    } catch (error) {
      console.error("Error loading orders:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isAuthLoading) {
      loadData()
    }
  }, [statusFilter, user, isAuthLoading, currentPage, searchTerm, quoteParam])

  // Pagination calculations
  const totalPages = Math.ceil(totalOrders / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const displayedOrders = orders // API handles pagination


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
    
    // Clear quote parameter from URL if present
    if (quoteParam) {
      router.push('/orders')
    }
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

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(statusParam)
    }
  }, [statusParam])





  const handleViewInvoice = (order: Order) => {
    // Invoice functionality not yet implemented
    alert(`Invoice viewing for Order ${order.order_id} is not yet available.`)
  }

  const handleDownloadPDF = (order: Order) => {
    // Simulate PDF download
    if (order.status === "delivered") {
      alert(`📄 Delivery confirmation downloaded for Order ${order.order_id}`)
    } else {
      alert(`📄 Order document downloaded for Order ${order.order_id}`)
    }
  }

  // Function to enhance order data with sample values for demonstration
  const enhanceOrderData = (order: Order): Order => {
    // Add sample data for demonstration purposes
    const sampleData = {
      assigned_va: "Maria Rodriguez",
      revenue: order.quote?.totalPrice || 1950,
    }

    // Only add sample data if the fields don't exist
    return {
      ...order,
      assigned_va: order.assigned_va || sampleData.assigned_va,
      revenue: order.revenue || sampleData.revenue,
    }
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Page Header - Mobile Optimized */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-2xl font-bold text-gray-900 leading-tight">
              Transport Orders
              {quoteParam && (
                <span className="block sm:inline text-base sm:text-lg font-normal text-blue-600 sm:ml-2 mt-1 sm:mt-0">
                  - Quote {quoteParam}
                </span>
              )}
            </h1>
            <p className="text-gray-600 mt-1 text-sm sm:text-base leading-relaxed">
              {quoteParam 
                ? `Showing orders for quote ${quoteParam}`
                : "Manage and track your vehicle shipments"
              }
            </p>
          </div>
          <div className="flex-shrink-0">
            <Link
              href="/quote-request"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 w-full sm:w-auto shadow-sm hover:shadow-md"
            >
              <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">Request New Quote</span>
            </Link>
          </div>
        </div>

        {/* Summary Cards - Mobile Responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <Card className="card hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 leading-tight">Active Shipments</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 leading-tight">
                    {summary ? (summary.pending_orders + summary.in_transit_orders) : 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 leading-tight">Active shipments</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Truck className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 leading-tight">Delivered Today</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 leading-tight">
                    {summary?.delivered_orders || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 leading-tight">Completed</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card hover:shadow-md transition-shadow duration-200 sm:col-span-2 lg:col-span-1">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 leading-tight">On-Time Rate</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 leading-tight">98%</p>
                  <p className="text-xs text-gray-500 mt-1 leading-tight">Excellent</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-4 sm:p-6">
            {/* Status Tabs - Mobile Optimized with Horizontal Scroll */}
            <div className="mb-4">
              <div className="flex overflow-x-auto gap-2 pb-2 sm:pb-0 sm:flex-wrap scrollbar-hide">
                {[
                  { key: "all", label: "All", count: summary?.total_orders || 0, icon: Package },
                  {
                    key: "pending",
                    label: "Pending",
                    count: summary?.pending_orders || 0,
                    icon: Clock,
                  },
                  {
                    key: "in_transit",
                    label: "In Transit",
                    count: summary?.in_transit_orders || 0,
                    icon: Truck,
                  },
                  {
                    key: "delivered",
                    label: "Delivered",
                    count: summary?.delivered_orders || 0,
                    icon: CheckCircle,
                  },
                ].map((tab) => {
                  const Icon = tab.icon
                  return (
                    <Button
                      key={tab.key}
                      variant="outline"
                      size="sm"
                      onClick={() => handleStatusFilter(tab.key)}
                      className={`flex items-center space-x-1.5 whitespace-nowrap flex-shrink-0 px-3 py-2 text-xs sm:text-sm ${
                        statusFilter === tab.key
                          ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <Icon className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                      <span className="font-medium">{tab.label}</span>
                      <Badge variant="secondary" className="text-xs px-1.5 py-0.5 min-w-[20px] h-5 flex items-center justify-center">
                        {tab.count}
                      </Badge>
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Enhanced Search - Mobile Optimized */}
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 flex-shrink-0" />
                  <Input
                    placeholder="Search orders, VIN, vehicles..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10 text-sm sm:text-base h-10 sm:h-10"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {(searchTerm || statusFilter !== "all" || quoteParam) && (
                <Button 
                  variant="outline" 
                  onClick={clearSearch} 
                  className="flex items-center bg-transparent w-full sm:w-auto justify-center px-4 py-2 text-sm font-medium"
                >
                  <X className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span>Clear Filters</span>
                </Button>
              )}
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || quoteParam) && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {Math.min(itemsPerPage, totalOrders)} of {totalOrders} orders
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {quoteParam && ` for quote "${quoteParam}"`}
                {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Orders Table/Grid */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Orders ({totalOrders})</span>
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
            {viewMode === "table" ? (
              // Table View - Mobile Responsive with horizontal scroll
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-3 sm:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[140px]">
                        Order Details
                      </th>
                      <th className="text-left py-3 px-3 sm:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[140px]">
                        Vehicle
                      </th>
                      <th className="text-left py-3 px-3 sm:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[160px]">
                        Route
                      </th>
                      <th className="text-left py-3 px-3 sm:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                        Status
                      </th>
                      <th className="text-left py-3 px-3 sm:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[80px]">
                        Amount
                      </th>
                      <th className="relative py-3 px-3 sm:px-6 min-w-[70px]">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>

                  <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center">
                          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                        </td>
                      </tr>
                    ) : (
                      displayedOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="hover:bg-gray-50 h-14 sm:h-16 transition-colors"
                        >
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <p className="text-xs sm:text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight whitespace-nowrap">
                                  {order.order_id}
                                </p>
                                <div className="flex items-center text-xs text-gray-400 leading-tight">
                                  <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-1 flex-shrink-0" />
                                  <span className="text-xs">{formatDate(order.created_at)}</span>
                                </div>
                              </div>
                            </Link>
                          </td>
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                {(() => {
                                  const vehicle = order.vehicle || order.quote?.vehicles?.[0]
                                  return vehicle ? (
                                    <>
                                      <p className="text-xs sm:text-sm font-medium text-gray-900 leading-tight truncate max-w-[120px] sm:max-w-[200px]">
                                        {vehicle.year} {vehicle.make} {vehicle.model}
                                      </p>
                                      <p className="text-xs text-gray-500 leading-tight truncate max-w-[120px] sm:max-w-[200px]">
                                        VIN: {vehicle.vin ? vehicle.vin.slice(-6) : "N/A"}
                                      </p>
                                    </>
                                  ) : (
                                    <p className="text-xs sm:text-sm text-gray-500">Vehicle info not available</p>
                                  )
                                })()}
                              </div>
                            </Link>
                          </td>
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center text-xs sm:text-sm text-gray-600 leading-tight">
                                  <MapPin className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-1 flex-shrink-0" />
                                  <span className="truncate max-w-[140px] sm:max-w-[180px]">
                                    {order.quote?.pickupCity}, {order.quote?.pickupState} → {order.quote?.deliveryCity}, {order.quote?.deliveryState}
                                  </span>
                                </div>
                                {order.estimated_pickup_date && (
                                  <p className="text-xs text-gray-400 leading-tight truncate max-w-[140px] sm:max-w-[180px]">
                                    Pickup: {formatDate(order.estimated_pickup_date)}
                                  </p>
                                )}
                              </div>
                            </Link>
                          </td>
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <Badge
                                className={`status-badge ${getStatusColor(order.status)} text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 whitespace-nowrap`}
                              >
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </Badge>
                            </Link>
                          </td>
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <p className="text-xs sm:text-sm font-medium text-gray-900 leading-tight whitespace-nowrap">
                                {formatCurrency(order.quote?.totalPrice)}
                              </p>
                            </Link>
                          </td>
                          <td className="py-2 px-3 sm:py-3 sm:px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="inline-flex items-center h-6 sm:h-8 px-2 sm:px-3 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                              title="View Details"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              <span className="hidden sm:inline">View</span>
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Grid View - Mobile Responsive */
              <div className="p-4 sm:p-6">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {displayedOrders.map((order) => (
                      <div
                        key={order.id}
                        className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200 hover:shadow-md cursor-pointer"
                        onClick={() => router.push(`/orders/${order.order_id}`)}
                      >
                        <div className="p-4">
                          {/* Header with ID and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/orders/${order.order_id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                {order.order_id}
                              </Link>
                            </div>
                            <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColor(order.status)} text-xs px-2 py-1`}>
                              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                            </div>
                          </div>

                          {/* Customer info */}
                          <div className="mb-2">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {order.customer?.first_name} {order.customer?.last_name}
                            </p>
                            {order.customer?.company && (
                              <p className="text-xs text-gray-500 truncate">{order.customer.company}</p>
                            )}
                          </div>

                          {/* Vehicle info */}
                          {order.quote?.vehicles?.[0] && (
                            <div className="flex items-start mb-2">
                              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                                <Package className="h-3 w-3 text-blue-600" />
                              </div>
                              <div>
                                <p className="text-xs text-gray-700">
                                  {order.quote.vehicles[0].year} {order.quote.vehicles[0].make} {order.quote.vehicles[0].model}
                                </p>
                                {order.quote.vehicles[0].vin && (
                                  <p className="text-xs text-gray-500">VIN: {order.quote.vehicles[0].vin.slice(-6)}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Route info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700 truncate">
                                {order.quote?.pickupCity}, {order.quote?.pickupState} → {order.quote?.deliveryCity}, {order.quote?.deliveryState}
                              </p>
                              {order.estimated_pickup_date && (
                                <p className="text-xs text-gray-500">Pickup: {formatDate(order.estimated_pickup_date) || "N/A"}</p>
                              )}
                            </div>
                          </div>

                          {/* Carrier info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Truck className="h-3 w-3 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">
                                {order.carrier_name ? `Carrier: ${order.carrier_name}` : "No carrier assigned"}
                              </p>
                              <p className="text-xs text-gray-500">Amount: {formatCurrency(order.quote?.totalPrice) || "N/A"}</p>
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              {formatDate(order.created_at) || "N/A"}
                            </div>
                            <div className="flex space-x-1">
                              <Link
                                href={`/orders/${order.order_id}`}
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
          </CardContent>
        </Card>

        {/* Pagination Controls - Mobile Responsive */}
        {totalPages > 1 && (
          <Card className="card">
            <CardContent className="p-4">
              <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-gray-700 text-center sm:text-left">
                  Showing {startIndex + 1} to {Math.min(endIndex, totalOrders)} of {totalOrders} results
                </div>
                
                <div className="flex items-center justify-center space-x-1 sm:space-x-2">
                  {/* First Page - Hidden on mobile when not needed */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className={`p-2 ${currentPage <= 2 && totalPages <= 5 ? 'hidden sm:flex' : 'flex'}`}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  
                  {/* Previous Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className="p-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  {/* Page Numbers - Responsive */}
                  <div className="flex items-center space-x-1">
                    {isMobile ? (
                      // Mobile: Show only 3 page numbers
                      Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                        let pageNumber;
                        if (totalPages <= 3) {
                          pageNumber = i + 1;
                        } else if (currentPage === 1) {
                          pageNumber = i + 1;
                        } else if (currentPage === totalPages) {
                          pageNumber = totalPages - 2 + i;
                        } else {
                          pageNumber = currentPage - 1 + i;
                        }
                        
                        return (
                          <Button
                            key={pageNumber}
                            variant={currentPage === pageNumber ? "default" : "outline"}
                            size="sm"
                            onClick={() => handlePageChange(pageNumber)}
                            className="min-w-[36px] h-9 text-sm"
                          >
                            {pageNumber}
                          </Button>
                        );
                      })
                    ) : (
                      // Desktop: Show up to 5 page numbers
                      Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNumber;
                        if (totalPages <= 5) {
                          pageNumber = i + 1;
                        } else if (currentPage <= 3) {
                          pageNumber = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNumber = totalPages - 4 + i;
                        } else {
                          pageNumber = currentPage - 2 + i;
                        }
                        
                        return (
                          <Button
                            key={pageNumber}
                            variant={currentPage === pageNumber ? "default" : "outline"}
                            size="sm"
                            onClick={() => handlePageChange(pageNumber)}
                            className="min-w-[40px]"
                          >
                            {pageNumber}
                          </Button>
                        );
                      })
                    )}
                  </div>
                  
                  {/* Next Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  
                  {/* Last Page - Hidden on mobile when not needed */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`p-2 ${currentPage >= totalPages - 1 && totalPages <= 5 ? 'hidden sm:flex' : 'flex'}`}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State - Mobile Responsive */}
        {!loading && totalOrders === 0 && (
          <Card className="card">
            <CardContent className="text-center py-12 px-4">
              <Package className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-500 mb-6 text-sm sm:text-base leading-relaxed max-w-md mx-auto">
                {searchTerm || statusFilter !== "all" || quoteParam
                  ? "Try adjusting your search or filter criteria."
                  : "Get started by requesting your first quote."}
              </p>
              {searchTerm || statusFilter !== "all" || quoteParam ? (
                <Button variant="outline" onClick={clearSearch} className="w-full sm:w-auto">
                  <X className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span>Clear Filters</span>
                </Button>
              ) : (
                <Link
                  href="/quote-request"
                  className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 w-full sm:w-auto shadow-sm hover:shadow-md"
                >
                  <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span>Request New Quote</span>
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        {/* Order details modal - Mobile Responsive */}
        {isOrderModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white p-4 sm:p-6 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <h3 className="text-base sm:text-lg font-semibold mb-4">Order Details</h3>
              <p className="text-sm sm:text-base text-gray-600 mb-6">Order details modal coming soon...</p>
              <button
                onClick={() => setIsOrderModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        )}
        <InvoiceDetailsModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          invoiceId={selectedInvoiceId || ""}
        />
      </div>
    </DashboardLayout>
  )
}

function OrdersPageFallback() {
  return (
    <DashboardLayout currentPage="orders">
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    </DashboardLayout>
  )
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersPageFallback />}>
      <OrdersContent />
    </Suspense>
  )
}