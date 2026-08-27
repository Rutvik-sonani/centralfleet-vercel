"use client"

import { useState, useEffect, useMemo, Suspense, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/admin-layout"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { formatDate, formatCurrency } from "@/lib/utils/date-time"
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
  Download,
  Grid,
  LayoutList,
  Phone,
  Mail,
  ArrowUpDown,
  Loader2,
  ExternalLink,
  AlertCircle,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Table
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useIsMobile } from "@/components/ui/mobile-optimizations"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"
import { bulkUpdateOrderStatus } from "@/lib/api/orders"
import AdvancedFiltersOrders from "@/components/admin/advanced-filters-orders"
import { toast } from "sonner"

interface Order {
  id: number
  order_id: string
  quote_id: number
  user_id: number
  vehicleId?: number
  vehicle_id?: number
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
  customerPrice?: number
  carrierCost?: number
  margin?: number
  marginPercentage?: number
  carrierCostPerVehicle?: number
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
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
}

interface OrderStats {
  total_orders: number
  pending_orders: number
  confirmed_orders: number
  in_transit_orders: number
  delivered_orders: number
  cancelled_orders: number
  active_orders: number
  delivered_today: number
  orders_this_month: number
  on_time_rate: number | null
}

const getOnTimeRateLabel = (rate: number | null | undefined) => {
  if (rate == null) return "No data"
  if (rate >= 95) return "Excellent"
  if (rate >= 85) return "Good"
  if (rate >= 70) return "Fair"
  return "Needs improvement"
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
    case "awaiting_pickup":
      return "bg-blue-100 text-blue-800"
    case "pending":
    case "order_received":
      return "bg-orange-100 text-orange-800"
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

const calculateDisplayMarginPercent = (order: any): number | null => {
  if (!isOrderDispatched(order)) return null

  const customerPrice = Number(order.customerPrice || order.quote?.totalPrice || 0)
  if (!customerPrice || customerPrice <= 0) return null

  let carrierCost = 0

  if (order.carrierCost && Number(order.carrierCost) > 0) {
    carrierCost = Number(order.carrierCost)
  } else if (order.quote?.selectedCarrierQuoteId && order.quote?.carrierQuotes) {
    const selectedQuote = order.quote.carrierQuotes.find(
      (q: any) => q.carrierQuoteId === order.quote.selectedCarrierQuoteId || q.id === order.quote.selectedCarrierQuoteId
    )
    if (selectedQuote?.carrierAmount) {
      carrierCost = Number(selectedQuote.carrierAmount)
    }
  } else if (order.quote?.carrierQuotes && order.quote.carrierQuotes.length > 0) {
    const cheapestQuote = order.quote.carrierQuotes.reduce((cheapest: any, current: any) => {
      const cheapestPrice = Number(cheapest.carrierAmount) || 0
      const currentPrice = Number(current.carrierAmount) || 0
      return currentPrice < cheapestPrice ? current : cheapest
    })
    if (cheapestQuote?.carrierAmount) {
      carrierCost = Number(cheapestQuote.carrierAmount)
    }
  }

  if (!carrierCost || carrierCost <= 0) return null

  const vehicleCount = Number(order.quote?.vehicles?.length || 1)
  const safeVehicleCount = vehicleCount > 0 ? vehicleCount : 1
  const perVehicleCarrierCost = Math.round(carrierCost / safeVehicleCount)
  const marginPercent = ((customerPrice - perVehicleCarrierCost) / customerPrice) * 100

  return Number(marginPercent.toFixed(2))
}

const isOrderDispatched = (order: any): boolean => {
  // Check if order has carrier assigned and is in dispatched status
  const dispatchedStatuses = ['confirmed', 'awaiting_pickup', 'in_transit', 'delivered']
  return dispatchedStatuses.includes(order.status?.toLowerCase()) && 
         (order.carrierCost > 0 || order.carrierId)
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

const formatOrderAddress = (
  address?: string,
  city?: string,
  state?: string,
  zip?: string
): string => {
  const stateZip = [state, zip].filter(Boolean).join(" ")
  return [address, city, stateZip].filter(Boolean).join(", ")
}

const formatCityState = (city?: string, state?: string) => {
  const parts = [city, state].filter(Boolean)
  return parts.length ? parts.join(", ") : "N/A"
}

const getOrderRouteSummary = (order: Order) => {
  const pickup = formatCityState(order.quote?.pickupCity, order.quote?.pickupState)
  const delivery = formatCityState(order.quote?.deliveryCity, order.quote?.deliveryState)
  return `${pickup} → ${delivery}`
}

const getOrderRouteDisplay = (order: Order) => {
  const pickupAddress =
    formatOrderAddress(
      order.quote?.pickupAddress,
      order.quote?.pickupCity,
      order.quote?.pickupState,
      order.quote?.pickupZip
    ) || "Pickup address not available"

  const dropoffAddress =
    formatOrderAddress(
      order.quote?.deliveryAddress,
      order.quote?.deliveryCity,
      order.quote?.deliveryState,
      order.quote?.deliveryZip
    ) || "Drop-off address not available"

  return {
    pickupAddress,
    dropoffAddress,
    cityRoute: `${order.quote?.pickupCity || "N/A"} → ${order.quote?.deliveryCity || "N/A"}`,
  }
}

const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return CheckCircle
    case "in_transit":
      return Truck
    case "confirmed":
      return Clock
    case "pending":
      return AlertCircle
    case "cancelled":
      return X
    default:
      return Package
  }
}

