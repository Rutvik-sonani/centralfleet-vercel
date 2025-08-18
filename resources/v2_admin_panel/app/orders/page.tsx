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
  User,
  DollarSign,
  MoreHorizontal,
  Download,
  Grid,
  LayoutList,
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useIsMobile } from "@/components/ui/mobile-optimizations"

// Enhanced Order interface with admin fields
interface AdminOrder {
  id: string
  customer_name: string
  assigned_va: string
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
  status: "order_received" | "awaiting_pickup" | "in_transit" | "delivered" | "cancelled"
  statusLabel: string
  carrier_name?: string
  revenue: number
  margin_percentage: number
  pickup_date: string | null
  delivery_date: string | null
  requestDate: string
}

// Sample orders with all statuses including "Order Received"
const adminOrders: AdminOrder[] = [
  {
    id: "CF-2025-001235",
    customer_name: "Downtown Auto Sales",
    assigned_va: "Maria Rodriguez",
    vehicle: {
      year: "2024",
      make: "Honda",
      model: "Civic",
      vin: "2HGCV1F36PA123457",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Montreal, QC",
      to: "Calgary, AB",
      pickup: {
        address: "1500 Rue Saint-Catherine, Montreal, QC H3G 1M8",
        date: "March 26, 2025",
        contact: "Pierre Dubois",
        phone: "(514) 555-1500",
      },
      delivery: {
        address: "789 17th Avenue SW, Calgary, AB T2S 0B5",
        date: "March 30, 2025",
        contact: "Sarah Calgary",
        phone: "(403) 555-0789",
      },
    },
    status: "order_received",
    statusLabel: "Order Received",
    carrier_name: undefined, // Not yet assigned
    revenue: 1950.0,
    margin_percentage: 28,
    requestDate: "2025-03-15",
    pickup_date: "2025-03-26",
    delivery_date: "2025-03-30",
  },
  {
    id: "CF-2025-001236",
    customer_name: "Smith Auto Dealership",
    assigned_va: "Maria Rodriguez",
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
    carrier_name: "Reliable Transport Co.",
    revenue: 1850.0,
    margin_percentage: 22,
    requestDate: "2025-03-16",
    pickup_date: "2025-03-24",
    delivery_date: "2025-03-28",
  },
  {
    id: "CF-2025-001238",
    customer_name: "Metro Motors",
    assigned_va: "David Kim",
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
    carrier_name: "Express Logistics",
    revenue: 1650.0,
    margin_percentage: 18,
    requestDate: "2025-03-12",
    pickup_date: "2025-03-22",
    delivery_date: null,
  },
  {
    id: "CF-2025-001239",
    customer_name: "Premium Auto Group",
    assigned_va: "Sarah Johnson",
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
    carrier_name: "Coast to Coast Transport",
    revenue: 2100.0,
    margin_percentage: 25,
    requestDate: "2025-03-10",
    pickup_date: "2025-03-20",
    delivery_date: "2025-03-24",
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
    case "order_received":
      return "bg-blue-100 text-blue-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getMarginColor = (margin: number) => {
  if (margin >= 25) return "text-green-600"
  if (margin >= 20) return "text-blue-600"
  if (margin >= 15) return "text-orange-600"
  return "text-red-600"
}

export default function AdminOrdersPage() {
  const searchParams = useSearchParams()
  const statusParam = searchParams.get("status")
  const router = useRouter()
  const isMobile = useIsMobile()

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState(statusParam || "all")
  const [vaFilter, setVaFilter] = useState("all")
  const [carrierFilter, setCarrierFilter] = useState("all")
  const [selectedOrders, setSelectedOrders] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")

  // Enhanced search and filtering
  const filteredOrders = useMemo(() => {
    let filtered = adminOrders

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((order) => {
        const searchableText = [
          order.id,
          order.customer_name,
          order.assigned_va,
          order.carrier_name || "",
          order.vehicle.vin,
          order.vehicle.year,
          order.vehicle.make,
          order.vehicle.model,
          `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}`,
          order.route.from,
          order.route.to,
          order.statusLabel,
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

    // Apply VA filter
    if (vaFilter !== "all") {
      filtered = filtered.filter((order) => order.assigned_va === vaFilter)
    }

    // Apply carrier filter
    if (carrierFilter !== "all") {
      filtered = filtered.filter((order) => order.carrier_name === carrierFilter)
    }

    return filtered
  }, [searchTerm, statusFilter, vaFilter, carrierFilter])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setVaFilter("all")
    setCarrierFilter("all")
  }

  const handleBulkAction = (action: string) => {
    if (selectedOrders.length === 0) {
      alert("Please select orders first")
      return
    }
    alert(`Bulk action: ${action} for ${selectedOrders.length} orders`)
  }

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrders((prev) => (prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]))
  }

  const toggleAllOrders = () => {
    setSelectedOrders(selectedOrders.length === filteredOrders.length ? [] : filteredOrders.map((o) => o.id))
  }

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(statusParam)
    }
  }, [statusParam])

  // Auto-switch to tiles on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode("tiles")
    } else {
      setViewMode("table")
    }
  }, [isMobile])

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
            <p className="text-gray-600 mt-1">Monitor and manage all transport orders</p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Button variant="outline" className="bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => router.push("/quotes")}>
              <Plus className="h-4 w-4 mr-2" />
              New Quote
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Orders</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {
                      adminOrders.filter(
                        (o) =>
                          o.status === "order_received" || o.status === "awaiting_pickup" || o.status === "in_transit",
                      ).length
                    }
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    $
                    {adminOrders
                      .filter(
                        (o) =>
                          o.status === "order_received" || o.status === "awaiting_pickup" || o.status === "in_transit",
                      )
                      .reduce((sum, o) => sum + o.revenue, 0)
                      .toLocaleString()}{" "}
                    revenue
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
                    {adminOrders.filter((o) => o.status === "delivered").length}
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
                  <p className="text-sm font-medium text-gray-600">Avg Margin</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round(adminOrders.reduce((sum, o) => sum + o.margin_percentage, 0) / adminOrders.length)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-blue-600" />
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
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: adminOrders.length, icon: Package },
                {
                  key: "order_received",
                  label: "Order Received",
                  count: adminOrders.filter((o) => o.status === "order_received").length,
                  icon: Clock,
                },
                {
                  key: "awaiting_pickup",
                  label: "Awaiting Pickup",
                  count: adminOrders.filter((o) => o.status === "awaiting_pickup").length,
                  icon: Clock,
                },
                {
                  key: "in_transit",
                  label: "In Transit",
                  count: adminOrders.filter((o) => o.status === "in_transit").length,
                  icon: Truck,
                },
                {
                  key: "delivered",
                  label: "Delivered",
                  count: adminOrders.filter((o) => o.status === "delivered").length,
                  icon: CheckCircle,
                },
                {
                  key: "cancelled",
                  label: "Cancelled",
                  count: adminOrders.filter((o) => o.status === "cancelled").length,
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

            {/* Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by Order ID, Customer, VA, Carrier, VIN, or vehicle..."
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
                  value={vaFilter}
                  onChange={(e) => setVaFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All VAs</option>
                  <option value="Maria Rodriguez">Maria Rodriguez</option>
                  <option value="David Kim">David Kim</option>
                  <option value="Sarah Johnson">Sarah Johnson</option>
                </select>

                <select
                  value={carrierFilter}
                  onChange={(e) => setCarrierFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Carriers</option>
                  <option value="Reliable Transport Co.">Reliable Transport Co.</option>
                  <option value="Express Logistics">Express Logistics</option>
                  <option value="Coast to Coast Transport">Coast to Coast Transport</option>
                </select>

                {(searchTerm || statusFilter !== "all" || vaFilter !== "all" || carrierFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || vaFilter !== "all" || carrierFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredOrders.length} of {adminOrders.length} orders
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {vaFilter !== "all" && ` assigned to "${vaFilter}"`}
                {carrierFilter !== "all" && ` with carrier "${carrierFilter}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedOrders.length > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedOrders.length} order{selectedOrders.length !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("assign_carrier")}>
                    Assign Carrier
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("update_status")}>
                    Update Status
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    Export Selected
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedOrders([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Orders Table/Tiles */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Orders ({filteredOrders.length})</span>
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
                    variant={viewMode === "tiles" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("tiles")}
                    className={`rounded-l-none ${viewMode === "tiles" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid className="h-4 w-4" />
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
                          checked={selectedOrders.length === filteredOrders.length && filteredOrders.length > 0}
                          onChange={toggleAllOrders}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Order Details
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vehicle
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Route
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Assigned VA
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Carrier
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Margin
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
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
                        className={`hover:bg-gray-50 h-16 ${selectedOrders.includes(order.id) ? "bg-blue-50" : ""}`}
                      >
                        <td className="py-3 px-6">
                          <input
                            type="checkbox"
                            checked={selectedOrders.includes(order.id)}
                            onChange={() => toggleOrderSelection(order.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-3 px-6">
                          <Link
                            href={`/orders/${order.id}`}
                            className="block"
                          >
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]">
                                {order.id}
                              </p>
                              <div className="flex items-center text-xs text-gray-400 leading-tight">
                                <Calendar className="h-3 w-3 mr-1" />
                                {order.requestDate}
                              </div>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[150px]">
                              {order.customer_name}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[180px]">
                              {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
                            </p>
                            <p className="text-xs text-gray-500 leading-tight truncate max-w-[180px]">
                              VIN: {order.vehicle.vin}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center text-sm text-gray-600 leading-tight">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate max-w-[160px]">
                                {order.route.from} → {order.route.to}
                              </span>
                            </div>
                            {order.pickup_date && (
                              <p className="text-xs text-gray-400 leading-tight truncate max-w-[160px]">
                                Pickup: {order.pickup_date}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-3 w-3 text-blue-600" />
                            </div>
                            <span className="text-sm text-gray-900 truncate max-w-[100px]">{order.assigned_va}</span>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          {order.carrier_name ? (
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                                <Truck className="h-3 w-3 text-green-600" />
                              </div>
                              <span className="text-sm text-gray-900 truncate max-w-[120px]">{order.carrier_name}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-6">
                          <p className="text-sm font-medium text-gray-900 leading-tight">
                            ${order.revenue.toLocaleString()}
                          </p>
                        </td>
                        <td className="py-3 px-6">
                          <p className={`text-sm font-medium leading-tight ${getMarginColor(order.margin_percentage)}`}>
                            {order.margin_percentage}%
                          </p>
                        </td>
                        <td className="py-3 px-6">
                          <Badge
                            className={`status-badge ${getStatusColor(order.status)} text-xs px-2 py-1 whitespace-nowrap`}
                          >
                            {order.statusLabel}
                          </Badge>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-1">
                            <Link
                              href={`/orders/${order.id}`}
                              className="inline-flex items-center h-8 px-3 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                              title="View Details"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Link>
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
                  {filteredOrders.map((order) => {
                    const isSelected = selectedOrders.includes(order.id)
                    return (
                      <Link
                        key={order.id}
                        href={`/orders/${order.id}`}
                        className={`block border rounded-lg overflow-hidden transition-all duration-200 ${
                          isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header with ID and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleOrderSelection(order.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                              />
                              <Link
                                href={`/orders/${order.id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                {order.id}
                              </Link>
                            </div>
                            <Badge className={`${getStatusColor(order.status)} text-xs px-2 py-1`}>
                              {order.statusLabel}
                            </Badge>
                          </div>

                          {/* Customer info */}
                          <div className="mb-2">
                            <p className="text-sm font-medium text-gray-900 truncate">{order.customer_name}</p>
                          </div>

                          {/* Vehicle info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Package className="h-3 w-3 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">
                                {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
                              </p>
                              <p className="text-xs text-gray-500">VIN: {order.vehicle.vin.slice(-6)}</p>
                            </div>
                          </div>

                          {/* Route info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <MapPin className="h-3 w-3 text-green-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700 truncate">
                                {order.route.from} → {order.route.to}
                              </p>
                              {order.pickup_date && (
                                <p className="text-xs text-gray-500">Pickup: {order.pickup_date}</p>
                              )}
                            </div>
                          </div>

                          {/* Assignment info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <User className="h-3 w-3 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">VA: {order.assigned_va}</p>
                              <p className="text-xs text-gray-500">
                                {order.carrier_name ? `Carrier: ${order.carrier_name}` : "No carrier assigned"}
                              </p>
                            </div>
                          </div>

                          {/* Revenue and margin */}
                          <div className="flex justify-between items-center mb-3">
                            <div>
                              <p className="text-xs text-gray-500">Revenue</p>
                              <p className="text-sm font-medium">${order.revenue.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Margin</p>
                              <p className={`text-sm font-medium ${getMarginColor(order.margin_percentage)}`}>
                                {order.margin_percentage}%
                              </p>
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                            <div className="text-xs text-gray-500">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              {order.requestDate}
                            </div>
                            <div className="flex space-x-1">
                              <Link
                                href={`/orders/${order.id}`}
                                className="inline-flex items-center h-7 px-2 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Link>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}

            {filteredOrders.length === 0 && (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                <p className="text-gray-500 mb-6">
                  {searchTerm || statusFilter !== "all" || vaFilter !== "all" || carrierFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Orders will appear here as they are created."}
                </p>
                {searchTerm || statusFilter !== "all" || vaFilter !== "all" || carrierFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => router.push("/quotes")}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create New Quote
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
