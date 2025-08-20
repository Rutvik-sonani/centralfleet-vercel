"use client"

import { useState, useMemo, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import AdminLayout from "@/components/layout/admin-layout"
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
} from "lucide-react"
import { useRouter } from "next/navigation"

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
  last_load_date: string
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

export default function CarriersPage() {
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [totalCarriers, setTotalCarriers] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [equipmentFilter, setEquipmentFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState("all")
  const [performanceFilter, setPerformanceFilter] = useState("all")
  const [preferredFilter, setPreferredFilter] = useState("all")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [sortBy, setSortBy] = useState("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false)
  const [messageCarriers, setMessageCarriers] = useState<string[]>([])
  const [isUsingMockData, setIsUsingMockData] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [allCarriersForStats, setAllCarriersForStats] = useState<Carrier[]>([])
  const router = useRouter()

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
    if (searchTerm.trim()) {
      filters.search = searchTerm.trim()
    }

    return filters
  }

  // Load carriers data with server-side pagination
  useEffect(() => {
    const loadCarriers = async () => {
      try {
        setIsLoading(true)
        
        // Import API client dynamically to avoid SSR issues
        const { CarrierAPI } = await import('@/lib/api/carriers')
        
        // Build filters for current page and settings
        const filters = buildApiFilters()
        const response = await CarrierAPI.getCarriers(filters)
        
        if (response.success) {
          // Calculate real active loads for current page carriers
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(response.carriers)
          setCarriers(carriersWithActiveLoads)
          setTotalCarriers(response.total)
        } else {
          console.error('API returned error:', response.error)
          // Fallback to mock data with calculated active loads
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
          setCarriers(carriersWithActiveLoads)
          setTotalCarriers(carriersData.length)
          setIsUsingMockData(true)
        }
      } catch (error) {
        console.error('Error loading carriers:', error)
        console.warn('Falling back to mock data due to API error')
        // Fallback to mock data with calculated active loads
        const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
        setCarriers(carriersWithActiveLoads)
        setTotalCarriers(carriersData.length)
        setIsUsingMockData(true)
      } finally {
        setIsLoading(false)
      }
    }

    loadCarriers()
  }, [currentPage, pageSize, searchTerm, statusFilter, equipmentFilter, locationFilter, performanceFilter, preferredFilter, sortBy, sortOrder])

  // Load carrier stats (using dedicated stats endpoint)
  useEffect(() => {
    const loadStatsData = async () => {
      try {
        const { CarrierAPI } = await import('@/lib/api/carriers')
        const response = await CarrierAPI.getCarrierStats()
        
        if (response.success) {
          // Convert stats to carrier format for compatibility with existing UI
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
  }, [])

  // Calculate pagination info (server-side pagination)
  const totalPages = Math.ceil(totalCarriers / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, totalCarriers)
  
  // Use carriers directly since they come pre-filtered and paginated from server
  const paginatedCarriers = carriers

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setCurrentPage(1) // Reset to first page when searching
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setEquipmentFilter("all")
    setLocationFilter("all")
    setPerformanceFilter("all")
    setPreferredFilter("all")
    setCurrentPage(1) // Reset to first page when clearing filters
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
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

  const handleBulkAction = (action: string) => {
    if (selectedCarriers.length === 0) {
      alert("Please select carriers first")
      return
    }
    
    switch (action) {
      case "message":
        setMessageCarriers(selectedCarriers)
        setIsMessageModalOpen(true)
        break
      case "export":
        alert(`Exporting ${selectedCarriers.length} carriers...`)
        break
      case "update_status":
        alert(`Updating status for ${selectedCarriers.length} carriers...`)
        break
      case "send_rates_request":
        alert(`Sending rate requests to ${selectedCarriers.length} carriers...`)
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
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => router.push("/admin/carriers/add")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Carrier
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">Active Carriers</p>
                  <p className="text-3xl font-bold text-green-900">
                    {allCarriersForStats.filter(carrier => carrier.status === 'active').length}
                  </p>
                  <p className="text-sm text-green-600 mt-1">Available now</p>
                </div>
                <div className="h-12 w-12 bg-green-200 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-green-700" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-1">Active Loads</p>
                  <p className="text-3xl font-bold text-purple-900">
                    {allCarriersForStats.reduce((total, carrier) => total + (carrier.active_loads || 0), 0)}
                  </p>
                  <p className="text-sm text-purple-600 mt-1">Dispatched & In Transit</p>
                </div>
                <div className="h-12 w-12 bg-purple-200 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-purple-700" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-1">Avg Performance</p>
                  <p className="text-3xl font-bold text-blue-900">91%</p>
                  <p className="text-sm text-blue-600 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-blue-200 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-700" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">On-Time Rate</p>
                  <p className="text-3xl font-bold text-green-900">96%</p>
                  <p className="text-sm text-green-600 mt-1">Excellent</p>
                </div>
                <div className="h-12 w-12 bg-green-200 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-700" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Filters */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
              {[
                { key: "all", label: "All", count: allCarriersForStats.length, icon: Truck },
                { key: "active", label: "Active", count: allCarriersForStats.filter(c => c.status === 'active').length, icon: CheckCircle },
                { key: "inactive", label: "Inactive", count: allCarriersForStats.filter(c => c.status === 'inactive').length, icon: Clock },
                { key: "pending", label: "Pending", count: allCarriersForStats.filter(c => c.status === 'pending').length, icon: AlertTriangle },
                { key: "suspended", label: "Suspended", count: allCarriersForStats.filter(c => c.status === 'suspended').length, icon: X },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStatusFilter(tab.key)
                      setCurrentPage(1)
                    }}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-50 text-blue-700 border-blue-300"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    <Badge variant="secondary" className="ml-1 bg-gray-100 text-gray-600">
                      {tab.count}
                    </Badge>
                  </Button>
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
                        onClick={() => setSearchTerm("")}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Select value={equipmentFilter} onValueChange={(value) => {
                    setEquipmentFilter(value)
                    setCurrentPage(1)
                  }}>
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

                  <Select value={locationFilter} onValueChange={(value) => {
                    setLocationFilter(value)
                    setCurrentPage(1)
                  }}>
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

                  <Button variant="outline" className="flex items-center gap-2">
                    <Filter className="h-4 w-4" />
                    More Filters
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* View Controls and Results */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Carriers <span className="text-gray-500">({totalCarriers})</span>
            </h2>
            
            {/* Selected carriers indicator */}
            {selectedCarriers.length > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  {selectedCarriers.length} selected
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCarriers([])}
                  className="text-xs h-7"
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            {/* Bulk Actions */}
            {selectedCarriers.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction("message")}
                  className="text-xs h-8"
                >
                  <MessageCircle className="h-3 w-3 mr-1" />
                  Message
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction("export")}
                  className="text-xs h-8"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Export
                </Button>
              </div>
            )}
            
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
            
            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("list")}
                className={`h-7 px-3 text-xs rounded-md ${
                  viewMode === "list" 
                    ? "bg-white text-gray-900 shadow-sm" 
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <List className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("grid")}
                className={`h-7 px-3 text-xs rounded-md ${
                  viewMode === "grid" 
                    ? "bg-white text-gray-900 shadow-sm" 
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Grid3X3 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        {/* Carriers Content */}
        {viewMode === "grid" ? (
          /* Grid View - Modern Card Layout */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedCarriers.map((carrier) => (
              <Card key={carrier.id} className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-0">
                  <div className="p-5 space-y-3">
                    {/* Header with checkbox, truck icon, and company info */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedCarriers.includes(carrier.id)}
                        onChange={() => toggleCarrierSelection(carrier.id)}
                        className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex items-center gap-3 flex-1">
                        <div className="h-8 w-8 bg-blue-50 rounded flex items-center justify-center flex-shrink-0">
                          <Truck className="h-4 w-4 text-blue-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-blue-600 text-sm leading-tight cursor-pointer hover:text-blue-700 truncate"
                                onClick={() => router.push(`/admin/carriers/${carrier.id}`)}>
                              {carrier.name}
                            </h3>
                            <Badge className={`text-xs px-2 py-1 rounded-full ${getStatusColor(carrier.status)}`}>
                              {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-500 mb-2">{carrier.dot_number}</p>
                          <div className="flex items-center gap-1">
                            <Star className={`h-3 w-3 ${carrier.rating >= 1 ? "text-yellow-400 fill-current" : "text-gray-300"}`} />
                            <span className="text-sm font-medium text-gray-900">{carrier.rating}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contact Person */}
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <div className="h-2 w-2 bg-purple-500 rounded-full"></div>
                      </div>
                      <span className="text-sm text-gray-900 font-medium truncate">{carrier.contact_info.name}</span>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                      </div>
                      <span className="text-sm text-gray-600 truncate">{carrier.contact_info.email}</span>
                    </div>

                    {/* Performance Score and On-time */}
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <div className="h-2 w-2 bg-orange-500 rounded-full"></div>
                      </div>
                      <span className="text-sm text-gray-600">
                        Score: <span className="font-semibold text-gray-900">{carrier.performance_score}%</span> • 
                        On-time: <span className="font-semibold text-gray-900">{carrier.on_time_rate}%</span>
                      </span>
                    </div>

                    {/* Equipment Types */}
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-gray-600">
                          {carrier.equipment_types.slice(0, 2).join(", ")}
                          {carrier.equipment_types.length > 2 && `, +${carrier.equipment_types.length - 2}`}
                        </span>
                      </div>
                    </div>

                    {/* Coverage Areas */}
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-2 w-2 text-green-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-gray-600">
                          {carrier.coverage_areas.slice(0, 2).join(", ")}
                          {carrier.coverage_areas.length > 2 && ` +${carrier.coverage_areas.length - 2}`}
                        </span>
                      </div>
                    </div>

                    {/* Bottom section with active loads and actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-1">
                        <div className="h-4 w-4 bg-gray-100 rounded flex items-center justify-center flex-shrink-0">
                          <Package className="h-2 w-2 text-gray-500" />
                        </div>
                        <span className="text-xs text-gray-500">Active loads: </span>
                        <span className="text-sm font-semibold text-gray-900">{carrier.active_loads}</span>
                        <span className="text-xs text-gray-500 ml-1">active</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                          className="h-7 px-2 text-xs border-gray-300 hover:bg-gray-50"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hover:bg-gray-100">
                          <MoreHorizontal className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Table View - Modern Table Layout */
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                        <input
                          type="checkbox"
                          checked={selectedCarriers.length === paginatedCarriers.length && paginatedCarriers.length > 0}
                          onChange={toggleAllCarriers}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        CARRIER DETAILS
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        CONTACT
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        PERFORMANCE
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        EQUIPMENT
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        COVERAGE
                      </th>
                      <th className="text-center py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ACTIVE LOADS
                      </th>
                      <th className="text-left py-4 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        STATUS
                      </th>
                      <th className="relative py-4 px-6 w-24">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {paginatedCarriers.map((carrier) => (
                      <tr key={carrier.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6">
                          <input
                            type="checkbox"
                            checked={selectedCarriers.includes(carrier.id)}
                            onChange={() => toggleCarrierSelection(carrier.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                                   onClick={() => router.push(`/admin/carriers/${carrier.id}`)}>
                                  {carrier.name}
                                </p>
                                {carrier.preferred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                              </div>
                              <p className="text-xs text-gray-500 mb-1">{carrier.dot_number}</p>
                              <div className="flex items-center gap-1">
                                <Star className={`h-3 w-3 ${carrier.rating >= 1 ? "text-yellow-400 fill-current" : "text-gray-300"}`} />
                                <span className="text-xs text-gray-600">{carrier.rating}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-2">
                            <p className="text-sm font-medium text-gray-900">{carrier.contact_info.name}</p>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <Phone className="h-3 w-3" />
                              <span>{carrier.contact_info.phone}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[180px]">{carrier.contact_info.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-1">
                            <p className={`text-sm font-semibold ${getPerformanceColor(carrier.performance_score)}`}>
                              {carrier.performance_score}%
                            </p>
                            <p className="text-xs text-gray-500">On-time: {carrier.on_time_rate}%</p>
                            <p className="text-xs text-gray-500">Loads: {carrier.total_loads}</p>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-1">
                            {carrier.equipment_types.slice(0, 2).map((equipment, index) => (
                              <p key={index} className="text-sm text-gray-700">{equipment}</p>
                            ))}
                            {carrier.equipment_types.length > 2 && (
                              <p className="text-xs text-gray-500">+{carrier.equipment_types.length - 2} more</p>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <MapPin className="h-4 w-4 text-green-500 flex-shrink-0" />
                            <span className="max-w-[120px] truncate">
                              {carrier.coverage_areas.slice(0, 2).join(", ")}
                              {carrier.coverage_areas.length > 2 && ` +${carrier.coverage_areas.length - 2}`}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div>
                            <p className="text-lg font-bold text-gray-900">{carrier.active_loads}</p>
                            <p className="text-xs text-gray-500">active</p>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge className={`text-xs px-2 py-1 rounded-full ${getStatusColor(carrier.status)}`}>
                            {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                              className="h-8 px-3 text-xs border-gray-300 hover:bg-gray-50"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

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
      </div>
    </AdminLayout>
  )
}