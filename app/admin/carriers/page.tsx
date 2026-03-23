"use client"

import { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import AdminLayout from "@/components/layout/admin-layout"
import { ConfirmActionDialog } from "@/components/modals/confirm-action-dialog"
import { useToast } from "@/hooks/use-toast"
import {
  Search,
  Filter,
  Plus,
  MapPin,
  Star,
  Eye,
  Truck,
  X,
  Phone,
  Mail,
  Package,
  MoreHorizontal,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  MessageCircle,
  FileText,
  Download,
  Upload,
  Edit,
  RefreshCw,
  ChevronDown,
  Calendar,
  Shield,
  Activity,
  DollarSign,
  Grid3X3,
  List,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Table,
  Trash2 
} from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"

// Carrier interface
interface Carrier {
  id: string
  name: string
  dot_number: string
  mc_number: string
  contact_info: {
    name: string
    email: string
    phone: string
    address: string
  }
  contacts: Contact[]
  rating: number
  performance_score: number
  active_loads: number
  equipment_types: string[]
  coverage_areas: string[]
  insurance: {
    liability: string
    cargo: string
    auto: string
    expiry: string
  }
  status: "active" | "inactive" | "pending" | "suspended"
  last_load_date?: string
  total_loads: number
  on_time_rate: number
  damage_claim_rate: number
  avg_response_time: number
  preferred: boolean
  verified: boolean
  joined_date: string
  capacity: number
  available_capacity: number
  specialties: string[]
  certifications: string[]
  payment_terms: string
  credit_score: string
  notes?: string
}

interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  mobile?: string
  type: "primary" | "dispatch" | "accounting" | "emergency"
  notes?: string
}

