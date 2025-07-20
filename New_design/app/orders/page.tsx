"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import DashboardLayout from "@/components/layout/dashboard-layout"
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
} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import { useSearchParams, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import InvoiceDetailsModal from "@/components/modals/invoice-details-modal"

// Updated Order interface
interface Order {
  id: string
  vehicle: {
    year: string
    make: string
    model: string
    vin: string
    condition?: string
    transportType?: string
  }
  route: {
    from: string
    to: string
    pickup?: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery?: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  status: "awaiting_pickup" | "in_transit" | "delivered" | "cancelled"
  statusLabel: string
  amount: string
  requestDate: string
  pickupDate: string | null
  deliveryDate: string | null
  paymentStatus: string
  invoice?: {
    id: string
    number: string
    paymentStatus: string
  }
}

// Sample orders with diverse statuses for testing
const orders: Order[] = [
  {
    id: "CF-2025-001236",
    vehicle: {
      year: "2023",
      make: "Ford",
      model: "F-150",
      vin: "3HGCV1F36PA123458",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Halifax, NS",
      to: "Toronto, ON",
      pickup: {
        address: "1234 Spring Garden Road, Halifax, NS B3J 1A6",
        date: "March 24, 2025",
        contact: "Mike Atlantic",
        phone: "(902) 555-1234",
      },
      delivery: {
        address: "567 Bay Street, Toronto, ON M5G 2C2",
        date: "March 28, 2025",
        contact: "Lisa Central",
        phone: "(416) 555-0567",
      },
    },
    status: "awaiting_pickup",
    statusLabel: "Awaiting Pickup",
    amount: "$1,850.00",
    requestDate: "2025-03-16",
    pickupDate: "2025-03-24",
    deliveryDate: "2025-03-28",
    paymentStatus: "pending",
    invoice: {
      id: "INV-2025-001236",
      number: "INV-2025-001236",
      paymentStatus: "unpaid",
    },
  },
  {
    id: "CF-2025-001238",
    vehicle: {
      year: "2024",
      make: "Tesla",
      model: "Model 3",
      vin: "5HGCV1F36PA123460",
      condition: "Running",
      transportType: "Enclosed Transport",
    },
    route: {
      from: "Ottawa, ON",
      to: "Saskatoon, SK",
      pickup: {
        address: "100 Wellington Street, Ottawa, ON K1A 0A6",
        date: "March 22, 2025",
        contact: "Alex Capital",
        phone: "(613) 555-0100",
      },
      delivery: {
        address: "654 Broadway Avenue, Saskatoon, SK S7N 1B1",
        date: "March 26, 2025",
        contact: "Jordan Prairie",
        phone: "(306) 555-0654",
      },
    },
    status: "in_transit",
    statusLabel: "In Transit",
    amount: "$1,650.00",
    requestDate: "2025-03-12",
    pickupDate: "2025-03-22",
    deliveryDate: null,
    paymentStatus: "pending",
    invoice: {
      id: "INV-2025-001238",
      number: "INV-2025-001238",
      paymentStatus: "paid",
    },
  },
  {
    id: "CF-2025-001239",
    vehicle: {
      year: "2023",
      make: "Mercedes",
      model: "C-Class",
      vin: "6HGCV1F36PA123461",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Victoria, BC",
      to: "Montreal, QC",
      pickup: {
        address: "777 Government Street, Victoria, BC V8W 1W5",
        date: "March 20, 2025",
        contact: "Rachel Pacific",
        phone: "(250) 555-0777",
      },
      delivery: {
        address: "888 Sherbrooke Street, Montreal, QC H3A 0G1",
        date: "March 24, 2025",
        contact: "Marc Quebec",
        phone: "(514) 555-0888",
      },
    },
    status: "delivered",
    statusLabel: "Delivered",
    amount: "$2,100.00",
    requestDate: "2025-03-10",
    pickupDate: "2025-03-20",
    deliveryDate: "2025-03-24",
    paymentStatus: "unpaid",
    invoice: {
      id: "INV-2025-001239",
      number: "INV-2025-001239",
      paymentStatus: "unpaid",
    },
  },
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "awaiting_pickup":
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

export default function OrdersPage() {
  const searchParams = useSearchParams()
  const statusParam = searchParams.get("status")
  const router = useRouter()

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState(statusParam || "all")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)

  // Enhanced search and filtering with useMemo for performance
  const filteredOrders = useMemo(() => {
    let filtered = orders

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((order) => {
        const searchableText = [
          order.id,
          order.vehicle.vin,
          order.vehicle.year,
          order.vehicle.make,
          order.vehicle.model,
          `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}`,
          order.route.from,
          order.route.to,
          order.statusLabel,
          order.amount,
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((order) => order.status === statusFilter)
    }

    return filtered
  }, [searchTerm, statusFilter])

  const setLoading = (orderId: string, isLoading: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [orderId]: isLoading }))
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
  }

  const clearSearch = () => {
    setSearchTerm("")
    setStatusFilter("all")
  }

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(statusParam)
    }
  }, [statusParam])

  const handleOrderClick = (order: Order) => {
    router.push(`/orders/${order.id}`)
  }

  const handleViewDetails = (order: Order) => {
    setLoading(order.id, true)
    // Simulate loading
    setTimeout(() => {
      setLoading(order.id, false)
      router.push(`/orders/${order.id}`)
    }, 500)
  }

  const handleTrackShipment = (order: Order) => {
    if (order.status === "in_transit") {
      alert(
        `🚛 Tracking Order ${order.id}\n\nCurrent Status: In Transit\nLast Update: Vehicle picked up from ${order.route.from}\nNext Update: Estimated arrival in ${order.route.to}`,
      )
    } else {
      alert(
        `📋 Order Status: ${order.statusLabel}\n\nReal-time GPS tracking will be available when shipment is in transit.`,
      )
    }
  }

  const handleViewInvoice = (order: Order) => {
    if (order.invoice) {
      setSelectedInvoiceId(order.invoice.id)
      setIsInvoiceModalOpen(true)
    }
  }

  const handleDownloadPDF = (order: Order) => {
    setLoading(order.id, true)

    // Simulate PDF download
    setTimeout(() => {
      setLoading(order.id, false)
      if (order.status === "delivered" && order.invoice) {
        alert(`📄 Invoice PDF downloaded for Order ${order.id}`)
      } else if (order.status === "quote_accepted" || order.status === "quote_sent") {
        alert(`📄 Quote PDF downloaded for Order ${order.id}`)
      } else {
        alert(`📄 Document download for Order ${order.id}`)
      }
    }, 1000)
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Transport Orders</h1>
            <p className="text-gray-600 mt-1">Manage and track your vehicle shipments</p>
          </div>
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white mt-4 sm:mt-0"
            onClick={() => (window.location.href = "/quote-request")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Request New Quote
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Shipments</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {orders.filter((o) => o.status === "awaiting_pickup" || o.status === "in_transit").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    $
                    {orders
                      .filter((o) => o.status === "awaiting_pickup" || o.status === "in_transit")
                      .reduce((sum, o) => sum + Number.parseFloat(o.amount.replace(/[$,]/g, "")), 0)
                      .toLocaleString()}{" "}
                    in transit
                  </p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Delivered Today</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {orders.filter((o) => o.status === "delivered").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Completed</p>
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
                  <p className="text-sm font-medium text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-gray-900">98%</p>
                  <p className="text-xs text-gray-500 mt-1">Excellent</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Shield className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-6">
            {/* Status Tabs - Updated to match Invoices styling */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: orders.length, icon: Package },
                {
                  key: "awaiting_pickup",
                  label: "Awaiting Pickup",
                  count: orders.filter((o) => o.status === "awaiting_pickup").length,
                  icon: Clock,
                },
                {
                  key: "in_transit",
                  label: "In Transit",
                  count: orders.filter((o) => o.status === "in_transit").length,
                  icon: Truck,
                },
                {
                  key: "delivered",
                  label: "Delivered",
                  count: orders.filter((o) => o.status === "delivered").length,
                  icon: CheckCircle,
                },
                {
                  key: "cancelled",
                  label: "Cancelled",
                  count: orders.filter((o) => o.status === "cancelled").length,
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

            {/* Enhanced Search - Updated to match Invoices styling */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by Order ID, VIN, vehicle, route, or status..."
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

              {(searchTerm || statusFilter !== "all") && (
                <Button variant="outline" onClick={clearSearch} className="flex items-center bg-transparent">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredOrders.length} of {orders.length} orders
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Orders ({filteredOrders.length})</span>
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
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50 cursor-pointer h-16"
                      onClick={() => handleViewDetails(order)}
                    >
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleViewDetails(order)
                            }}
                          >
                            {order.id}
                          </p>
                          <div className="flex items-center text-xs text-gray-400 leading-tight">
                            <Calendar className="h-3 w-3 mr-1" />
                            {order.requestDate}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[200px]">
                            {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
                          </p>
                          <p className="text-xs text-gray-500 leading-tight truncate max-w-[200px]">
                            VIN: {order.vehicle.vin}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-0.5">
                          <div className="flex items-center text-sm text-gray-600 leading-tight">
                            <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                            <span className="truncate max-w-[180px]">
                              {order.route.from} → {order.route.to}
                            </span>
                          </div>
                          {order.pickupDate && (
                            <p className="text-xs text-gray-400 leading-tight truncate max-w-[180px]">
                              Pickup: {order.pickupDate}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <Badge
                          className={`status-badge ${getStatusColor(order.status)} text-xs px-2 py-1 whitespace-nowrap`}
                        >
                          {order.statusLabel}
                        </Badge>
                      </td>
                      <td className="py-3 px-6">
                        <p className="text-sm font-medium text-gray-900 leading-tight">{order.amount}</p>
                      </td>
                      <td className="py-3 px-6">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/orders/${order.id}`)
                          }}
                          title="View Details"
                          disabled={loadingStates[order.id]}
                          className="h-8 px-3 text-xs"
                        >
                          {loadingStates[order.id] ? (
                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <Eye className="h-3 w-3 mr-1" />
                          )}
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Empty State */}
        {filteredOrders.length === 0 && (
          <Card className="card">
            <CardContent className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-500 mb-6">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "Get started by requesting your first quote."}
              </p>
              {searchTerm || statusFilter !== "all" ? (
                <Button variant="outline" onClick={clearSearch}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              ) : (
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => (window.location.href = "/quote-request")}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Request New Quote
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <EnhancedOrderDetailsModal
          isOpen={isOrderModalOpen}
          onClose={() => setIsOrderModalOpen(false)}
          selectedOrder={selectedOrder}
        />
        <InvoiceDetailsModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          invoiceId={selectedInvoiceId || ""}
        />
      </div>
    </DashboardLayout>
  )
}