function AdminOrdersContent() {
  const searchParams = useSearchParams()
  const statusParam = searchParams?.get("status")
  const quoteParam = searchParams?.get("quote")
  const customerParam = searchParams?.get("customer")
  const userIdParam = searchParams?.get("user_id")
  const organizationIdParam = searchParams?.get("organization_id")
  const router = useRouter()
  const isMobile = useIsMobile()

  const [orders, setOrders] = useState<Order[]>([])
  const [stats, setStats] = useState<OrderStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState(statusParam || "all")
  const [vaFilter, setVaFilter] = useState("all")
  const [carrierFilter, setCarrierFilter] = useState("all")
  const [customerFilter, setCustomerFilter] = useState(customerParam || "")
  const [userIdFilter, setUserIdFilter] = useState(userIdParam || "")
  const [organizationIdFilter, setOrganizationIdFilter] = useState(organizationIdParam || "")
  const [selectedOrders, setSelectedOrders] = useState<number[]>([])
  const [sortBy, setSortBy] = useState("created_at")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams?.get('page')
    return page ? parseInt(page) : 1
  })
  const [totalOrders, setTotalOrders] = useState(0)
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const [pageSize, setPageSize] = useState(() => {
    const limit = searchParams?.get('limit')
    return limit ? parseInt(limit) : 20
  })
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [advancedFilters, setAdvancedFilters] = useState<any>(null)
  const [advancedFiltersKey, setAdvancedFiltersKey] = useState(0)
  const [organizationName, setOrganizationName] = useState<string>("")
  const [isLoadingOrganizationName, setIsLoadingOrganizationName] = useState(false)
  const [showColumnCustomizer, setShowColumnCustomizer] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTargetOrderIds, setDeleteTargetOrderIds] = useState<number[]>([])
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    orderDetails: true,
    customer: true,
    vehicle: true,
    route: true,
    carrier: true,
    revenue: true,
    margin: true,
    status: true,
    actions: true
  })

  // Load organization name when organization_id is present
  const loadOrganizationName = async (orgId: string) => {
    setIsLoadingOrganizationName(true)
    try {
      const response = await fetch(`/api/admin/customers/${orgId}?scope=organization`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.customer) {
          const customer = data.customer
          const name = customer.name || `Organization ${orgId}`
          setOrganizationName(name)
        } else {
          setOrganizationName(`Organization ${orgId}`)
        }
      } else {
        setOrganizationName(`Organization ${orgId}`)
      }
    } catch (error) {
      console.error("Error fetching organization name:", error)
      setOrganizationName(`Organization ${orgId}`)
    } finally {
      setIsLoadingOrganizationName(false)
    }
  }

  // Load orders and stats
  const loadData = async () => {
    setLoading(true)
    try {
      // Build query parameters
      const params = new URLSearchParams()
      
      // Basic filters
      if (statusFilter !== "all") params.set('status', statusFilter)
      if (searchTerm) params.set('search', searchTerm)
      if (quoteParam) params.set('quote', quoteParam)
      if (customerFilter) params.set('customer', customerFilter)
      if (userIdFilter) params.set('user_id', userIdFilter)
      if (organizationIdFilter) params.set('organization_id', organizationIdFilter)
      
      // Pagination and sorting
      params.set('limit', pageSize.toString())
      params.set('offset', ((currentPage - 1) * pageSize).toString())
      params.set('sort_by', sortBy)
      params.set('sort_order', sortOrder)
      
      // Advanced filters
      if (advancedFilters) {
        Object.entries(advancedFilters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            params.set(key, value.toString())
          }
        })
      }

      const statsParams = new URLSearchParams()
      if (searchTerm) statsParams.set('search', searchTerm)
      if (quoteParam) statsParams.set('quote', quoteParam)
      if (customerFilter) statsParams.set('customer', customerFilter)
      if (userIdFilter) statsParams.set('user_id', userIdFilter)
      if (organizationIdFilter) statsParams.set('organization_id', organizationIdFilter)

      const [ordersResponse, statsResponse] = await Promise.all([
        fetch(`/api/admin/orders?${params.toString()}`),
        fetch(`/api/admin/orders?stats=true&${statsParams.toString()}`)
      ])

      if (!ordersResponse.ok || !statsResponse.ok) {
        throw new Error('Failed to fetch data')
      }

      const ordersData = await ordersResponse.json()
      const statsData = await statsResponse.json()

      if (ordersData.success && statsData.success) {
        setOrders(ordersData.orders)
        setTotalOrders(ordersData.total)
        setStats(statsData.stats)
      } else {
        throw new Error(ordersData.error || statsData.error || 'Failed to fetch data')
      }
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [searchTerm, statusFilter, sortBy, sortOrder, currentPage, pageSize, quoteParam, customerFilter, userIdFilter, organizationIdFilter, advancedFilters])

  // Keep local organization filter in sync with the URL (customer "View all orders")
  useEffect(() => {
    setOrganizationIdFilter(organizationIdParam || "")
  }, [organizationIdParam])

  // Load organization name when organization_id parameter changes
  useEffect(() => {
    if (organizationIdParam) {
      loadOrganizationName(organizationIdParam)
    } else {
      setOrganizationName("")
    }
  }, [organizationIdParam])

  // URL parameter management
  const updateUrlParams = useCallback((params: { page?: number; limit?: number; status?: string }) => {
    const newSearchParams = new URLSearchParams(searchParams?.toString() || '')
    
    if (params.page !== undefined) {
      if (params.page === 1) {
        newSearchParams.delete('page')
      } else {
        newSearchParams.set('page', params.page.toString())
      }
    }
    
    if (params.limit !== undefined) {
      if (params.limit === 20) {
        newSearchParams.delete('limit')
      } else {
        newSearchParams.set('limit', params.limit.toString())
      }
    }
    
    if (params.status !== undefined) {
      if (params.status === 'all') {
        newSearchParams.delete('status')
      } else {
        newSearchParams.set('status', params.status)
      }
    }
    
    const newUrl = newSearchParams.toString() ? `?${newSearchParams.toString()}` : '/admin/orders'
    router.push(`/admin/orders${newUrl.startsWith('?') ? newUrl : `?${newUrl}`}`, { scroll: false })
  }, [router, searchParams])

  // Enhanced search and filtering
  const filteredOrders = useMemo(() => {
    let filtered = orders

    // Apply VA filter if needed (client-side for now)
    if (vaFilter !== "all") {
      // This would need backend support for VA assignments
      // For now, we'll skip this filter
    }

    // Apply carrier filter if needed (client-side for now)
    if (carrierFilter !== "all") {
      filtered = filtered.filter((order) => order.carrier_name === carrierFilter)
    }

    return filtered
  }, [orders, vaFilter, carrierFilter])

  // Pagination calculations
  const totalPages = Math.ceil(totalOrders / pageSize)
  const startIndex = ((currentPage - 1) * pageSize) + 1
  const endIndex = Math.min(currentPage * pageSize, totalOrders)

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setCurrentPage(1)
    updateUrlParams({ page: 1 })
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    setCurrentPage(1)
    updateUrlParams({ status, page: 1 })
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    updateUrlParams({ page })
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1)
    updateUrlParams({ limit: newPageSize, page: 1 })
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(field)
      setSortOrder("desc")
    }
    setCurrentPage(1)
    updateUrlParams({ page: 1 })
  }

  const handleSelectOrder = (orderId: number) => {
    setSelectedOrders(prev =>
      prev.includes(orderId)
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId]
    )
  }

  const handleSelectAll = () => {
    if (selectedOrders.length === orders.length) {
      setSelectedOrders([])
    } else {
      setSelectedOrders(orders.map(order => order.id))
    }
  }

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedOrders.length === 0) {
      toast.error("Please select orders first")
      return
    }

    try {
      const result = await bulkUpdateOrderStatus(selectedOrders, status)
      if (result.success) {
        toast.success(`Successfully updated ${result.updated_count} orders`)
        setSelectedOrders([])
        loadData()
      } else {
        toast.error("Failed to update orders")
      }
    } catch (error) {
      console.error("Error updating orders:", error)
      toast.error("Failed to update orders")
    }
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setVaFilter("all")
    setCarrierFilter("all")
    setCustomerFilter("")
    setUserIdFilter("")
    setOrganizationIdFilter("")
    setAdvancedFilters(null)
    setCurrentPage(1)
    
    // Reset advanced filters modal state
    setAdvancedFiltersKey(prev => prev + 1)
    
    // Clear all parameters from URL
    router.push('/admin/orders', { scroll: false })
    
    // Show success message
    toast.success("All filters cleared")
  }

  // Advanced filters handlers
  const handleAdvancedFiltersApply = (filters: any) => {
    // Convert advanced filters to API format
    const apiFilters: any = {}
    
    if (filters.carriers.length > 0) {
      apiFilters.carrier_name = filters.carriers.join(',')
    }
    
    if (filters.customers.length > 0) {
      apiFilters.customer = filters.customers.join(',')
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
    
    if (filters.dateRange.from || filters.dateRange.to) {
      if (filters.dateRange.from) apiFilters.date_from = filters.dateRange.from
      if (filters.dateRange.to) apiFilters.date_to = filters.dateRange.to
    }
    
    if (filters.priceRange.min || filters.priceRange.max) {
      if (filters.priceRange.min) apiFilters.min_price = filters.priceRange.min
      if (filters.priceRange.max) apiFilters.max_price = filters.priceRange.max
    }
    
    if (filters.marginRange.min || filters.marginRange.max) {
      if (filters.marginRange.min) apiFilters.min_margin = filters.marginRange.min
      if (filters.marginRange.max) apiFilters.max_margin = filters.marginRange.max
    }
    
    // Count active filters
    const activeFilterCount = Object.keys(apiFilters).length
    
    setAdvancedFilters(apiFilters)
    setCurrentPage(1)
    setShowAdvancedFilters(false)
    
    // Show success message
    if (activeFilterCount > 0) {
      toast.success(`Applied ${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''} successfully`)
    }
  }

  const handleAdvancedFiltersClear = () => {
    setAdvancedFilters(null)
    setShowAdvancedFilters(false)
    clearFilters()
  }

  const handleBulkAction = (action: string) => {
    if (selectedOrders.length === 0) {
      toast.error("Please select orders first")
      return
    }
    if (action === "bulk_delete") {
      setDeleteTargetOrderIds([])
      setDeleteOpen(true)
      return
    }
    toast.info(`Bulk action: ${action} for ${selectedOrders.length} orders`)
  }

  const handleBulkDeleteOrders = async () => {
    const idsToDelete = deleteTargetOrderIds.length > 0 ? deleteTargetOrderIds : selectedOrders
    if (idsToDelete.length === 0) return

    try {
      const response = await fetch("/api/admin/orders/bulk-delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: idsToDelete }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to delete selected orders")
      }

      toast.success(`Soft-deleted ${result.deleted_orders || 0} order(s)`)
      setSelectedOrders((prev) => prev.filter((id) => !idsToDelete.includes(id)))
      setDeleteTargetOrderIds([])
      await loadData()
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("sidebar-counts:refresh"))
      }
    } catch (error) {
      console.error("Error deleting orders:", error)
      toast.error("Failed to delete selected orders")
    }
  }

  const toggleOrderSelection = (orderId: number) => {
    setSelectedOrders((prev) => (prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]))
  }

  const toggleAllOrders = () => {
    setSelectedOrders(selectedOrders.length === filteredOrders.length ? [] : filteredOrders.map((o) => o.id))
  }

  const handleDeleteOrder = (orderId: number) => {
    setDeleteTargetOrderIds([orderId])
    setDeleteOpen(true)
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
      // If all are visible, hide all except Order Details column
      setVisibleColumns({
        orderDetails: true, // Keep Order Details selected by default
        customer: false,
        vehicle: false,
        route: false,
        carrier: false,
        revenue: false,
        margin: false,
        status: false,
        actions: false // Also uncheck Actions column
      })
    } else {
      // If not all are visible, show all
      setVisibleColumns({
        orderDetails: true,
        customer: true,
        vehicle: true,
        route: true,
        carrier: true,
        revenue: true,
        margin: true,
        status: true,
        actions: true
      })
    }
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




  if (loading && orders.length === 0) {
    return (
      <DashboardLayout currentPage="orders">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open)
            if (!open) setDeleteTargetOrderIds([])
          }}
          title={`Delete ${(deleteTargetOrderIds.length || selectedOrders.length)} order(s)?`}
          description="This will soft-delete selected orders and related invoices."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={handleBulkDeleteOrders}
        />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Orders Management
              {quoteParam && (
                <span className="text-lg font-normal text-blue-600 ml-2">
                  - Quote {quoteParam}
                </span>
              )}
              {customerFilter && (
                <span className="text-lg font-normal text-blue-600 ml-2">
                  - Customer: {customerFilter}
                </span>
              )}
               {organizationIdFilter && !isLoadingOrganizationName && organizationName && (
                 <span className="text-xl font-semibold text-blue-600 ml-2">
                   - {organizationName}
                 </span>
               )}
               {organizationIdFilter && isLoadingOrganizationName && (
                 <span className="text-xl font-semibold text-gray-400 ml-2">
                   - Loading...
                 </span>
               )}
            </h1>
            <p className="text-gray-600 mt-1">
               {quoteParam 
                 ? `Showing orders for quote ${quoteParam}`
                 : customerFilter
                 ? `Showing orders for customer: ${customerFilter}`
                 : organizationIdFilter && !isLoadingOrganizationName && organizationName
                 ? `Showing orders for all users in ${organizationName}`
                 : organizationIdFilter && isLoadingOrganizationName
                 ? "Loading organization details..."
                 : organizationIdFilter
                 ? "Loading organization details..."
                 : "Monitor and manage all transport orders"
               }
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            {/* <Button variant="outline" className="bg-transparent" onClick={() => loadData()}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button> */}
            <Link
              href="/admin/quote-request"
              className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Quote
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active Orders</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.active_orders ?? ((stats.pending_orders || 0) + (stats.confirmed_orders || 0) + (stats.in_transit_orders || 0))}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">In progress</p>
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
                    <p className="text-2xl font-bold text-gray-900">{stats.delivered_today || 0}</p>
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
                    <p className="text-sm font-medium text-gray-600">This Month</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.orders_this_month || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">New orders</p>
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
                    <p className="text-sm font-medium text-gray-600">On-Time Delivered Rate</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.on_time_rate != null ? `${stats.on_time_rate}%` : "—"}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{getOnTimeRateLabel(stats.on_time_rate)}</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Shield className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-6">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: stats?.total_orders || 0, icon: Package },
                { key: "pending", label: "Order Received", count: stats?.pending_orders || 0, icon: Clock },
                { key: "confirmed", label: "Awaiting Pickup", count: stats?.confirmed_orders || 0, icon: Clock },
                { key: "in_transit", label: "In Transit", count: stats?.in_transit_orders || 0, icon: Truck },
                { key: "delivered", label: "Delivered", count: stats?.delivered_orders || 0, icon: CheckCircle },
                { key: "cancelled", label: "Cancelled", count: stats?.cancelled_orders || 0, icon: X },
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
                  value={carrierFilter}
                  onChange={(e) => setCarrierFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Carriers</option>
                  {/* Dynamic carrier options would come from backend */}
                </select>

                {(searchTerm || statusFilter !== "all" || quoteParam || carrierFilter !== "all" || customerFilter || organizationIdFilter || advancedFilters) && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || quoteParam || carrierFilter !== "all" || customerFilter || organizationIdFilter || advancedFilters) && (
              <div className="mt-3 text-sm text-gray-600">
                <div>
                  Showing {filteredOrders.length} of {totalOrders} orders
                  {searchTerm && ` matching "${searchTerm}"`}
                  {statusFilter !== "all" && ` with status "${statusFilter}"`}
                  {quoteParam && ` for quote "${quoteParam}"`}
                  {carrierFilter !== "all" && ` with carrier "${carrierFilter}"`}
                  {customerFilter && ` for customer "${customerFilter}"`}
                  {organizationIdFilter && ` for organization`}
                </div>
                {advancedFilters && Object.keys(advancedFilters).length > 0 && (
                  <div className="text-xs text-blue-600 mt-1">
                    Advanced filters applied: {Object.keys(advancedFilters).length} active
                  </div>
                )}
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
                  <Button size="sm" variant="outline" onClick={() => handleBulkStatusUpdate("confirmed")}>
                    Update Status
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    Export Selected
                  </Button>
                  <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleBulkAction("bulk_delete")}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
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
              <span>Orders ({totalOrders})</span>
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
                              { key: 'orderDetails', label: 'Order Details' },
                              { key: 'customer', label: 'Customer' },
                              { key: 'vehicle', label: 'Vehicle' },
                              { key: 'route', label: 'Route' },
                              { key: 'carrier', label: 'Carrier' },
                              { key: 'revenue', label: 'Revenue' },
                              { key: 'margin', label: 'Margin' },
                              { key: 'status', label: 'Status' },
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

                {/* Advanced Filters Button */}
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowAdvancedFilters(true)}
                  className="flex items-center"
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
                <div className="flex flex-col items-center space-y-3">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  <span className="text-sm font-medium text-gray-600">Loading orders...</span>
                </div>
              </div>
            ) : viewMode === "table" ? (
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
                      {visibleColumns.orderDetails && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Order Details
                        </th>
                      )}
                      {visibleColumns.customer && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Customer
                        </th>
                      )}
                      {visibleColumns.vehicle && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[220px]">
                          Vehicle
                        </th>
                      )}
                      {visibleColumns.route && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[260px]">
                          Route
                        </th>
                      )}
                      {visibleColumns.carrier && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Carrier
                        </th>
                      )}
                      {visibleColumns.revenue && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Revenue
                        </th>
                      )}
                      {visibleColumns.margin && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Margin
                        </th>
                      )}
                      {visibleColumns.status && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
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
                    {filteredOrders.map((order) => {
                      const StatusIcon = getStatusIcon(order.status)
                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-gray-50 h-16 ${
                            selectedOrders.includes(order.id) ? "bg-blue-50" : ""
                          }`}
                        >
                          <td className="py-3 px-6">
                            <input
                              type="checkbox"
                              checked={selectedOrders.includes(order.id)}
                              onChange={() => toggleOrderSelection(order.id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          {visibleColumns.orderDetails && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <div className="space-y-0.5">
                                  <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[140px]">
                                    {order.order_id}
                                  </p>
                                  <div className="flex items-center text-xs text-gray-400 leading-tight">
                                    <Calendar className="h-3 w-3 mr-1" />
                                    {formatDate(order.created_at) || "N/A"}
                                  </div>
                                </div>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.customer && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <div className="space-y-0.5">
                                  <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[150px]">
                                    {order.customer?.first_name} {order.customer?.last_name}
                                  </p>
                                  <p className="text-xs text-gray-500 leading-tight truncate max-w-[150px]">
                                    {order.customer?.company}
                                  </p>
                                </div>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.vehicle && (
                            <td className="py-3 px-6 min-w-[220px] align-top">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <div className="space-y-1.5 whitespace-normal break-words">
                                  {(() => {
                                    const vehicle = getOrderVehicle(order)
                                    return vehicle ? (
                                      <>
                                        <p className="text-sm font-semibold text-gray-900 leading-tight whitespace-normal break-words">
                                          {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                                        </p>
                                        <p className="text-sm text-gray-500 leading-tight whitespace-nowrap">
                                          VIN: {vehicle.vin || "N/A"}
                                        </p>
                                      </>
                                    ) : (
                                      <p className="text-sm text-gray-500">No vehicle data</p>
                                    )
                                  })()}
                                </div>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.route && (
                            <td className="py-3 px-6 min-w-[260px] align-top">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center text-sm text-gray-600 leading-tight">
                                    <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span className="whitespace-normal break-words">
                                      {getOrderRouteSummary(order)}
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.carrier && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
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
                              </Link>
                            </td>
                          )}
                          {visibleColumns.revenue && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <p className="text-sm font-medium text-gray-900 leading-tight">
                                  {formatCurrency(order.customerPrice || order.quote?.totalPrice) || "N/A"}
                                </p>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.margin && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                {(() => {
                                  const marginPercent = calculateDisplayMarginPercent(order)
                                  if (marginPercent === null) {
                                    return (
                                      <span className="text-sm font-medium text-gray-500">
                                        —
                                      </span>
                                    )
                                  }
                                  return (
                                    <span className={`text-sm font-medium ${getMarginColor(marginPercent)}`}>
                                      {marginPercent}%
                                    </span>
                                  )
                                })()}
                              </Link>
                            </td>
                          )}
                          {visibleColumns.status && (
                            <td className="py-3 px-6">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="block"
                              >
                                <Badge
                                  className={`status-badge ${getStatusColor(order.status)} text-xs px-2 py-1 whitespace-nowrap`}
                                >
                                  {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace(/_/g, ' ')}
                                </Badge>
                              </Link>
                            </td>
                          )}
                          {visibleColumns.actions && (
                            <td className="py-3 px-6">
                              <div className="flex items-center space-x-1">
                                <Link
                                  href={`/admin/orders/${order.id}`}
                                  className="inline-flex items-center h-8 px-3 text-xs border border-transparent bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors"
                                  title="View Details"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View
                                </Link>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-3 text-xs text-red-600 border-red-200 hover:bg-red-50"
                                  onClick={() => handleDeleteOrder(order.id)}
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3  gap-4">
                  {filteredOrders.map((order) => {
                    const isSelected = selectedOrders.includes(order.id)
                    return (
                                             <div
                         key={order.id}
                         className={`border rounded-lg overflow-hidden transition-all duration-200 border-gray-200 ${
                           isSelected ? "ring-2 ring-blue-500 border-blue-200" : ""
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
                                 href={`/admin/orders/${order.id}`}
                                 className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                               >
                                 {order.order_id}
                               </Link>
                             </div>
                             <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 ${getStatusColor(order.status)} text-xs px-2 py-1`}>
                               {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace(/_/g, ' ')}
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
                                       `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip || ''}`
                                     ) : `${order.quote?.pickupCity || 'N/A'}, ${order.quote?.pickupState || 'N/A'}`}
                                   </div>
                                   <div className="flex items-center mt-1">
                                     <span className="text-gray-400 mr-1">→</span>
                                     <div className="truncate">
                                       {order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                                         `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip || ''}`
                                       ) : `${order.quote?.deliveryCity || 'N/A'}, ${order.quote?.deliveryState || 'N/A'}`}
                                     </div>
                                   </div>
                                   {order.estimated_pickup_date && (
                                     <p className="text-xs text-gray-500 mt-1">Pickup: {formatDate(order.estimated_pickup_date) || "N/A"}</p>
                                   )}
                                 </div>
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
                             </div>
                           </div>

                           {/* Revenue and Margin */}
                           <div className="flex justify-between items-center mb-2">
                             <div>
                               <p className="text-xs text-gray-500">Revenue</p>
                               <p className="text-sm font-semibold text-gray-900">
                                 {formatCurrency(order.customerPrice || order.quote?.totalPrice) || "N/A"}
                               </p>
                             </div>
                             {(() => {
                              const marginPercent = calculateDisplayMarginPercent(order)
                              if (marginPercent === null) {
                                 return (
                                   <div className="text-right">
                                     <p className="text-xs text-gray-500">Margin</p>
                                     <span className="text-sm font-semibold text-gray-500">
                                       —
                                     </span>
                                   </div>
                                 )
                               }
                              return (
                                <div className="text-right">
                                  <p className="text-xs text-gray-500">Margin</p>
                                  <span className={`text-sm font-semibold ${getMarginColor(marginPercent)}`}>
                                    {marginPercent}%
                                  </span>
                                </div>
                              )
                             })()}
                           </div>

                           {/* Action buttons */}
                           <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                             <div className="text-xs text-gray-500 flex items-center gap-1">
                               <Calendar className="h-3 w-3 inline mr-1" />
                               {formatDate(order.created_at) || "N/A"}
                             </div>
                             <div className="flex space-x-1">
                               <Link
                                 href={`/admin/orders/${order.id}`}
                                 className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-7 px-2 text-xs"
                               >
                                 <Eye className="h-3 w-3 mr-1" />
                                 View
                               </Link>
                               <Button
                                 variant="outline"
                                 size="sm"
                                 className="h-7 px-2 text-xs text-red-600 border-red-200 hover:bg-red-50"
                                 onClick={() => handleDeleteOrder(order.id)}
                               >
                                 <Trash2 className="h-3 w-3 mr-1" />
                                 Delete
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

          </CardContent>
        </Card>

         {!loading && filteredOrders.length === 0 && (
           <Card className="card">
             <CardContent className="p-6">
               <div className="text-center py-12">
                 <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                 <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                 <p className="text-gray-500 mb-6">
                   {searchTerm || statusFilter !== "all" || quoteParam || carrierFilter !== "all" || customerFilter || organizationIdFilter
                     ? "Try adjusting your search or filter criteria."
                     : "Orders will appear here as they are created."}
                 </p>
                 {searchTerm || statusFilter !== "all" || quoteParam || carrierFilter !== "all" || customerFilter || organizationIdFilter ? (
                   <Button variant="outline" onClick={clearFilters}>
                     <X className="h-4 w-4 mr-2" />
                     Clear Filters
                   </Button>
                 ) : (
                   <Link
                     href="/admin/quote-request"
                     className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
                   >
                     <Plus className="h-4 w-4 mr-2" />
                     Create New Quote
                   </Link>
                 )}
               </div>
             </CardContent>
           </Card>
         )}

        {/* Pagination */}
        {totalOrders > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalOrders)} of {totalOrders} orders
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
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronLeft className="h-3 w-3" />}
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1 mx-2">
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, Math.ceil(totalOrders / pageSize)) }, (_, i) => {
                      const totalPages = Math.ceil(totalOrders / pageSize)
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
                    
                    {Math.ceil(totalOrders / pageSize) > 5 && currentPage < Math.ceil(totalOrders / pageSize) - 2 && (
                      <>
                        <span className="text-xs text-gray-400 mx-1">...</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(Math.ceil(totalOrders / pageSize))}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {Math.ceil(totalOrders / pageSize)}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === Math.ceil(totalOrders / pageSize) || loading}
                    className="h-8 px-3"
                  >
                    Next
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronRight className="h-3 w-3" />}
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

        {/* Advanced Filters Modal */}
        {(() => {
          const uniqueCarriers = Array.from(new Set(orders.map(o => o.carrier_name).filter((name): name is string => Boolean(name))))
          const uniqueCustomers = Array.from(new Set(orders.map(o => o.customer ? `${o.customer.first_name} ${o.customer.last_name}` : '').filter(Boolean)))
          const uniqueRoutes = Array.from(new Set(orders.map(o => o.quote ? `${o.quote.pickupCity}, ${o.quote.pickupState} → ${o.quote.deliveryCity}, ${o.quote.deliveryState}` : '').filter(Boolean)))
          
           return (
             <AdvancedFiltersOrders
               key={advancedFiltersKey}
               isOpen={showAdvancedFilters}
               onClose={() => setShowAdvancedFilters(false)}
               onApplyFilters={handleAdvancedFiltersApply}
               onClearFilters={handleAdvancedFiltersClear}
               carriers={uniqueCarriers}
               customers={uniqueCustomers}
               routes={uniqueRoutes}
               loading={loading}
             />
           )
        })()}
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

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<OrdersPageFallback />}>
      <AdminOrdersContent />
    </Suspense>
  )
}