// Sample carriers data with enhanced information
const carriersData: Carrier[] = [
  {
    id: "CAR-001",
    name: "Reliable Transport Co.",
    dot_number: "DOT123456",
    mc_number: "MC-789012",
    contact_info: {
      name: "Mike Johnson",
      email: "mike@reliabletransport.com",
      phone: "(416) 555-0123",
      address: "123 Transport Ave, Toronto, ON M5V 3A8",
    },
    contacts: [
      {
        id: "1",
        name: "Mike Johnson",
        title: "Operations Manager",
        email: "mike@reliabletransport.com",
        phone: "(416) 555-0123",
        mobile: "(416) 555-0124",
        type: "primary",
        notes: "Primary contact for all shipments"
      }
    ],
    rating: 4.8,
    performance_score: 95,
    active_loads: 3,
    equipment_types: ["Open Trailer", "Enclosed Trailer"],
    coverage_areas: ["Ontario", "Quebec", "+1"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$100,000",
      auto: "$1,000,000",
      expiry: "2025-12-31",
    },
    status: "active",
    last_load_date: "2025-01-10",
    total_loads: 156,
    on_time_rate: 98,
    damage_claim_rate: 0.2,
    avg_response_time: 1.5,
    preferred: true,
    verified: true,
    joined_date: "2022-03-15",
    capacity: 15,
    available_capacity: 12,
    specialties: ["Luxury Vehicles", "Classic Cars"],
    certifications: ["DOT Compliant", "Insured", "Bonded"],
    payment_terms: "Net 30",
    credit_score: "A+",
    notes: "Excellent track record with luxury vehicle transport"
  },
  {
    id: "CAR-002",
    name: "Express Logistics",
    dot_number: "DOT789012",
    mc_number: "MC-456789",
    contact_info: {
      name: "Sarah Wilson",
      email: "sarah@expresslogistics.com",
      phone: "(604) 555-0456",
      address: "456 Logistics Blvd, Vancouver, BC V6B 1A1",
    },
    contacts: [
      {
        id: "1",
        name: "Sarah Wilson",
        title: "Fleet Manager",
        email: "sarah@expresslogistics.com",
        phone: "(604) 555-0456",
        type: "primary"
      }
    ],
    rating: 4.6,
    performance_score: 88,
    active_loads: 5,
    equipment_types: ["Open Trailer", "Flatbed"],
    coverage_areas: ["British Columbia", "Alberta", "+1"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$100,000",
      auto: "$1,000,000",
      expiry: "2025-08-15",
    },
    status: "active",
    last_load_date: "2025-01-08",
    total_loads: 89,
    on_time_rate: 94,
    damage_claim_rate: 0.5,
    avg_response_time: 2.1,
    preferred: false,
    verified: true,
    joined_date: "2023-01-20",
    capacity: 10,
    available_capacity: 5,
    specialties: ["Heavy Machinery", "Construction Equipment"],
    certifications: ["DOT Compliant", "Insured"],
    payment_terms: "Net 15",
    credit_score: "B+"
  },
  {
    id: "CAR-003",
    name: "Coast to Coast Transport",
    dot_number: "DOT345678",
    mc_number: "MC-234567",
    contact_info: {
      name: "David Chen",
      email: "david@coasttocoast.com",
      phone: "(902) 555-0789",
      address: "789 Highway Dr, Halifax, NS B3J 3R4",
    },
    contacts: [
      {
        id: "1",
        name: "David Chen",
        title: "Owner/Operator",
        email: "david@coasttocoast.com",
        phone: "(902) 555-0789",
        type: "primary"
      }
    ],
    rating: 4.9,
    performance_score: 97,
    active_loads: 2,
    equipment_types: ["Open Trailer", "Enclosed Trailer", "+1"],
    coverage_areas: ["Nova Scotia", "New Brunswick", "+2"],
    insurance: {
      liability: "$2,000,000",
      cargo: "$150,000",
      auto: "$1,500,000",
      expiry: "2025-11-20",
    },
    status: "active",
    last_load_date: "2025-01-12",
    total_loads: 234,
    on_time_rate: 99,
    damage_claim_rate: 0.1,
    avg_response_time: 0.8,
    preferred: true,
    verified: true,
    joined_date: "2021-08-10",
    capacity: 8,
    available_capacity: 6,
    specialties: ["Cross-Border", "Maritime Routes"],
    certifications: ["DOT Compliant", "Insured", "Bonded", "FAST Approved"],
    payment_terms: "Net 30",
    credit_score: "A"
  },
  {
    id: "CAR-004",
    name: "Prairie Haulers Inc.",
    dot_number: "DOT901234",
    mc_number: "MC-345678",
    contact_info: {
      name: "Lisa Thompson",
      email: "lisa@prairiehaulers.com",
      phone: "(306) 555-0321",
      address: "321 Prairie Rd, Saskatoon, SK S7K 3J5",
    },
    contacts: [
      {
        id: "1",
        name: "Lisa Thompson",
        title: "Operations Coordinator",
        email: "lisa@prairiehaulers.com",
        phone: "(306) 555-0321",
        type: "primary"
      }
    ],
    rating: 4.2,
    performance_score: 82,
    active_loads: 1,
    equipment_types: ["Open Trailer"],
    coverage_areas: ["Saskatchewan", "Manitoba", "+1"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$75,000",
      auto: "$1,000,000",
      expiry: "2025-06-30",
    },
    status: "active",
    last_load_date: "2025-01-05",
    total_loads: 67,
    on_time_rate: 91,
    damage_claim_rate: 0.8,
    avg_response_time: 3.2,
    preferred: false,
    verified: true,
    joined_date: "2023-11-05",
    capacity: 5,
    available_capacity: 4,
    specialties: ["Agricultural Equipment", "Farm Vehicles"],
    certifications: ["DOT Compliant", "Insured"],
    payment_terms: "Net 45",
    credit_score: "B"
  }
]

