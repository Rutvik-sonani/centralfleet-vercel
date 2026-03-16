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
import { useAdminRates, useRateStats, type AdminRate } from "@/lib/api/admin-rates"
import AdvancedFilters from "@/components/admin/advanced-filters"
import { UploadRatesModal } from "@/components/admin/upload-rates-modal"
import { toast } from "sonner"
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
  Table,
} from "lucide-react"

// Status badges color mapping for consistency
const getStatusColorClass = (status: string) => {
  switch (status.toLowerCase()) {
    case "active":
      return "bg-green-100 text-green-800 border-green-200"
    case "fresh":
      return "bg-blue-100 text-blue-800 border-blue-200"
    case "used":
      return "bg-purple-100 text-purple-800 border-purple-200"
    case "expired":
      return "bg-gray-100 text-gray-800 border-gray-200"
    case "new request":
      return "bg-orange-100 text-orange-800 border-orange-200"
    default:
      return "bg-gray-100 text-gray-800 border-gray-200"
  }
}

// Helper function to display valid until information
const getValidUntilDisplay = (validUntil: string | null, daysLeft: number | null): { text: string; isUrgent: boolean } => {
  if (!validUntil) {
    return { text: "No expiry", isUrgent: false }
  }
  
  if (daysLeft === null) {
    return { text: "Expired", isUrgent: true }
  }
  
  if (daysLeft < 0) {
    return { text: "Expired", isUrgent: true }
  } else if (daysLeft === 0) {
    return { text: "Today", isUrgent: true }
  } else if (daysLeft === 1) {
    return { text: "1 day left", isUrgent: true }
  } else {
    return { text: `${daysLeft} days left`, isUrgent: daysLeft <= 3 }
  }
}


function AdminRatesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isMobile = useIsMobile()
  
  // Initialize filters from URL parameters
  const initialFilters = {
    page: parseInt(searchParams?.get('page') || '1', 10),
    limit: parseInt(searchParams?.get('limit') || '10', 10),
    search: searchParams?.get('search') || '',
    status: searchParams?.get('status') || 'all',
    carrier_id: searchParams?.get('carrier') || '',
    route: searchParams?.get('route') || '',
    equipment_type: searchParams?.get('equipment') || '',
    valid_only: searchParams?.get('valid_only') === 'true',
    sort_by: searchParams?.get('sort_by') || 'receivedAt',
    sort_order: (searchParams?.get('sort_order') as 'asc' | 'desc') || 'desc'
  }

  // API hooks
  const {
    rates,
    pagination,
    filters: apiFilters,
    currentFilters,
    loading,
    error,
    updateFilters,
    goToPage,
    clearFilters: apiClearFilters,
    refresh
  } = useAdminRates(initialFilters)

  const { 
    stats,
    loading: statsLoading,
    error: statsError,
    refresh: refreshStats
  } = useRateStats()
  
  // Local UI state
  const [selectedRates, setSelectedRates] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const [searchTerm, setSearchTerm] = useState(() => searchParams?.get('search') || "")
  const [statusFilter, setStatusFilter] = useState(() => searchParams?.get('status') || "all")
  const [carrierFilter, setCarrierFilter] = useState(() => searchParams?.get('carrier') || "")
  const [routeFilter, setRouteFilter] = useState(() => searchParams?.get('route') || "")
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [showColumnCustomizer, setShowColumnCustomizer] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    rateId: true,
    carrier: true,
    route: true,
    vehicle: true,
    price: true,
    validUntil: true,
    source: true,
    status: true,
    view: true
  })

  // Filter counts for tabs (calculated from all rates, not filtered)
  const filterCounts = {
    all: rates.length,
    fresh: rates.filter(r => r.status === 'fresh').length,
    active: rates.filter(r => r.status === 'active').length,
    used: rates.filter(r => r.status === 'used').length,
    expired: rates.filter(r => r.status === 'expired').length,
  }

  // Handle filter changes - sync with API
  const handleSearch = (term: string) => {
    setSearchTerm(term)
    updateFilters({ search: term, page: 1 })
    updateUrlParams({ search: term, page: 1 })
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    const apiStatus = status === 'all' ? undefined : status
    updateFilters({ status: apiStatus, page: 1 })
    updateUrlParams({ status: status, page: 1 })
  }

  const handleCarrierFilter = (carrier: string) => {
    setCarrierFilter(carrier)
    updateFilters({ carrier_id: carrier || undefined, page: 1 })
    updateUrlParams({ carrier: carrier, page: 1 })
  }

  const handleRouteFilter = (route: string) => {
    setRouteFilter(route)
    updateFilters({ route: route || undefined, page: 1 })
    updateUrlParams({ route: route, page: 1 })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setCarrierFilter("")
    setRouteFilter("")
    apiClearFilters()
    updateUrlParams({ search: null, status: null, carrier: null, route: null, page: 1 })
  }

  // Advanced filters handlers
  const handleAdvancedFiltersApply = (filters: any) => {
    // Convert advanced filters to API format
    const apiFilters: any = {}
    
    if (filters.carriers.length > 0) {
      apiFilters.carrier_id = filters.carriers.join(',')
    }
    
    // Handle new route format with from/to
    if (filters.routes.from || filters.routes.to) {
      if (filters.routes.from && filters.routes.to) {
        apiFilters.route = `${filters.routes.from} → ${filters.routes.to}`
      } else if (filters.routes.from) {
        apiFilters.from_location = filters.routes.from
      } else if (filters.routes.to) {
        apiFilters.to_location = filters.routes.to
      }
    }
    
    if (filters.vehicleTypes.length > 0) {
      apiFilters.equipment_type = filters.vehicleTypes.join(',')
    }
    
    if (filters.priceRange.min || filters.priceRange.max) {
      if (filters.priceRange.min) apiFilters.min_price = filters.priceRange.min
      if (filters.priceRange.max) apiFilters.max_price = filters.priceRange.max
    }
    
    if (filters.validUntil.from || filters.validUntil.to) {
      if (filters.validUntil.from) apiFilters.valid_from = filters.validUntil.from
      if (filters.validUntil.to) apiFilters.valid_to = filters.validUntil.to
    }
    
    if (filters.status.length > 0) {
      apiFilters.status = filters.status.join(',')
    }
    
    if (filters.expiryType !== 'all') {
      apiFilters.expiry_type = filters.expiryType
    }
    
    // Count active filters
    const activeFilterCount = Object.keys(apiFilters).length
    
    updateFilters({ ...apiFilters, page: 1 })
    setShowAdvancedFilters(false)
    
    // Show success message
    if (activeFilterCount > 0) {
      toast.success(`Applied ${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''} successfully`)
    }
  }

  const handleAdvancedFiltersClear = () => {
    clearFilters()
    setShowAdvancedFilters(false)
  }

  const toggleRateSelection = (rateId: string) => {
    setSelectedRates((prev) => (prev.includes(rateId) ? prev.filter((id) => id !== rateId) : [...prev, rateId]))
  }

  const toggleAllRates = () => {
    setSelectedRates(selectedRates.length === rates.length ? [] : rates.map((r) => r.id))
  }

  // Column customization handlers
  const toggleColumnVisibility = (columnKey: string) => {
    // Ensure at least one column remains visible (excluding View column)
    const currentVisibleCount = Object.entries(visibleColumns).filter(([key, value]) => key !== 'view' && value).length
    if (currentVisibleCount <= 1 && visibleColumns[columnKey as keyof typeof visibleColumns] && columnKey !== 'view') {
      return // Don't allow hiding the last visible column (excluding View)
    }
    
    // Allow View column to be toggled freely
    if (columnKey === 'view') {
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
      // If all are visible, hide all except Rate ID column
      setVisibleColumns({
        rateId: true, // Keep Rate ID selected by default
        carrier: false,
        route: false,
        vehicle: false,
        price: false,
        validUntil: false,
        source: false,
        status: false,
        view: false // Also uncheck View column
      })
    } else {
      // If not all are visible, show all
      setVisibleColumns({
        rateId: true,
        carrier: true,
        route: true,
        vehicle: true,
        price: true,
        validUntil: true,
        source: true,
        status: true,
        view: true
      })
    }
  }

  const resetColumnVisibility = () => {
    setVisibleColumns({
      rateId: true,
      carrier: true,
      route: true,
      vehicle: true,
      price: true,
      validUntil: true,
      source: true,
      status: true,
      view: true
    })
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
    const params = new URLSearchParams(searchParams?.toString() || '')
    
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
    goToPage(page)
    updateUrlParams({ page: page })
  }

  const handlePageSizeChange = (size: number) => {
    updateFilters({ page: 1, limit: size })
    updateUrlParams({ page: 1, limit: size })
  }

  // Get unique carriers and routes for filter dropdowns
  const uniqueCarriers = Array.from(new Set(rates.map(r => r.carrier.name))).filter(Boolean)
  const uniqueRoutes = Array.from(new Set(rates.map(r => `${r.route.from} → ${r.route.to}`)))

  // Show error state if there's an API error
  if (error && !loading) {
    return (
      <DashboardLayout currentPage="rates">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
              <p className="text-gray-600 mt-1">Manage carrier rates and pricing intelligence</p>
            </div>
          </div>
          
          <Card className="card">
            <CardContent className="p-12 text-center">
              <div className="text-red-400 mb-4">
                <AlertTriangle className="h-12 w-12 mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Rates</h3>
              <p className="text-gray-500 mb-4">{error}</p>
              <Button onClick={refresh} className="bg-blue-600 hover:bg-blue-700 text-white">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="rates">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Rates & Carrier Quotes</h1>
            <p className="text-gray-600 mt-1">Manage carrier rates and pricing intelligence</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="bg-transparent"
              onClick={() => setShowUploadModal(true)}
            >
              <Table className="h-4 w-4 mr-2" />
              Upload Rates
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
                  {statsLoading ? (
                    <div className="flex items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                      <span className="text-sm text-gray-500">Loading...</span>
                    </div>
                  ) : statsError ? (
                    <p className="text-2xl font-bold text-red-500">--</p>
                  ) : (
                    <p className="text-2xl font-bold text-gray-900">{stats?.active_rates || 0}</p>
                  )}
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
                  {statsLoading ? (
                    <div className="flex items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                      <span className="text-sm text-gray-500">Loading...</span>
                    </div>
                  ) : statsError ? (
                    <p className="text-2xl font-bold text-red-500">--</p>
                  ) : (
                    <p className="text-2xl font-bold text-gray-900">{stats?.fresh_quotes || 0}</p>
                  )}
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
                  {statsLoading ? (
                    <div className="flex items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                      <span className="text-sm text-gray-500">Loading...</span>
                    </div>
                  ) : statsError ? (
                    <p className="text-2xl font-bold text-red-500">--</p>
                  ) : (
                    <p className="text-2xl font-bold text-gray-900">{stats?.avg_response_time || 0}hrs</p>
                  )}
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
                  {statsLoading ? (
                    <div className="flex items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                      <span className="text-sm text-gray-500">Loading...</span>
                    </div>
                  ) : statsError ? (
                    <p className="text-2xl font-bold text-red-500">--</p>
                  ) : (
                    <p className="text-2xl font-bold text-gray-900">{stats?.success_rate || 0}%</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Target className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
        </Card>

        <UploadRatesModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onUploaded={() => {
            refresh()
            refreshStats()
          }}
        />
        </div>

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-6">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: filterCounts.all, icon: FileText },
                { key: "fresh", label: "Fresh", count: filterCounts.fresh, icon: AlertCircle },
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
            {/* <div className="flex flex-col lg:flex-row gap-4">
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
              </div> */}
{/* 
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
            </div> */}

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || carrierFilter || routeFilter || currentFilters) && (
              <div className="mt-3 text-sm text-gray-600">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Filtering rates...</span>
                  </div>
                ) : pagination ? (
                  <div className="space-y-1">
                    <div>
                      Showing {pagination.total_items} rates
                      {searchTerm && ` matching "${searchTerm}"`}
                      {statusFilter !== "all" && ` with status "${statusFilter}"`}
                      {carrierFilter && ` from "${carrierFilter}"`}
                      {routeFilter && ` for route "${routeFilter}"`}
                    </div>
                    {currentFilters && Object.keys(currentFilters).length > 2 && (
                      <div className="text-xs text-blue-600">
                        Advanced filters applied: {Object.keys(currentFilters).filter(key => 
                          !['page', 'limit'].includes(key) && (currentFilters as any)[key]
                        ).length} active
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rates Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Rates{!loading && pagination && ` (${pagination.total_items})`}</span>
              <div className="flex items-center gap-2">
                  {/* Customize Table Button - only show in table view */}
                  {viewMode === "table" && (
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
                          className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl w-64 border border-gray-200 z-50"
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
                                { key: 'rateId', label: 'Rate ID' },
                                { key: 'carrier', label: 'Carrier' },
                                { key: 'route', label: 'Route' },
                                { key: 'vehicle', label: 'Vehicle' },
                                { key: 'price', label: 'Price' },
                                { key: 'validUntil', label: 'Valid Until' },
                                { key: 'source', label: 'Source' },
                                { key: 'status', label: 'Status' },
                                { key: 'view', label: 'View' }
                               ].map((column) => {
                                 const isVisible = visibleColumns[column.key as keyof typeof visibleColumns]
                                 const currentVisibleCount = Object.entries(visibleColumns).filter(([key, value]) => key !== 'view' && value).length
                                 const canToggle = column.key === 'view' || (currentVisibleCount > 1 || !isVisible)
                                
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
                  )}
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
                
                
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowAdvancedFilters(true)}
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Advanced Filters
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
            ) : rates.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm || statusFilter !== "all" || carrierFilter || routeFilter
                    ? "No rates match your filters"
                    : "No rates found"}
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || carrierFilter || routeFilter
                    ? "Try adjusting your search terms or filter criteria to find more rates."
                    : "Rates will appear here as they are sourced from carriers."}
                </p>
                {searchTerm || statusFilter !== "all" || carrierFilter || routeFilter ? (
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
                      {visibleColumns.rateId && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Rate ID
                        </th>
                      )}
                      {visibleColumns.carrier && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Carrier
                        </th>
                      )}
                      {visibleColumns.route && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Route
                        </th>
                      )}
                      {visibleColumns.vehicle && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Vehicle
                        </th>
                      )}
                      {visibleColumns.price && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Price
                        </th>
                      )}
                      {visibleColumns.validUntil && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Valid Until
                        </th>
                      )}
                      {visibleColumns.source && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Source
                        </th>
                      )}
                      {visibleColumns.status && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                      )}
                      {visibleColumns.view && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          View
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rates.map((rate) => {
                      const validUntilInfo = getValidUntilDisplay(rate.valid_until, rate.days_left)
                      return (
                        <tr
                          key={rate.id}
                          className="hover:bg-gray-50 h-16"
                        >
                          {visibleColumns.rateId && (
                            <td className="py-3 px-6">
                              <div className="whitespace-nowrap">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer">
                                    {rate.rate_id}
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    ({new Date(rate.received_at).toLocaleDateString()})
                                  </span>
                                </div>
                              </div>
                            </td>
                          )}
                          {visibleColumns.carrier && (
                            <td className="py-3 px-6">
                              <p className="text-sm font-medium text-gray-900 leading-tight whitespace-nowrap">
                                {rate.carrier.name}
                              </p>
                            </td>
                          )}
                          {visibleColumns.route && (
                            <td className="py-3 px-6">
                              <div className="flex items-center text-sm text-gray-600 leading-tight whitespace-nowrap">
                                <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                <span>
                                  {rate.route.from} → {rate.route.to}
                                </span>
                              </div>
                            </td>
                          )}
                          {visibleColumns.vehicle && (
                            <td className="py-3 px-6">
                              <p className="text-sm font-medium text-gray-900 leading-tight whitespace-nowrap">
                                {rate.vehicle ? `${rate.vehicle.year} ${rate.vehicle.make} ${rate.vehicle.model}${rate.vehicle.type ? ` ${rate.vehicle.type}` : ''}`.trim() : 'Multiple Vehicles'}
                              </p>
                            </td>
                          )}
                          {visibleColumns.price && (
                            <td className="py-3 px-6">
                              <p className="text-sm font-medium text-gray-900 leading-tight whitespace-nowrap">
                                ${rate.price.toLocaleString()}
                              </p>
                            </td>
                          )}
                          {visibleColumns.validUntil && (
                            <td className="py-3 px-6">
                              <div className="whitespace-nowrap">
                                {rate.valid_until ? (
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm font-medium text-gray-700">
                                      {new Date(rate.valid_until).toLocaleDateString()}
                                    </span>
                                    <span className={`text-xs ${
                                      validUntilInfo.isUrgent ? 'text-orange-600' : validUntilInfo.text === 'Expired' ? 'text-red-600' : 'text-gray-500'
                                    }`}>
                                      ({validUntilInfo.text})
                                    </span>
                                  </div>
                                ) : (
                                  <span className={`text-xs ${
                                    validUntilInfo.isUrgent ? 'text-orange-600' : validUntilInfo.text === 'Expired' ? 'text-red-600' : 'text-gray-500'
                                  }`}>
                                    {validUntilInfo.text}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.source && (
                            <td className="py-3 px-6">
                              <div className="whitespace-nowrap">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  rate.source === 'Customer RFQ' ? 'bg-blue-100 text-blue-800' :
                                  rate.source === 'Market Research' ? 'bg-gray-100 text-gray-800' :
                                  rate.source === 'Carrier Quote' ? 'bg-purple-100 text-purple-800' :
                                  rate.source === 'Spot Rate' ? 'bg-gray-100 text-gray-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {rate.source}
                                </span>
                                {rate.source === 'Customer RFQ' && (
                                  <span className="ml-2 text-xs text-blue-600 hover:text-blue-800 cursor-pointer">
                                    View Quote
                                  </span>
                                )}
                              </div>
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="py-3 px-6">
                              <Badge
                                className={`status-badge ${getStatusColorClass(rate.status)} text-xs px-2 py-1 whitespace-nowrap`}
                              >
                                {rate.status.charAt(0).toUpperCase() + rate.status.slice(1)}
                              </Badge>
                            </td>
                          )}
                          {visibleColumns.view && (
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
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {rates.map((rate) => {
                    const validUntilInfo = getValidUntilDisplay(rate.valid_until, rate.days_left)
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
                            <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColorClass(rate.status)} text-xs px-2 py-1`}>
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
                                {rate.vehicle ? `${rate.vehicle.year} ${rate.vehicle.make} ${rate.vehicle.model}${rate.vehicle.type ? ` ${rate.vehicle.type}` : ''}`.trim() : 'Multiple Vehicles'}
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
        {pagination && pagination.total_items > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total_items)} of {pagination.total_items} rates
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={pagination.per_page.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))} disabled={loading}>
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
                    onClick={() => handlePageChange(pagination.current_page - 1)}
                    disabled={!pagination.has_prev_page || loading}
                    className="h-8 px-3"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1 mx-2">
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                      let pageNum
                      if (pagination.total_pages <= 5) {
                        pageNum = i + 1
                      } else if (pagination.current_page <= 3) {
                        pageNum = i + 1
                      } else if (pagination.current_page >= pagination.total_pages - 2) {
                        pageNum = pagination.total_pages - 4 + i
                      } else {
                        pageNum = pagination.current_page - 2 + i
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={pagination.current_page === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                    
                    {pagination.total_pages > 5 && pagination.current_page < pagination.total_pages - 2 && (
                      <>
                        <span className="text-xs text-gray-400 mx-1">...</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(pagination.total_pages)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {pagination.total_pages}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.current_page + 1)}
                    disabled={!pagination.has_next_page || loading}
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

        {/* Backdrop for dropdown */}
        {showColumnCustomizer && (
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setShowColumnCustomizer(false)}
          />
        )}

        {/* Advanced Filters Modal */}
        <AdvancedFilters
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
          onApplyFilters={handleAdvancedFiltersApply}
          onClearFilters={handleAdvancedFiltersClear}
          carriers={uniqueCarriers}
          routes={uniqueRoutes}
          loading={loading}
        />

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