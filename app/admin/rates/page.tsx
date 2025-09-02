"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/admin-layout"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  Search,
  Filter,
  Plus,
  Eye,
  MoreHorizontal,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  TrendingUp,
  Package,
  Truck,
  Users,
  FileText,
  RefreshCw,
  Phone,
  Car,
  X,
  Grid,
  LayoutList,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  DollarSign,
  Target,
  Zap,
} from "lucide-react"

// Mock data for rates - in real implementation, this would come from API
interface Rate {
  id: string
  rate_id: string
  carrier: {
    name: string
    id: string
  }
  route: {
    from: string
    to: string
  }
  vehicle: {
    year: number
    make: string
    model: string
  }
  equipment: string
  price: number
  valid_until: string
  source: string
  status: string
  created_at: string
  updated_at: string
}

interface RateStats {
  active_rates: number
  fresh_quotes: number
  avg_response_time: number
  success_rate: number
}

// Mock data - replace with actual API calls
const mockRates: Rate[] = [
  {
    id: "1",
    rate_id: "RT-2025-001234",
    carrier: { name: "Reliable Transport", id: "carrier-1" },
    route: { from: "Toronto", to: "Montreal" },
    vehicle: { year: 2024, make: "BMW", model: "X5" },
    equipment: "Enclosed",
    price: 1850,
    valid_until: "2025-01-04T00:00:00Z",
    source: "Customer RFQ",
    status: "active",
    created_at: "2025-01-02T10:00:00Z",
    updated_at: "2025-01-02T10:00:00Z"
  },
  {
    id: "2",
    rate_id: "RT-2025-001235",
    carrier: { name: "Express Logistics", id: "carrier-2" },
    route: { from: "Calgary", to: "Vancouver" },
    vehicle: { year: 2023, make: "Ford", model: "F-150" },
    equipment: "Open",
    price: 2400,
    valid_until: "2025-01-03T00:00:00Z",
    source: "Market Research",
    status: "fresh",
    created_at: "2025-01-02T14:00:00Z",
    updated_at: "2025-01-02T14:00:00Z"
  }
]

const mockStats: RateStats = {
  active_rates: 142,
  fresh_quotes: 28,
  avg_response_time: 1.8,
  success_rate: 94
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "active":
      return "bg-green-100 text-green-800 border-green-200"
    case "fresh":
      return "bg-blue-100 text-blue-800 border-blue-200"
    case "used":
      return "bg-purple-100 text-purple-800 border-purple-200"
    case "expired":
      return "bg-red-100 text-red-800 border-red-200"
    case "new":
      return "bg-orange-100 text-orange-800 border-orange-200"
    default:
      return "bg-gray-100 text-gray-800 border-gray-200"
  }
}

const getValidUntilDisplay = (validUntil: string): { text: string; isUrgent: boolean } => {
  const now = new Date()
  const expiryDate = new Date(validUntil)
  const diffTime = expiryDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays < 0) {
    return { text: "Expired", isUrgent: true }
  } else if (diffDays === 0) {
    return { text: "Today", isUrgent: true }
  } else if (diffDays === 1) {
    return { text: "1 day", isUrgent: true }
  } else {
    return { text: `${diffDays} days`, isUrgent: diffDays <= 3 }
  }
}

function AdminRatesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isMobile = useIsMobile()
  
  // Initialize state from URL parameters
  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams.get('page')
    return page ? parseInt(page, 10) : 1
  })
  const [pageSize, setPageSize] = useState(() => {
    const limit = searchParams.get('limit')
    return limit ? parseInt(limit, 10) : 10
  })
  
  // Local state for UI
  const [rates, setRates] = useState<Rate[]>(mockRates)
  const [stats, setStats] = useState<RateStats>(mockStats)
  const [loading, setLoading] = useState(false)
  const [selectedRates, setSelectedRates] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || "")
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || "all")
  const [carrierFilter, setCarrierFilter] = useState(() => searchParams.get('carrier') || "all")
  const [routeFilter, setRouteFilter] = useState(() => searchParams.get('route') || "all")

  // Filter counts for tabs
  const filterCounts = {
    all: rates.length,
    new: rates.filter(r => r.status === 'new').length,
    active: rates.filter(r => r.status === 'active').length,
    used: rates.filter(r => r.status === 'used').length,
    expired: rates.filter(r => r.status === 'expired').length,
  }

  // Apply filters
  const filteredRates = rates.filter(rate => {
    const matchesSearch = searchTerm === "" || 
      rate.rate_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rate.carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${rate.route.from} ${rate.route.to}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${rate.vehicle.year} ${rate.vehicle.make} ${rate.vehicle.model}`.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === "all" || rate.status === statusFilter
    const matchesCarrier = carrierFilter === "all" || rate.carrier.name === carrierFilter
    const matchesRoute = routeFilter === "all" || `${rate.route.from} → ${rate.route.to}` === routeFilter
    
    return matchesSearch && matchesStatus && matchesCarrier && matchesRoute
  })

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    updateUrlParams({ search: term, page: 1 })
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    updateUrlParams({ status: status, page: 1 })
  }

  const handleCarrierFilter = (carrier: string) => {
    setCarrierFilter(carrier)
    updateUrlParams({ carrier: carrier, page: 1 })
  }

  const handleRouteFilter = (route: string) => {
    setRouteFilter(route)
    updateUrlParams({ route: route, page: 1 })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCarrierFilter("all")
    setRouteFilter("all")
    updateUrlParams({ search: null, status: null, carrier: null, route: null, page: 1 })
  }

  const toggleRateSelection = (rateId: string) => {
    setSelectedRates((prev) => (prev.includes(rateId) ? prev.filter((id) => id !== rateId) : [...prev, rateId]))
  }

  const toggleAllRates = () => {
    setSelectedRates(selectedRates.length === filteredRates.length ? [] : filteredRates.map((r) => r.id))
  }

  // Auto-switch to tiles on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode("tiles")
    } else {
      setViewMode("table")
    }
  }, [isMobile])

  // Update URL parameters while maintaining state
  const updateUrlParams = (updates: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '' || value === 'all') {
        params.delete(key)
      } else {
        params.set(key, value.toString())
      }
    })
    
    router.replace(`/admin/rates?${params.toString()}`, { scroll: false })
  }

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    updateUrlParams({ page: page })
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    updateUrlParams({ page: 1, limit: size })
  }

  // Calculate pagination info
  const totalItems = filteredRates.length
  const totalPages = Math.ceil(totalItems / pageSize)
  const startIndex = ((currentPage - 1) * pageSize) + 1
  const endIndex = Math.min(startIndex + pageSize - 1, totalItems)
  const paginatedRates = filteredRates.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  // Get unique carriers and routes for filter dropdowns
  const uniqueCarriers = Array.from(new Set(rates.map(r => r.carrier.name)))
  const uniqueRoutes = Array.from(new Set(rates.map(r => `${r.route.from} → ${r.route.to}`)))

  return (
    <DashboardLayout currentPage="rates">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
            <p className="text-gray-600 mt-1">Manage carrier rates and pricing intelligence</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Rate
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Search className="h-4 w-4 mr-2" />
              Request Rates
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Rates</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.active_rates}</p>
                  <p className="text-xs text-gray-500 mt-1">Available now</p>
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
                  <p className="text-sm font-medium text-gray-600">Fresh Quotes</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.fresh_quotes}</p>
                  <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Zap className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Response Time</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.avg_response_time}hrs</p>
                  <p className="text-xs text-gray-500 mt-1">Target: 2hrs</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Success Rate</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.success_rate}%</p>
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Target className="h-6 w-6 text-orange-600" />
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
                { key: "all", label: "All", count: filterCounts.all, icon: FileText },
                { key: "new", label: "New Requests", count: filterCounts.new, icon: AlertCircle },
                { key: "active", label: "Active", count: filterCounts.active, icon: CheckCircle },
                { key: "used", label: "Used", count: filterCounts.used, icon: Package },
                { key: "expired", label: "Expired", count: filterCounts.expired, icon: XCircle },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusFilter(tab.key)}
                    disabled={loading}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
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
                    placeholder="Search by carrier, route, customer, or vehicle..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    disabled={loading}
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
                <Select value={carrierFilter} onValueChange={handleCarrierFilter} disabled={loading}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All Carriers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Carriers</SelectItem>
                    {uniqueCarriers.map(carrier => (
                      <SelectItem key={carrier} value={carrier}>{carrier}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={routeFilter} onValueChange={handleRouteFilter} disabled={loading}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="All Routes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Routes</SelectItem>
                    {uniqueRoutes.map(route => (
                      <SelectItem key={route} value={route}>{route}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {(searchTerm || statusFilter !== "all" || carrierFilter !== "all" || routeFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} disabled={loading} className="flex items-center bg-transparent">
                    {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || carrierFilter !== "all" || routeFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Filtering rates...</span>
                  </div>
                ) : (
                  <>
                    Showing {filteredRates.length} of {rates.length} rates
                    {searchTerm && ` matching "${searchTerm}"`}
                    {statusFilter !== "all" && ` with status "${statusFilter}"`}
                    {carrierFilter !== "all" && ` from "${carrierFilter}"`}
                    {routeFilter !== "all" && ` for route "${routeFilter}"`}
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rates Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Rates{!loading && ` (${filteredRates.length})`}</span>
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
                  More Filters
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                  <p className="text-sm text-gray-600">Loading rates...</p>
                </div>
              </div>
            ) : filteredRates.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm || statusFilter !== "all" || carrierFilter !== "all" || routeFilter !== "all"
                    ? "No rates match your filters"
                    : "No rates found"}
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || carrierFilter !== "all" || routeFilter !== "all"
                    ? "Try adjusting your search terms or filter criteria to find more rates."
                    : "Rates will appear here as they are sourced from carriers."}
                </p>
                {searchTerm || statusFilter !== "all" || carrierFilter !== "all" || routeFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Search className="h-4 w-4 mr-2" />
                    Request Rates
                  </Button>
                )}
              </div>
            ) : viewMode === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rate ID
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Carrier
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Route
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vehicle
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Equipment
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Valid Until
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Source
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
                    {paginatedRates.map((rate) => {
                      const validUntilInfo = getValidUntilDisplay(rate.valid_until)
                      return (
                        <tr
                          key={rate.id}
                          className={`hover:bg-gray-50 h-16 ${selectedRates.includes(rate.id) ? "bg-blue-50" : ""}`}
                        >
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight">
                                {rate.rate_id}
                              </p>
                              <div className="flex items-center text-xs text-gray-400 leading-tight">
                                <Calendar className="h-3 w-3 mr-1" />
                                {new Date(rate.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                                {rate.carrier.name}
                              </p>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <div className="flex items-center text-sm text-gray-600 leading-tight">
                                <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                <span className="truncate max-w-[140px]">
                                  {rate.route.from} → {rate.route.to}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[160px]">
                                {rate.vehicle.year} {rate.vehicle.make} {rate.vehicle.model}
                              </p>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="text-sm text-gray-900 leading-tight">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                {rate.equipment}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="text-sm text-gray-900 leading-tight">
                              <p className="text-sm font-medium text-gray-900 leading-tight">
                                ${rate.price.toLocaleString()}
                              </p>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="text-sm text-gray-900 leading-tight">
                              <span className={`text-sm font-medium ${
                                validUntilInfo.isUrgent ? 'text-orange-600' : 'text-gray-700'
                              }`}>
                                {validUntilInfo.text}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="text-sm text-gray-600 leading-tight">
                              {rate.source}
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <Badge
                              className={`status-badge ${getStatusColor(rate.status)} text-xs px-2 py-1 whitespace-nowrap`}
                            >
                              {rate.status.charAt(0).toUpperCase() + rate.status.slice(1)}
                            </Badge>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {paginatedRates.map((rate) => {
                    const validUntilInfo = getValidUntilDisplay(rate.valid_until)
                    return (
                      <div
                        key={rate.id}
                        className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200"
                      >
                        <div className="p-4">
                          {/* Header with ID and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer">
                              {rate.rate_id}
                            </div>
                            <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColor(rate.status)} text-xs px-2 py-1`}>
                              {rate.status.charAt(0).toUpperCase() + rate.status.slice(1)}
                            </div>
                          </div>

                          {/* Carrier info */}
                          <div className="mb-3">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {rate.carrier.name}
                            </p>
                          </div>

                          {/* Vehicle info */}
                          <div className="flex items-center mb-2">
                            <Car className="h-4 w-4 text-blue-600 mr-2" />
                            <div>
                              <p className="text-xs text-gray-700">
                                {rate.vehicle.year} {rate.vehicle.make} {rate.vehicle.model}
                              </p>
                              <p className="text-xs text-gray-500">{rate.equipment}</p>
                            </div>
                          </div>

                          {/* Route info */}
                          <div className="flex items-center mb-2">
                            <MapPin className="h-4 w-4 text-green-600 mr-2" />
                            <div>
                              <p className="text-xs text-gray-700 truncate">
                                {rate.route.from} → {rate.route.to}
                              </p>
                            </div>
                          </div>

                          {/* Price and Valid Until row */}
                          <div className="flex justify-between items-center mb-3">
                            <div>
                              <p className="text-xs text-gray-500">Price</p>
                              <p className="text-sm font-medium">
                                ${rate.price.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Valid Until</p>
                              <p className={`text-sm font-medium ${
                                validUntilInfo.isUrgent ? 'text-orange-600' : 'text-gray-700'
                              }`}>
                                {validUntilInfo.text}
                              </p>
                            </div>
                          </div>

                          {/* Bottom row with source and View button */}
                          <div className="flex justify-between items-center pt-2">
                            <div className="text-xs text-gray-500">
                              Source: {rate.source}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-3 text-xs"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalItems > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {startIndex} to {endIndex} of {totalItems} rates
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={pageSize.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))} disabled={loading}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-gray-600">per page</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                    className="h-8 px-3"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1 mx-2">
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum
                      if (totalPages <= 5) {
                        pageNum = i + 1
                      } else if (currentPage <= 3) {
                        pageNum = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i
                      } else {
                        pageNum = currentPage - 2 + i
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                    
                    {totalPages > 5 && currentPage < totalPages - 2 && (
                      <>
                        <span className="text-xs text-gray-400 mx-1">...</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(totalPages)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {totalPages}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || loading}
                    className="h-8 px-3"
                  >
                    Next
                    <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

      </div>
    </DashboardLayout>
  )
}

// Loading component for Suspense fallback
function RatesPageLoading() {
  return (
    <DashboardLayout currentPage="rates">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
            <p className="text-gray-600 mt-1">Loading rates...</p>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-sm text-gray-600">Loading rates management...</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

// Main export with Suspense wrapper
export default function AdminRatesPage() {
  return (
    <Suspense fallback={<RatesPageLoading />}>
      <AdminRatesContent />
    </Suspense>
  )
}