function CarriersPageContent() {
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [totalCarriers, setTotalCarriers] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState(() => searchParams?.get("search") ?? "")
  /** Debounced value used for API/URL - avoids request per keystroke and prevents count flicker */
  const [searchApplied, setSearchApplied] = useState(() => searchParams?.get("search") ?? "")
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [statusFilter, setStatusFilter] = useState(() => searchParams?.get("status") ?? "all")
  const [equipmentFilter, setEquipmentFilter] = useState(() => searchParams?.get("equipment") ?? "all")
  const [locationFilter, setLocationFilter] = useState(() => searchParams?.get("location") ?? "all")
  const [performanceFilter, setPerformanceFilter] = useState(() => searchParams?.get("performance") ?? "all")
  const [preferredFilter, setPreferredFilter] = useState(() => searchParams?.get("preferred") ?? "all")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteIds, setDeleteIds] = useState<string[]>([])
  const [sortBy, setSortBy] = useState("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [viewMode, setViewMode] = useState<"grid" | "list">("list")
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false)
  const [messageCarriers, setMessageCarriers] = useState<string[]>([])
  const [isUsingMockData, setIsUsingMockData] = useState(false)
  const [currentPage, setCurrentPage] = useState(() => {
    const p = searchParams?.get("page")
    return p ? Math.max(1, parseInt(p, 10)) : 1
  })
  const [pageSize, setPageSize] = useState(12)
  const [allCarriersForStats, setAllCarriersForStats] = useState<Carrier[]>([])
  const [showColumnCustomizer, setShowColumnCustomizer] = useState(false)
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    carrierInfo: true,
    contact: true,
    rating: true,
    performance: true,
    activeLoads: true,
    equipment: true,
    coverage: true,
    status: true,
    actions: true
  })

  const updateUrlParams = useCallback((params: { search?: string | null; status?: string | null; equipment?: string | null; location?: string | null; performance?: string | null; preferred?: string | null; page?: number }) => {
    const next = new URLSearchParams(searchParams?.toString() ?? "")
    if (params.search !== undefined) {
      if (params.search == null || params.search === "") next.delete("search")
      else next.set("search", params.search)
    }
    if (params.status !== undefined) {
      if (params.status == null || params.status === "all") next.delete("status")
      else next.set("status", params.status)
    }
    if (params.equipment !== undefined) {
      if (params.equipment == null || params.equipment === "all") next.delete("equipment")
      else next.set("equipment", params.equipment)
    }
    if (params.location !== undefined) {
      if (params.location == null || params.location === "all") next.delete("location")
      else next.set("location", params.location)
    }
    if (params.performance !== undefined) {
      if (params.performance == null || params.performance === "all") next.delete("performance")
      else next.set("performance", params.performance)
    }
    if (params.preferred !== undefined) {
      if (params.preferred == null || params.preferred === "all") next.delete("preferred")
      else next.set("preferred", params.preferred)
    }
    if (params.page !== undefined) {
      if (params.page <= 1) next.delete("page")
      else next.set("page", String(params.page))
    }
    const q = next.toString()
    router.push(`/admin/carriers${q ? `?${q}` : ""}`, { scroll: false })
  }, [router, searchParams])

  // Function to calculate active loads for carriers based on dispatched and in-transit orders
  const calculateActiveLoadsForCarriers = async (carriersList: Carrier[]) => {
    try {
      // Import orders API
      const { getAllOrders } = await import('@/lib/api/orders')
      
      // Fetch all dispatched and in-transit orders
      const [dispatchedOrders, inTransitOrders] = await Promise.all([
        getAllOrders({ status: 'dispatched', limit: 1000 }),
        getAllOrders({ status: 'in_transit', limit: 1000 })
      ])
      
      // Combine all active orders
      const allActiveOrders = [...dispatchedOrders.orders, ...inTransitOrders.orders]
      
      // Calculate active loads for each carrier
      const carriersWithActiveLoads = carriersList.map(carrier => {
        // Count orders assigned to this carrier
        const carrierActiveLoads = allActiveOrders.filter(order => 
          order.carrier_name === carrier.name || 
          (order.carrier_name && order.carrier_name.toLowerCase().includes(carrier.name.toLowerCase()))
        ).length
        
        return {
          ...carrier,
          active_loads: carrierActiveLoads
        }
      })
      
      return carriersWithActiveLoads
    } catch (error) {
      console.error('Error calculating active loads:', error)
      // Return carriers with existing active_loads if calculation fails
      return carriersList
    }
  }

  // Build API filters based on current state
  const buildApiFilters = () => {
    const filters: any = {
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
      sort_by: sortBy === "performance" ? "performance_score" : 
               sortBy === "loads" ? "total_loads" : 
               sortBy === "lastActive" ? "last_load_date" : 
               sortBy,
      sort_order: sortOrder
    }

    if (statusFilter !== "all") {
      filters.status = statusFilter
    }
    if (equipmentFilter !== "all") {
      filters.equipment_type = equipmentFilter
    }
    if (locationFilter !== "all") {
      filters.coverage_area = locationFilter
    }
    if (performanceFilter !== "all") {
      filters.performance_level = performanceFilter
    }
    if (preferredFilter !== "all") {
      filters.preferred = preferredFilter === "preferred"
    }
    if (searchApplied.trim()) {
      filters.search = searchApplied.trim()
    }

    return filters
  }

  // Debounce search: update searchApplied and URL after user stops typing (avoids count flicker)
  const SEARCH_DEBOUNCE_MS = 400
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current)
      searchDebounceRef.current = null
    }
    if (searchTerm === searchApplied) return
    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null
      setSearchApplied(searchTerm)
      updateUrlParams({ search: searchTerm || null, page: 1 })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    }
  }, [searchTerm])

  // Load carriers data with server-side pagination. Uses searchApplied so only one request after typing stops.
  useEffect(() => {
    let cancelled = false

    const loadCarriers = async () => {
      try {
        setIsLoading(true)

        // Import API client dynamically to avoid SSR issues
        const { CarrierAPI } = await import('@/lib/api/carriers')

        // Build filters for current page and settings (uses searchApplied)
        const filters = buildApiFilters()
        const response = await CarrierAPI.getCarriers(filters)

        if (cancelled) return
        if (response.success) {
          // Calculate real active loads for current page carriers
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(response.carriers)
          if (cancelled) return
          setCarriers(carriersWithActiveLoads)
          setTotalCarriers(response.total)
        } else {
          console.error('API returned error:', response.error)
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
          if (cancelled) return
          setCarriers(carriersWithActiveLoads)
          setTotalCarriers(carriersData.length)
          setIsUsingMockData(true)
        }
      } catch (error) {
        if (cancelled) return
        console.error('Error loading carriers:', error)
        console.warn('Falling back to mock data due to API error')
        const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
        if (cancelled) return
        setCarriers(carriersWithActiveLoads)
        setTotalCarriers(carriersData.length)
        setIsUsingMockData(true)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    loadCarriers()
    return () => {
      cancelled = true
    }
  }, [currentPage, pageSize, searchApplied, statusFilter, equipmentFilter, locationFilter, performanceFilter, preferredFilter, sortBy, sortOrder])

  // Load carrier stats with same filters as list so status tab counts match current search/equipment/location
  useEffect(() => {
    const loadStatsData = async () => {
      try {
        const { CarrierAPI } = await import('@/lib/api/carriers')
        const statsFilters: Record<string, string | number | boolean | undefined> = {}
        if (searchApplied.trim()) statsFilters.search = searchApplied.trim()
        if (equipmentFilter !== "all") statsFilters.equipment_type = equipmentFilter
        if (locationFilter !== "all") statsFilters.coverage_area = locationFilter
        if (performanceFilter !== "all") statsFilters.performance_level = performanceFilter
        if (preferredFilter !== "all") statsFilters.preferred = preferredFilter === "preferred"
        const response = await CarrierAPI.getCarrierStats(statsFilters)

        if (response.success) {
          const statsAsCarriers = [
            ...Array(response.stats.active_carriers).fill({ status: 'active' }),
            ...Array(response.stats.inactive_carriers).fill({ status: 'inactive' }),
            ...Array(response.stats.pending_carriers).fill({ status: 'pending' }),
            ...Array(response.stats.suspended_carriers).fill({ status: 'suspended' })
          ]
          setAllCarriersForStats(statsAsCarriers)
        } else {
          setAllCarriersForStats(carriersData)
        }
      } catch (error) {
        console.error('Error loading stats data:', error)
        setAllCarriersForStats(carriersData)
      }
    }

    loadStatsData()
  }, [searchApplied, equipmentFilter, locationFilter, performanceFilter, preferredFilter])

  // Calculate pagination info (server-side pagination)
  const totalPages = Math.ceil(totalCarriers / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, totalCarriers)
  
  // Use carriers directly since they come pre-filtered and paginated from server
  const paginatedCarriers = carriers

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setCurrentPage(1)
    // URL and API update after debounce in useEffect
  }

  const clearFilters = () => {
    setSearchTerm("")
    setSearchApplied("")
    setStatusFilter("all")
    setEquipmentFilter("all")
    setLocationFilter("all")
    setPerformanceFilter("all")
    setPreferredFilter("all")
    setCurrentPage(1)
    router.push("/admin/carriers", { scroll: false })
  }

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value)
    setCurrentPage(1)
    updateUrlParams({ status: value === "all" ? null : value, page: 1 })
  }

  const handleEquipmentFilterChange = (value: string) => {
    setEquipmentFilter(value)
    setCurrentPage(1)
    updateUrlParams({ equipment: value === "all" ? null : value, page: 1 })
  }

  const handleLocationFilterChange = (value: string) => {
    setLocationFilter(value)
    setCurrentPage(1)
    updateUrlParams({ location: value === "all" ? null : value, page: 1 })
  }

  const handlePerformanceFilterChange = (value: string) => {
    setPerformanceFilter(value)
    setCurrentPage(1)
    updateUrlParams({ performance: value === "all" ? null : value, page: 1 })
  }

  const handlePreferredFilterChange = (value: string) => {
    setPreferredFilter(value)
    setCurrentPage(1)
    updateUrlParams({ preferred: value === "all" ? null : value, page: 1 })
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    updateUrlParams({ page })
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1) // Reset to first page when changing page size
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

  const getPerformanceColor = (score: number) => {
    if (score >= 95) return "text-green-600"
    if (score >= 85) return "text-blue-600"
    if (score >= 75) return "text-orange-600"
    return "text-red-600"
  }

  const toggleCarrierSelection = (carrierId: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(carrierId) ? prev.filter((id) => id !== carrierId) : [...prev, carrierId],
    )
  }

  const toggleAllCarriers = () => {
    setSelectedCarriers(selectedCarriers.length === paginatedCarriers.length ? [] : paginatedCarriers.map((c) => c.id))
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
      // If all are visible, hide all except Carrier Info column
      setVisibleColumns({
        carrierInfo: true, // Keep Carrier Info selected by default
        contact: false,
        rating: false,
        performance: false,
        activeLoads: false,
        equipment: false,
        coverage: false,
        status: false,
        actions: false // Also uncheck Actions column
      })
    } else {
      // If not all are visible, show all
      setVisibleColumns({
        carrierInfo: true,
        contact: true,
        rating: true,
        performance: true,
        activeLoads: true,
        equipment: true,
        coverage: true,
        status: true,
        actions: true
      })
    }
  }

  const handleBulkAction = (action: string) => {
    if (selectedCarriers.length === 0) {
      alert("Please select carriers first")
      return
    }
    
    switch (action) {
      case "send_message":
        setMessageCarriers(selectedCarriers)
        setIsMessageModalOpen(true)
        break
      case "export":
        alert(`Exporting ${selectedCarriers.length} carriers...`)
        break
      case "delete":
        setDeleteIds(selectedCarriers)
        setDeleteDialogOpen(true)
        break
      case "update_status":
        alert(`Updating status for ${selectedCarriers.length} carriers...`)
        break
      default:
        alert(`Bulk action: ${action} for ${selectedCarriers.length} carriers`)
    }
  }

  const sendMessage = () => {
    alert(`Message sent to ${messageCarriers.length} carriers`)
    setIsMessageModalOpen(false)
    setMessageCarriers([])
    setSelectedCarriers([])
  }

  return (
    <AdminLayout currentPage="carriers">
      <div className="space-y-6">
        <ConfirmActionDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={`Delete ${deleteIds.length} carrier(s)?`}
          description="This will soft-delete (hide) the selected carriers and all their rates."
          confirmLabel="Delete"
          loadingLabel="Deleting..."
          confirmVariantClassName="bg-red-600 hover:bg-red-700"
          onConfirm={async () => {
            const ids = deleteIds
            if (ids.length === 0) return
            const res = await fetch("/api/admin/carriers/bulk-delete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ids }),
            })
            const data = await res.json()
            if (!res.ok || !data.success) {
              toast({ title: "Delete failed", description: data?.error || "Failed to delete carriers", variant: "destructive" })
              return
            }
            toast({ title: "Deleted", description: `${data.deleted_carriers ?? ids.length} carrier(s) deleted.` })
            setSelectedCarriers([])
            setDeleteIds([])
            await fetchCarriers()
          }}
        />
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Carrier Directory</h1>
            <p className="text-gray-600 mt-1">Manage your carrier network and relationships</p>
            {isUsingMockData && (
              <div className="mt-2 flex items-center gap-2 text-sm text-orange-600 bg-orange-50 px-3 py-1 rounded-md">
                <AlertTriangle className="h-4 w-4" />
                <span>Using demo data - API connection not configured</span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline"
              onClick={() => router.push("/admin/quote-request")}
            >
              <FileText className="h-4 w-4 mr-2" />
              New Quote
            </Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => router.push("/admin/carriers/add")}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Carrier
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allCarriersForStats.filter(carrier => carrier.status === 'active').length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Available now</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </div>
          </div>
          
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Loads</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allCarriersForStats.reduce((total, carrier) => total + (carrier.active_loads || 0), 0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">In progress</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </div>
          </div>
          
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Performance</p>
                  <p className="text-2xl font-bold text-gray-900">91%</p>
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </div>
          </div>
          
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-gray-900">96%</p>
                  <p className="text-xs text-gray-500 mt-1">Excellent</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Filters */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: allCarriersForStats.length, icon: Truck },
                { key: "active", label: "Active", count: allCarriersForStats.filter(c => c.status === 'active').length, icon: CheckCircle },
                { key: "inactive", label: "Inactive", count: allCarriersForStats.filter(c => c.status === 'inactive').length, icon: Clock },
                { key: "pending", label: "Pending", count: allCarriersForStats.filter(c => c.status === 'pending').length, icon: AlertTriangle },
                { key: "suspended", label: "Suspended", count: allCarriersForStats.filter(c => c.status === 'suspended').length, icon: X },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.key}
                    onClick={() => handleStatusFilterChange(tab.key)}
                    className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:text-accent-foreground border h-9 rounded-md px-3 flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 ml-1">
                      {tab.count}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Search and Filters */}
            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search by name, DOT number, contact, equipment, or location..."
                      value={searchTerm}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="pl-10 pr-10"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => handleSearch("")}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Select value={equipmentFilter} onValueChange={handleEquipmentFilterChange}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="All Equipment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Equipment</SelectItem>
                      <SelectItem value="Open Trailer">Open Trailer</SelectItem>
                      <SelectItem value="Enclosed Trailer">Enclosed Trailer</SelectItem>
                      <SelectItem value="Flatbed">Flatbed</SelectItem>
                      <SelectItem value="Car Carrier">Car Carrier</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={locationFilter} onValueChange={handleLocationFilterChange}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="All Locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      <SelectItem value="Ontario">Ontario</SelectItem>
                      <SelectItem value="Quebec">Quebec</SelectItem>
                      <SelectItem value="British Columbia">British Columbia</SelectItem>
                      <SelectItem value="Alberta">Alberta</SelectItem>
                    </SelectContent>
                  </Select>

                  {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" || performanceFilter !== "all" || preferredFilter !== "all") && (
                    <Button variant="outline" onClick={clearFilters} className="flex items-center gap-2">
                      <X className="h-4 w-4" />
                      Clear Filters
                    </Button>
                  )}

                  <Button variant="outline" className="flex items-center gap-2">
                    <Filter className="h-4 w-4" />
                    More Filters
                  </Button>
                </div>
              </div>
              {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" || performanceFilter !== "all" || preferredFilter !== "all") && (
                <p className="text-sm text-gray-600">
                  Showing {totalCarriers} carrier{totalCarriers !== 1 ? "s" : ""}
                  {searchTerm && ` matching "${searchTerm}"`}
                  {statusFilter !== "all" && ` · status: ${statusFilter}`}
                  {equipmentFilter !== "all" && ` · equipment: ${equipmentFilter}`}
                  {locationFilter !== "all" && ` · location: ${locationFilter}`}
                  {performanceFilter !== "all" && ` · performance: ${performanceFilter}`}
                  {preferredFilter !== "all" && ` · preferred: ${preferredFilter}`}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Selected Carriers Actions */}
        {selectedCarriers.length > 0 && (
          <div className="rounded-lg border text-card-foreground shadow-2xs card bg-blue-50 border-blue-200">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">{selectedCarriers.length} carriers selected</span>
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => handleBulkAction("send_message")}
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </button>
                  <button 
                    onClick={() => handleBulkAction("export")}
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                  >
                    <Download className="h-4 w-4" />
                    Export
                  </button>
                  <button 
                    onClick={() => handleBulkAction("delete")}
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-red-200 bg-white hover:bg-red-50 text-red-700 h-9 rounded-md px-3"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                  <button 
                    onClick={() => setSelectedCarriers([])}
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
                  >
                    <X className="h-4 w-4" />
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Carriers Content */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
          <div className="flex flex-col space-y-1.5 p-6">
            <h3 className="text-2xl font-semibold leading-none tracking-tight flex items-center justify-between">
              <span>Carriers ({totalCarriers})</span>
              <div className="flex items-center gap-2">
                
                    {/* Sort */}
            <Select value={sortBy} onValueChange={(value) => {
              setSortBy(value)
              setCurrentPage(1)
            }}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <ArrowUpDown className="h-3 w-3 mr-2" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="rating">Rating</SelectItem>
                <SelectItem value="performance">Performance</SelectItem>
                <SelectItem value="loads">Total Loads</SelectItem>
                <SelectItem value="lastActive">Last Active</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Customize Table Button - only show in list view */}
            {viewMode === "list" && (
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
                          { key: 'carrierInfo', label: 'Carrier Details' },
                          { key: 'contact', label: 'Contact' },
                          { key: 'rating', label: 'Rating' },
                          { key: 'performance', label: 'Performance' },
                          { key: 'activeLoads', label: 'Active Loads' },
                          { key: 'equipment', label: 'Equipment' },
                          { key: 'coverage', label: 'Coverage' },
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
            
                <div className="flex items-center border border-gray-300 rounded-md">
                  <button 
                    onClick={() => setViewMode("list")}
                    className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-9 rounded-md px-3 rounded-r-none ${
                      viewMode === "list" 
                        ? "bg-blue-600 text-white" 
                        : "bg-transparent hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => setViewMode("grid")}
                    className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 rounded-l-none ${
                      viewMode === "grid" 
                        ? "bg-blue-600 text-white" 
                        : "bg-transparent"
                    }`}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </h3>
          </div>

          <div className="p-0">
            {isLoading ? (
              /* Loading State */
              <div className="p-6">
                <div className="flex items-center justify-center py-12">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="text-sm text-gray-500">Loading carriers...</p>
                  </div>
                </div>
              </div>
            ) : viewMode === "grid" ? (
              /* Grid View - Modern Card Layout */
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {paginatedCarriers.map((carrier) => (
                    <div key={carrier.id} className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200">
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedCarriers.includes(carrier.id)}
                              onChange={() => toggleCarrierSelection(carrier.id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                            />
                            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                              <Truck className="h-3 w-3 text-blue-600" />
                            </div>
                            <h3 className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer" onClick={() => router.push(`/admin/carriers/${carrier.id}`)}>
                              {carrier.name}
                            </h3>
                          </div>
                          <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 status-badge ${getStatusColor(carrier.status)} text-xs px-2 py-1`}>
                            {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                          </div>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-sm text-gray-500">{carrier.dot_number}</p>
                          <div className="flex items-center space-x-1">
                            <Star className="h-3 w-3 text-yellow-400 fill-current" />
                            <span className="text-sm text-gray-700">{carrier.rating}</span>
                          </div>
                        </div>
                        <div className="mb-2"></div>
                        <div className="flex items-start mb-2">
                          <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                            <Phone className="h-3 w-3 text-purple-600" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-700">{carrier.contact_info.name}</p>
                          </div>
                        </div>
                        <div className="flex items-start mb-2">
                          <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                            <Mail className="h-3 w-3 text-green-600" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-700">{carrier.contact_info.email}</p>
                          </div>
                        </div>
                        <div className="flex items-start mb-2">
                          <div className="w-5 h-5 bg-orange-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                            <TrendingUp className="h-3 w-3 text-orange-600" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-700">Score: {carrier.performance_score}% • On-time: {carrier.on_time_rate}%</p>
                          </div>
                        </div>
                        <div className="flex items-start mb-2">
                          <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                            <Truck className="h-3 w-3 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-700">
                              {carrier.equipment_types.slice(0, 2).join(", ")}
                              {carrier.equipment_types.length > 2 && `, +${carrier.equipment_types.length - 2}`}
                            </p>
                          </div>
                        </div>
                        <div className="mb-2"></div>
                        <div className="flex items-start mb-2">
                          <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                            <MapPin className="h-3 w-3 text-green-600" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-700">
                              {carrier.coverage_areas.slice(0, 2).join(", ")}
                              {carrier.coverage_areas.length > 2 && ` +${carrier.coverage_areas.length - 2}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                          <div className="text-xs text-gray-500">
                            <Calendar className="h-3 w-3 inline mr-1" />
                            Active loads: {carrier.active_loads}
                          </div>
                          <div className="flex space-x-1">
                            <button
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                              className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-7 px-2 text-xs"
                              title="View Details"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </button>
                            {/* <button className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground rounded-md h-7 w-7 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </button> */}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Table View - Modern Table Layout */
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedCarriers.length === paginatedCarriers.length && paginatedCarriers.length > 0}
                          onChange={toggleAllCarriers}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      {visibleColumns.carrierInfo && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Carrier Details</th>
                      )}
                      {visibleColumns.contact && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      )}
                      {visibleColumns.performance && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                      )}
                      {visibleColumns.equipment && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Equipment</th>
                      )}
                      {visibleColumns.coverage && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Coverage</th>
                      )}
                      {visibleColumns.activeLoads && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Active Loads</th>
                      )}
                      {visibleColumns.status && (
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      )}
                      {visibleColumns.actions && (
                        <th className="relative py-3 px-6">
                          <span className="sr-only">Actions</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {paginatedCarriers.map((carrier) => (
                      <tr key={carrier.id} className="hover:bg-gray-50 h-16">
                        <td className="py-3 px-6">
                          <input
                            type="checkbox"
                            checked={selectedCarriers.includes(carrier.id)}
                            onChange={() => toggleCarrierSelection(carrier.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        {visibleColumns.carrierInfo && (
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <div className="flex items-center space-x-2">
                                <p className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[160px]" onClick={() => router.push(`/admin/carriers/${carrier.id}`)}>
                                  {carrier.name}
                                </p>
                              </div>
                              <p className="text-xs text-gray-500 leading-tight">{carrier.dot_number}</p>
                              <div className="flex items-center space-x-1">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <Star 
                                    key={i} 
                                    className={`h-3 w-3 ${i < Math.floor(carrier.rating) ? "text-yellow-400 fill-current" : "text-gray-300"}`} 
                                  />
                                ))}
                                <span className="text-xs text-gray-500 ml-1">{carrier.rating}</span>
                              </div>
                            </div>
                          </td>
                        )}
                        {visibleColumns.contact && (
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[120px]">{carrier.contact_info.name}</p>
                              <div className="flex items-center space-x-1 text-xs text-gray-500">
                                <Phone className="h-3 w-3" />
                                <span className="truncate max-w-[100px]">{carrier.contact_info.phone}</span>
                              </div>
                              <div className="flex items-center space-x-1 text-xs text-gray-500">
                                <Mail className="h-3 w-3" />
                                <span className="truncate max-w-[100px]">{carrier.contact_info.email}</span>
                              </div>
                            </div>
                          </td>
                        )}
                        {visibleColumns.performance && (
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className={`text-sm font-medium ${getPerformanceColor(carrier.performance_score)}`}>
                                {carrier.performance_score}%
                              </p>
                              <p className="text-xs text-gray-500">On-time: {carrier.on_time_rate}%</p>
                              <p className="text-xs text-gray-500">Loads: {carrier.total_loads}</p>
                            </div>
                          </td>
                        )}
                        {visibleColumns.equipment && (
                          <td className="py-3 px-6">
                            <div className="space-y-1">
                              {carrier.equipment_types.slice(0, 2).map((equipment, index) => (
                                <div key={index} className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs mr-1">
                                  {equipment}
                                </div>
                              ))}
                              {carrier.equipment_types.length > 2 && (
                                <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs">
                                  +{carrier.equipment_types.length - 2}
                                </div>
                              )}
                            </div>
                          </td>
                        )}
                        {visibleColumns.coverage && (
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <div className="flex items-center text-sm text-gray-600 leading-tight">
                                <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                <span className="truncate max-w-[120px]">
                                  {carrier.coverage_areas.slice(0, 2).join(", ")}
                                  {carrier.coverage_areas.length > 2 && ` +${carrier.coverage_areas.length - 2}`}
                                </span>
                              </div>
                            </div>
                          </td>
                        )}
                        {visibleColumns.activeLoads && (
                          <td className="py-3 px-6">
                            <div className="text-center">
                              <p className="text-sm font-medium text-gray-900">{carrier.active_loads}</p>
                              <p className="text-xs text-gray-500">active</p>
                            </div>
                          </td>
                        )}
                        {visibleColumns.status && (
                          <td className="py-3 px-6">
                            <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 status-badge ${getStatusColor(carrier.status)} text-xs px-2 py-1 whitespace-nowrap`}>
                              {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                            </div>
                          </td>
                        )}
                        {visibleColumns.actions && (
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                                className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-8 px-3 text-xs"
                                title="View Details"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </button>
                              {/* <button className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground rounded-md h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </button> */}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Pagination */}
        {totalCarriers > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {startIndex + 1} to {Math.min(endIndex, totalCarriers)} of {totalCarriers} carriers
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={pageSize.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="12">12</SelectItem>
                        <SelectItem value="24">24</SelectItem>
                        <SelectItem value="48">48</SelectItem>
                        <SelectItem value="96">96</SelectItem>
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
                    disabled={currentPage === 1}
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
                    disabled={currentPage === totalPages}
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

        {/* Message Modal */}
        <Dialog open={isMessageModalOpen} onOpenChange={setIsMessageModalOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Send Message to Carriers</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="messageSubject">Subject</Label>
                <Input id="messageSubject" placeholder="Message subject" />
              </div>
              <div>
                <Label htmlFor="messageContent">Message</Label>
                <Textarea 
                  id="messageContent" 
                  placeholder="Type your message here..." 
                  rows={4}
                />
              </div>
              <div className="text-sm text-gray-600">
                This message will be sent to {messageCarriers.length} carrier{messageCarriers.length !== 1 ? "s" : ""}.
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsMessageModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={sendMessage}>
                  Send Message
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Backdrop for Column Customizer */}
        {showColumnCustomizer && (
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setShowColumnCustomizer(false)}
          />
        )}
      </div>
    </AdminLayout>
  )
}

export default function CarriersPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="text-gray-500">Loading carriers...</div></div>}>
      <CarriersPageContent />
    </Suspense>
  )
}