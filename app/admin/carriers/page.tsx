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
  ChevronsLeft,
  ChevronsRight,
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
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12
  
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

  // Load carriers data
  useEffect(() => {
    const loadCarriers = async () => {
      try {
        setIsLoading(true)
        
        // Check if API URL is configured
        
        // Import API client dynamically to avoid SSR issues
        const { CarrierAPI } = await import('@/lib/api/carriers')
        const response = await CarrierAPI.getCarriers()
        
        if (response.success) {
          // Calculate real active loads for each carrier
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(response.carriers)
          setCarriers(carriersWithActiveLoads)
        } else {
          console.error('API returned error:', response.error)
          // Fallback to mock data with calculated active loads
          const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
          setCarriers(carriersWithActiveLoads)
          setIsUsingMockData(true)
        }
      } catch (error) {
        console.error('Error loading carriers:', error)
        console.warn('Falling back to mock data due to API error')
        // Fallback to mock data with calculated active loads
        const carriersWithActiveLoads = await calculateActiveLoadsForCarriers(carriersData)
        setCarriers(carriersWithActiveLoads)
        setIsUsingMockData(true)
      } finally {
        setIsLoading(false)
      }
    }

    loadCarriers()
  }, [])

  const filteredAndSortedCarriers = useMemo(() => {
    let filtered = carriers

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((carrier) => {
        const searchableText = [
          carrier.name,
          carrier.dot_number,
          carrier.mc_number,
          carrier.contact_info.name,
          carrier.contact_info.email,
          carrier.contact_info.phone,
          ...carrier.equipment_types,
          ...carrier.coverage_areas,
          ...carrier.specialties,
        ]
          .join(" ")
          .toLowerCase()

        return searchableText.includes(searchLower)
      })
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((carrier) => carrier.status === statusFilter)
    }

    // Apply equipment filter
    if (equipmentFilter !== "all") {
      filtered = filtered.filter((carrier) => carrier.equipment_types.includes(equipmentFilter))
    }

    // Apply location filter
    if (locationFilter !== "all") {
      filtered = filtered.filter((carrier) => carrier.coverage_areas.includes(locationFilter))
    }

    // Apply performance filter
    if (performanceFilter !== "all") {
      if (performanceFilter === "high") {
        filtered = filtered.filter((carrier) => carrier.performance_score >= 90)
      } else if (performanceFilter === "medium") {
        filtered = filtered.filter((carrier) => carrier.performance_score >= 80 && carrier.performance_score < 90)
      } else if (performanceFilter === "low") {
        filtered = filtered.filter((carrier) => carrier.performance_score < 80)
      }
    }

    // Apply preferred filter
    if (preferredFilter !== "all") {
      filtered = filtered.filter((carrier) => 
        preferredFilter === "preferred" ? carrier.preferred : !carrier.preferred
      )
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any, bValue: any
      
      switch (sortBy) {
        case "name":
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case "rating":
          aValue = a.rating
          bValue = b.rating
          break
        case "performance":
          aValue = a.performance_score
          bValue = b.performance_score
          break
        case "loads":
          aValue = a.total_loads
          bValue = b.total_loads
          break
        case "lastActive":
          aValue = new Date(a.last_load_date)
          bValue = new Date(b.last_load_date)
          break
        default:
          return 0
      }
      
      if (sortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })

    return filtered
  }, [searchTerm, statusFilter, equipmentFilter, locationFilter, performanceFilter, preferredFilter, sortBy, sortOrder, carriers])

  // Pagination calculations
  const totalPages = Math.ceil(filteredAndSortedCarriers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const displayedCarriers = filteredAndSortedCarriers.slice(startIndex, endIndex)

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
    setSelectedCarriers(selectedCarriers.length === displayedCarriers.length ? [] : displayedCarriers.map((c) => c.id))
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.filter(carrier => carrier.status === 'active').length}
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
                    {carriers.reduce((total, carrier) => total + (carrier.active_loads || 0), 0)}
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
                { key: "all", label: "All", count: carriers.length, icon: Truck },
                { key: "active", label: "Active", count: carriers.filter(c => c.status === 'active').length, icon: CheckCircle },
                { key: "inactive", label: "Inactive", count: carriers.filter(c => c.status === 'inactive').length, icon: Clock },
                { key: "pending", label: "Pending", count: carriers.filter(c => c.status === 'pending').length, icon: AlertTriangle },
                { key: "suspended", label: "Suspended", count: carriers.filter(c => c.status === 'suspended').length, icon: X },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key)}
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
                        onClick={() => setSearchTerm("")}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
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

                  <Select value={locationFilter} onValueChange={setLocationFilter}>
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

        {/* Selection Action Bar */}
        {selectedCarriers.length > 0 && (
          <div className="rounded-lg border text-card-foreground shadow-2xs card bg-blue-50 border-blue-200">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedCarriers.length} carrier{selectedCarriers.length !== 1 ? 's' : ''} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                    onClick={() => setSelectedCarriers([])}
                  >
                    Clear
                  </button>
                  <button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                    onClick={() => handleBulkAction("message")}
                  >
                    Message
                  </button>
                  <button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
                    onClick={() => handleBulkAction("export")}
                  >
                    Export Selected
                  </button>
                  <button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
                    onClick={() => setSelectedCarriers([])}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}



        {/* Carriers Content */}
        {viewMode === "grid" ? (
          /* Grid View - New Card Layout */
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="flex flex-col space-y-1.5 p-6">
              <h3 className="text-2xl font-semibold leading-none tracking-tight flex items-center justify-between">
                <span>Carriers ({filteredAndSortedCarriers.length})</span>
                <div className="flex items-center gap-2">
                  {/* Sort Dropdown */}
                  <Select value={sortBy} onValueChange={setSortBy}>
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
                  
                  {/* View Toggle Buttons */}
                  <div className="flex items-center border border-gray-300 rounded-md">
                    <button 
                      className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 rounded-r-none ${
                        viewMode === "list" ? "bg-blue-600 text-white" : "bg-transparent"
                      }`}
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button 
                      className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 rounded-l-none ${
                        viewMode === "grid" ? "bg-blue-600 text-white" : "bg-transparent"
                      }`}
                      onClick={() => setViewMode("grid")}
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </h3>
            </div>
            <div className="p-0">
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {displayedCarriers.map((carrier) => (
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
                            <h3 
                              className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                            >
                              {carrier.name}
                            </h3>
                          </div>
                          <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 text-xs px-2 py-1 ${getStatusColor(carrier.status)}`}>
                            {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                          </div>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-sm text-gray-500">{carrier.dot_number}</p>
                          <div className="flex items-center space-x-1">
                            <Star className={`h-3 w-3 ${carrier.rating >= 1 ? "text-yellow-400 fill-current" : "text-gray-300"}`} />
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
                              className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-7 px-2 text-xs"
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </button>
                            <button className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground rounded-md h-7 w-7 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* List View - New Table Layout */
          <div className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
            <div className="flex flex-col space-y-1.5 p-6">
              <h3 className="text-2xl font-semibold leading-none tracking-tight flex items-center justify-between">
                <span>Carriers ({filteredAndSortedCarriers.length})</span>
                <div className="flex items-center gap-2">
                  {/* Sort Dropdown */}
                  <Select value={sortBy} onValueChange={setSortBy}>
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
                  
                  {/* View Toggle Buttons */}
                  <div className="flex items-center border border-gray-300 rounded-md">
                    <button 
                      className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-9 rounded-md px-3 rounded-r-none ${
                        viewMode === "list" ? "bg-blue-600 text-white" : "bg-transparent"
                      }`}
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button 
                      className={`ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 rounded-l-none ${
                        viewMode === "grid" ? "bg-blue-600 text-white" : "bg-transparent"
                      }`}
                      onClick={() => setViewMode("grid")}
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </h3>
            </div>
            <div className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input 
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                          type="checkbox"
                          checked={selectedCarriers.length === displayedCarriers.length && displayedCarriers.length > 0}
                          onChange={toggleAllCarriers}
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Carrier Details</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Equipment</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Coverage</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Active Loads</th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="relative py-3 px-6">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {displayedCarriers.map((carrier) => (
                      <tr key={carrier.id} className="hover:bg-gray-50 h-16">
                        <td className="py-3 px-6">
                          <input 
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                            type="checkbox"
                            checked={selectedCarriers.includes(carrier.id)}
                            onChange={() => toggleCarrierSelection(carrier.id)}
                          />
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <p 
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[160px]"
                                onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                              >
                                {carrier.name}
                              </p>
                              {carrier.preferred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                            </div>
                            <p className="text-xs text-gray-500 leading-tight">{carrier.dot_number}</p>
                            <div className="flex items-center space-x-1">
                              {[...Array(5)].map((_, index) => (
                                <Star 
                                  key={index} 
                                  className={`h-3 w-3 ${index < Math.floor(carrier.rating) ? "text-yellow-400 fill-current" : "text-gray-300"}`} 
                                />
                              ))}
                              <span className="text-xs text-gray-500 ml-1">{carrier.rating}</span>
                            </div>
                          </div>
                        </td>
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
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className={`text-sm font-medium ${getPerformanceColor(carrier.performance_score)}`}>{carrier.performance_score}%</p>
                            <p className="text-xs text-gray-500">On-time: {carrier.on_time_rate}%</p>
                            <p className="text-xs text-gray-500">Loads: {carrier.total_loads}</p>
                          </div>
                        </td>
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
                        <td className="py-3 px-6">
                          <div className="text-center">
                            <p className="text-sm font-medium text-gray-900">{carrier.active_loads}</p>
                            <p className="text-xs text-gray-500">active</p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent hover:bg-primary/80 status-badge text-xs px-2 py-1 whitespace-nowrap ${getStatusColor(carrier.status)}`}>
                            {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="flex items-center space-x-1">
                            <button 
                              className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border rounded-md h-8 px-3 text-xs" 
                              title="View Details"
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </button>
                            <button className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground rounded-md h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <Card className="card">
            <CardContent className="p-3 md:p-4">
              <div className="flex flex-col space-y-3 md:flex-row md:items-center md:justify-between md:space-y-0">
                <div className="text-xs md:text-sm text-gray-700 text-center md:text-left">
                  Showing {startIndex + 1} to {Math.min(endIndex, filteredAndSortedCarriers.length)} of {filteredAndSortedCarriers.length} results
                </div>
                
                <div className="flex items-center justify-center space-x-1 md:space-x-2">
                  {/* First Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronsLeft className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Previous Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronLeft className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Page Numbers - Responsive */}
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(window.innerWidth > 640 ? 5 : 3, totalPages) }, (_, i) => {
                      let pageNumber;
                      const maxPages = window.innerWidth > 640 ? 5 : 3;
                      
                      if (totalPages <= maxPages) {
                        pageNumber = i + 1;
                      } else if (currentPage <= Math.floor(maxPages/2) + 1) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - Math.floor(maxPages/2)) {
                        pageNumber = totalPages - maxPages + 1 + i;
                      } else {
                        pageNumber = currentPage - Math.floor(maxPages/2) + i;
                      }
                      
                      return (
                        <Button
                          key={pageNumber}
                          variant={currentPage === pageNumber ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNumber)}
                          className="min-w-[32px] md:min-w-[40px] text-xs md:text-sm"
                        >
                          {pageNumber}
                        </Button>
                      );
                    })}
                  </div>
                  
                  {/* Next Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronRight className="h-3 w-3 md:h-4 md:w-4" />
                  </Button>
                  
                  {/* Last Page */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 md:p-2"
                  >
                    <ChevronsRight className="h-3 w-3 md:h-4 md:w-4" />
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