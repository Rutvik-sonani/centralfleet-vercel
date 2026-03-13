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

  LayoutList,
  Grid,
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"
import { getOrders, getOrderSummary } from "@/lib/api/orders"
import { useAuth } from "@/contexts/auth-context"
import { Pagination, usePagination } from "@/components/ui/pagination"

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
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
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

// Helper function to get the correct vehicle for an order based on vehicleId
const getOrderVehicle = (order: Order) => {
  // If order has a direct vehicle property, use that
  if (order.vehicle) {
    return order.vehicle
  }
  
  // If order has a vehicleId/vehicle_id, find the matching vehicle in quote.vehicles
  const vehicleId = order.vehicleId || order.vehicle_id
  if (vehicleId && order.quote?.vehicles) {
    const matchingVehicle = order.quote.vehicles.find(vehicle => vehicle.id === vehicleId)
    if (matchingVehicle) {
      return matchingVehicle
    }
  }
  
  // Fallback to first vehicle if no match found (original behavior)
  return order.quote?.vehicles?.[0] || null
}

// Helper function to get the price per vehicle for an order
const getOrderPricePerVehicle = (order: Order): number => {
  // First check if the order has a direct pricePerVehicle
  if (order.revenue) {
    return order.revenue
  }
  
  // Check if quote has pricePerVehicle in pricing
  if (order.quote?.totalPrice && order.quote?.vehicles?.length) {
    // Calculate price per vehicle from total price
    return order.quote.totalPrice / order.quote.vehicles.length
  }
  
  // Fallback to total price if no per-vehicle calculation possible
  return order.quote?.totalPrice || 0
}

function OrdersContent() {
  const searchParams = useSearchParams()
  const statusParam = searchParams?.get("status")
  const quoteParam = searchParams?.get("quote")
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()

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
  const [totalOrders, setTotalOrders] = useState(0)
  const itemsPerPage = 10
  const pagination = usePagination(totalOrders, itemsPerPage)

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
          offset: (pagination.currentPage - 1) * itemsPerPage,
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
  }, [statusFilter, user, isAuthLoading, pagination.currentPage, searchTerm, quoteParam])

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
    
    // Clear quote parameter from URL if present
    if (quoteParam) {
      router.push('/orders')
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
        {/* Page Header - Responsive */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-left">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Transport Orders
              {quoteParam && (
                <span className="text-base sm:text-lg font-normal text-blue-600 ml-2">
                  - Quote {quoteParam}
                </span>
              )}
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">
              {quoteParam 
                ? `Showing orders for quote ${quoteParam}`
                : "Manage and track your vehicle shipments"
              }
            </p>
          </div>
          <Link
            href="/quote-request"
            className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 sm:py-2 rounded-md text-sm font-medium transition-colors duration-200 w-full sm:w-auto"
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
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Active Shipments</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">
                    {summary ? (summary.pending_orders + summary.in_transit_orders) : 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Active shipments
                  </p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Truck className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Delivered Today</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">
                    {summary?.delivered_orders || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Completed</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card sm:col-span-2 lg:col-span-1">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">On-Time Rate</p>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">98%</p>
                  <p className="text-xs text-gray-500 mt-1">Excellent</p>
                </div>
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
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
                    placeholder="Search by Order ID, VIN, vehicle, route..."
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

              {(searchTerm || statusFilter !== "all" || quoteParam) && (
                <Button variant="outline" onClick={clearSearch} className="flex items-center justify-center bg-transparent w-full sm:w-auto">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter Summary - Responsive */}
            {(searchTerm || statusFilter !== "all" || quoteParam) && (
              <div className="mt-3 text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                Showing {Math.min(itemsPerPage, totalOrders)} of {totalOrders} orders
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {quoteParam && ` for quote "${quoteParam}"`}
                {pagination.totalPages > 1 && ` (Page ${pagination.currentPage} of ${pagination.totalPages})`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Orders Table/Grid - Responsive */}
        <Card className="card">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="flex items-center justify-between">
              <span className="text-xl sm:text-2xl font-bold text-gray-900">Orders ({totalOrders})</span>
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
              ) : orders.length > 0 ? (
                viewMode === "table" ? (
                  // Mobile Table View
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                            Order ID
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
                        {orders.map((order: Order) => (
                          <tr key={order.id} className="hover:bg-gray-50">
                            <td className="py-3 px-3 w-40">
                              <Link
                                href={`/orders/${order.order_id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  <p className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer truncate">
                                    {order.order_id}
                                  </p>
                                  <div className="flex items-center text-xs text-gray-400">
                                    <Calendar className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span className="text-xs truncate">{formatDate(order.created_at)}</span>
                                  </div>
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-44">
                              <Link
                                href={`/orders/${order.order_id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  {(() => {
                                    const vehicle = getOrderVehicle(order)
                                    return vehicle ? (
                                      <>
                                        <p className="text-xs font-medium text-gray-900 truncate">
                                          {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                          VIN: {vehicle.vin || "N/A"}
                                        </p>
                                      </>
                                    ) : (
                                      <p className="text-xs text-gray-500">Vehicle info not available</p>
                                    )
                                  })()}
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-48">
                              <Link
                                href={`/orders/${order.order_id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center text-xs text-gray-600">
                                    <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span 
                                      className="truncate cursor-help" 
                                      title={`${order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                        `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                      ) : order.quote?.pickupCity || "N/A"} → ${
                                        order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                          `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                        ) : order.quote?.deliveryCity || "N/A"
                                      }`}
                                    >
                                      {order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                        `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                      ) : order.quote?.pickupCity || "N/A"} → {
                                        order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                          `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                        ) : order.quote?.deliveryCity || "N/A"
                                      }
                                    </span>
                                  </div>
                                  {order.estimated_pickup_date && (
                                    <p className="text-xs text-gray-400 truncate">
                                      Pickup: {formatDate(order.estimated_pickup_date)}
                                    </p>
                                  )}
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-20">
                              <Link
                                href={`/orders/${order.order_id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <Badge
                                  className={`${getStatusColor(order.status)} text-xs px-2 py-1 whitespace-nowrap`}
                                >
                                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                </Badge>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-24">
                              <Link
                                href={`/orders/${order.order_id}`}
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <div className="text-xs text-gray-900">
                                  <p className="text-xs font-medium text-gray-900 whitespace-nowrap">
                                    {formatCurrency(getOrderPricePerVehicle(order))}
                                  </p>
                                </div>
                              </Link>
                            </td>
                            <td className="py-3 px-3 w-16">
                              <Link
                                href={`/orders/${order.order_id}`}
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
                      {orders.map((order: Order) => (
                        <div key={order.id} className="border border-gray-300 rounded-lg p-4 space-y-3 bg-white">
                          {/* Order ID and Status */}
                          <div className="flex justify-between items-start">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="text-sm font-medium text-blue-600 hover:text-blue-800"
                            >
                              {order.order_id}
                            </Link>
                            <Badge
                              className={`${getStatusColor(order.status)} text-xs px-2 py-1`}
                            >
                              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                            </Badge>
                          </div>

                          {/* Vehicle Info */}
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Vehicle</p>
                            {(() => {
                              const vehicle = getOrderVehicle(order)
                              return vehicle ? (
                                <>
                                  <p className="text-sm font-medium text-gray-900">
                                    {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                  </p>
                                  <p className="text-xs text-gray-600">VIN: {vehicle.vin || "N/A"}</p>
                                </>
                              ) : (
                                <p className="text-sm text-gray-500">Vehicle info not available</p>
                              )
                            })()}
                          </div>

                          {/* Route Info */}
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Route</p>
                            <div className="flex items-center text-sm text-gray-900">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-gray-700 leading-tight">
                                  <div className="truncate">
                                    {order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                      `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                    ) : order.quote?.pickupCity || "N/A"}
                                  </div>
                                  <div className="flex items-center mt-1">
                                    <span className="text-gray-400 mr-1">→</span>
                                    <div className="truncate">
                                      {order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                        `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                      ) : order.quote?.deliveryCity || "N/A"}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {order.estimated_pickup_date && (
                              <p className="text-xs text-gray-600 mt-1">
                                Pickup: {formatDate(order.estimated_pickup_date)}
                              </p>
                            )}
                          </div>

                          {/* Amount */}
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-xs text-gray-500">Amount</p>
                              <p className="text-sm font-medium text-gray-900">
                                {formatCurrency(getOrderPricePerVehicle(order))}
                              </p>
                            </div>
                          </div>

                          {/* Date and Action */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                            <div className="flex items-center text-xs text-gray-500">
                              <Calendar className="h-3 w-3 mr-1" />
                              {formatDate(order.created_at)}
                            </div>
                            <Link
                              href={`/orders/${order.order_id}`}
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
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm || statusFilter !== "all" || quoteParam
                      ? "Try adjusting your search or filter criteria."
                      : "Get started by requesting your first quote."}
                  </p>
                  {searchTerm || statusFilter !== "all" || quoteParam ? (
                    <Button variant="outline" onClick={clearSearch}>
                      <X className="h-4 w-4 mr-2" />
                      Clear Filters
                    </Button>
                  ) : (
                    <Link
                      href="/quote-request"
                      className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Request New Quote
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
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Order Details
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vehicle
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Route
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Order Status
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="relative py-3 px-6">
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
                      orders.map((order: Order) => (
                        <tr
                          key={order.id}
                          className="hover:bg-gray-50 h-16"
                        >
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]">
                                  {order.order_id}
                                </p>
                                <div className="flex items-center text-xs text-gray-400 leading-tight">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  {formatDate(order.created_at)}
                                </div>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                {(() => {
                                  const vehicle = getOrderVehicle(order)
                                  return vehicle ? (
                                    <>
                                      <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[200px]">
                                        {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                      </p>
                                      <p className="text-xs text-gray-500 leading-tight truncate max-w-[200px]">
                                        VIN: {vehicle.vin || "N/A"}
                                      </p>
                                    </>
                                  ) : (
                                    <p className="text-sm text-gray-500">Vehicle info not available</p>
                                  )
                                })()}
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center text-sm text-gray-600 leading-tight">
                                  <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                  <span 
                                    className="truncate max-w-[180px] cursor-help" 
                                    title={`${order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                      `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                    ) : order.quote?.pickupCity || "N/A"} → ${
                                      order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                        `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                      ) : order.quote?.deliveryCity || "N/A"
                                    }`}
                                  >
                                    {order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                      `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                    ) : order.quote?.pickupCity || "N/A"} → {
                                      order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                        `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                      ) : order.quote?.deliveryCity || "N/A"
                                    }
                                  </span>
                                </div>
                                {order.estimated_pickup_date && (
                                  <p className="text-xs text-gray-400 leading-tight truncate max-w-[180px]">
                                    Pickup: {formatDate(order.estimated_pickup_date)}
                                  </p>
                                )}
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <Badge
                                className={`status-badge ${getStatusColor(order.status)} text-xs px-2 py-1 whitespace-nowrap`}
                              >
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </Badge>
                            </Link>
                          </td>
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="block"
                            >
                              <p className="text-sm font-medium text-gray-900 leading-tight">
                                {formatCurrency(getOrderPricePerVehicle(order))}
                              </p>
                            </Link>
                          </td>
                          <td className="py-3 px-6">
                            <Link
                              href={`/orders/${order.order_id}`}
                              className="inline-flex items-center h-8 px-3 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                              title="View Details"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Grid View */
              <div className="p-6">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {orders.map((order: Order) => (
                      <div
                        key={order.id}
                        className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200"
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
                          {(() => {
                            const vehicle = getOrderVehicle(order)
                            return vehicle ? (
                              <div className="flex items-start mb-2">
                                <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                                  <Package className="h-3 w-3 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-xs text-gray-700">
                                    {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                  </p>
                                  {vehicle.vin && (
                                    <p className="text-xs text-gray-500">VIN: {vehicle.vin.slice(-6)}</p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-start mb-2">
                                <div className="w-5 h-5 bg-gray-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                                  <Package className="h-3 w-3 text-gray-400" />
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500">No vehicle data</p>
                                </div>
                              </div>
                            )
                          })()}

                          {/* Route info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs text-gray-700 leading-tight">
                                <div className="truncate">
                                  {order.quote?.pickupAddress && order.quote?.pickupCity ? (
                                    `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`
                                  ) : order.quote?.pickupCity || "N/A"}
                                </div>
                                <div className="flex items-center mt-1">
                                  <span className="text-gray-400 mr-1">→</span>
                                  <div className="truncate">
                                    {order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                      `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`
                                    ) : order.quote?.deliveryCity || "N/A"}
                                  </div>
                                </div>
                              </div>
                              {order.estimated_pickup_date && (
                                <p className="text-xs text-gray-500 mt-1">Pickup: {formatDate(order.estimated_pickup_date) || "N/A"}</p>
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
                              <p className="text-xs text-gray-500">Amount: {formatCurrency(getOrderPricePerVehicle(order)) || "N/A"}</p>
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
            </div>
          </CardContent>
        </Card>

        {/* Pagination Controls */}
        <Pagination
          currentPage={pagination.currentPage}
          totalItems={totalOrders}
          itemsPerPage={itemsPerPage}
          onPageChange={pagination.handlePageChange}
          itemName="orders"
          loading={loading}
        />

        {/* Empty State */}
        {!loading && totalOrders === 0 && (
          <Card className="card">
            <CardContent className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-500 mb-6">
                {searchTerm || statusFilter !== "all" || quoteParam
                  ? "Try adjusting your search or filter criteria."
                  : "Get started by requesting your first quote."}
              </p>
              {searchTerm || statusFilter !== "all" || quoteParam ? (
                <Button variant="outline" onClick={clearSearch}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              ) : (
                <Link
                  href="/quote-request"
                  className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Request New Quote
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        {/* Order details modal - temporarily disabled */}
        {isOrderModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Order Details</h3>
              <p>Order details modal coming soon...</p>
              <button
                onClick={() => setIsOrderModalOpen(false)}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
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