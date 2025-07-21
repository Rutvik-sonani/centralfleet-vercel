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
      },
      {
        id: "2",
        name: "Sarah Chen",
        title: "Dispatcher",
        email: "dispatch@reliabletransport.com",
        phone: "(416) 555-0125",
        type: "dispatch"
      }
    ],
    rating: 4.8,
    performance_score: 95,
    active_loads: 3,
    equipment_types: ["Open Trailer", "Enclosed Trailer", "Car Carrier"],
    coverage_areas: ["Ontario", "Quebec", "Alberta", "Manitoba"],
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
    equipment_types: ["Open Trailer", "Flatbed", "Step Deck"],
    coverage_areas: ["British Columbia", "Alberta", "Saskatchewan", "Washington"],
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
    equipment_types: ["Open Trailer", "Enclosed Trailer", "Flatbed", "Car Carrier"],
    coverage_areas: ["Nova Scotia", "New Brunswick", "Ontario", "Quebec", "Maine"],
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
    equipment_types: ["Open Trailer", "Enclosed Trailer"],
    coverage_areas: ["Saskatchewan", "Manitoba", "Alberta", "North Dakota"],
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
  },
  {
    id: "CAR-005",
    name: "Metro Auto Logistics",
    dot_number: "DOT567890",
    mc_number: "MC-890123",
    contact_info: {
      name: "Robert Martinez",
      email: "robert@metroautologistics.com",
      phone: "(416) 555-0890",
      address: "890 Industrial Way, Mississauga, ON L5T 2B1",
    },
    contacts: [
      {
        id: "1",
        name: "Robert Martinez",
        title: "General Manager",
        email: "robert@metroautologistics.com",
        phone: "(416) 555-0890",
        type: "primary"
      }
    ],
    rating: 4.7,
    performance_score: 93,
    active_loads: 8,
    equipment_types: ["Car Carrier", "Enclosed Trailer"],
    coverage_areas: ["Ontario", "Quebec", "New York", "Michigan"],
    insurance: {
      liability: "$2,000,000",
      cargo: "$200,000",
      auto: "$1,500,000",
      expiry: "2025-09-30",
    },
    status: "active",
    last_load_date: "2025-01-11",
    total_loads: 198,
    on_time_rate: 96,
    damage_claim_rate: 0.3,
    avg_response_time: 1.2,
    preferred: true,
    verified: true,
    joined_date: "2022-07-22",
    capacity: 20,
    available_capacity: 12,
    specialties: ["Dealership Transport", "Auction Vehicles"],
    certifications: ["DOT Compliant", "Insured", "Bonded"],
    payment_terms: "Net 30",
    credit_score: "A-"
  },
  {
    id: "CAR-006",
    name: "Northern Routes Shipping",
    dot_number: "DOT234567",
    mc_number: "MC-567890",
    contact_info: {
      name: "Emily Foster",
      email: "emily@northernroutes.com",
      phone: "(780) 555-0234",
      address: "234 Transport Plaza, Edmonton, AB T5J 2R7",
    },
    contacts: [
      {
        id: "1",
        name: "Emily Foster",
        title: "Route Coordinator",
        email: "emily@northernroutes.com",
        phone: "(780) 555-0234",
        type: "primary"
      }
    ],
    rating: 4.1,
    performance_score: 79,
    active_loads: 0,
    equipment_types: ["Open Trailer", "Flatbed"],
    coverage_areas: ["Alberta", "Saskatchewan", "British Columbia"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$80,000",
      auto: "$1,000,000",
      expiry: "2025-04-15",
    },
    status: "inactive",
    last_load_date: "2024-12-20",
    total_loads: 45,
    on_time_rate: 88,
    damage_claim_rate: 1.2,
    avg_response_time: 4.5,
    preferred: false,
    verified: false,
    joined_date: "2024-02-10",
    capacity: 6,
    available_capacity: 6,
    specialties: ["Remote Locations", "Winter Transport"],
    certifications: ["DOT Compliant"],
    payment_terms: "Net 60",
    credit_score: "C+"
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
  const [isAddCarrierOpen, setIsAddCarrierOpen] = useState(false)
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false)
  const [messageCarriers, setMessageCarriers] = useState<string[]>([])
  const [isUsingMockData, setIsUsingMockData] = useState(false)
  const router = useRouter()

  // Load carriers data
  useEffect(() => {
    const loadCarriers = async () => {
      try {
        setIsLoading(true)
        
        // Check if API URL is configured
        const apiUrl = process.env.NEXT_PUBLIC_API_URL
        if (!apiUrl) {
          console.warn('NEXT_PUBLIC_API_URL not configured, using mock data')
          setCarriers(carriersData)
          setIsUsingMockData(true)
          return
        }
        
        // Import API client dynamically to avoid SSR issues
        const { CarrierAPI } = await import('@/lib/api/carriers')
        const response = await CarrierAPI.getCarriers()
        
        if (response.success) {
          setCarriers(response.carriers)
        } else {
          console.error('API returned error:', response.error)
          // Fallback to mock data
          setCarriers(carriersData)
          setIsUsingMockData(true)
        }
      } catch (error) {
        console.error('Error loading carriers:', error)
        console.warn('Falling back to mock data due to API error')
        // Fallback to mock data
        setCarriers(carriersData)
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

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setEquipmentFilter("all")
    setLocationFilter("all")
    setPerformanceFilter("all")
    setPreferredFilter("all")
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
    setSelectedCarriers(selectedCarriers.length === filteredAndSortedCarriers.length ? [] : filteredAndSortedCarriers.map((c) => c.id))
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

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(field)
      setSortOrder("asc")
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
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">{carriers.length}</p>
                  <p className="text-xs text-green-600 mt-1">
                    {carriers.filter((c) => c.status === "active").length} active
                  </p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Loads</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.reduce((sum, c) => sum + c.active_loads, 0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {carriers.reduce((sum, c) => sum + c.available_capacity, 0)} available
                  </p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Performance</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.length > 0 ? Math.round(carriers.reduce((sum, c) => sum + (c.performance_score || 0), 0) / carriers.length) : 0}%
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    {carriers.filter((c) => c.performance_score >= 90).length} high performers
                  </p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Preferred Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.filter((c) => c.preferred).length}
                  </p>
                  <p className="text-xs text-yellow-600 mt-1">
                    {Math.round((carriers.filter((c) => c.preferred).length / carriers.length) * 100)}% of total
                  </p>
                </div>
                <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Star className="h-6 w-6 text-yellow-600" />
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
                { key: "all", label: "All", count: carriers.length, icon: Truck },
                {
                  key: "active",
                  label: "Active",
                  count: carriers.filter((c) => c.status === "active").length,
                  icon: CheckCircle,
                },
                {
                  key: "inactive",
                  label: "Inactive",
                  count: carriers.filter((c) => c.status === "inactive").length,
                  icon: Clock,
                },
                {
                  key: "pending",
                  label: "Pending",
                  count: carriers.filter((c) => c.status === "pending").length,
                  icon: AlertTriangle,
                },
                {
                  key: "suspended",
                  label: "Suspended",
                  count: carriers.filter((c) => c.status === "suspended").length,
                  icon: X,
                },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => setStatusFilter(tab.key)}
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
                      <SelectValue placeholder="Equipment Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Equipment</SelectItem>
                      <SelectItem value="Open Trailer">Open Trailer</SelectItem>
                      <SelectItem value="Enclosed Trailer">Enclosed Trailer</SelectItem>
                      <SelectItem value="Flatbed">Flatbed</SelectItem>
                      <SelectItem value="Car Carrier">Car Carrier</SelectItem>
                      <SelectItem value="Step Deck">Step Deck</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Coverage Area" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      <SelectItem value="Ontario">Ontario</SelectItem>
                      <SelectItem value="Quebec">Quebec</SelectItem>
                      <SelectItem value="British Columbia">British Columbia</SelectItem>
                      <SelectItem value="Alberta">Alberta</SelectItem>
                      <SelectItem value="Saskatchewan">Saskatchewan</SelectItem>
                      <SelectItem value="Manitoba">Manitoba</SelectItem>
                      <SelectItem value="Nova Scotia">Nova Scotia</SelectItem>
                      <SelectItem value="New Brunswick">New Brunswick</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={performanceFilter} onValueChange={setPerformanceFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Performance" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Performance</SelectItem>
                      <SelectItem value="high">High (90%+)</SelectItem>
                      <SelectItem value="medium">Medium (80-89%)</SelectItem>
                      <SelectItem value="low">Low (&lt;80%)</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={preferredFilter} onValueChange={setPreferredFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Preferred" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Carriers</SelectItem>
                      <SelectItem value="preferred">Preferred Only</SelectItem>
                      <SelectItem value="standard">Standard Only</SelectItem>
                    </SelectContent>
                  </Select>

                  {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" || performanceFilter !== "all" || preferredFilter !== "all") && (
                    <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                      <X className="h-4 w-4 mr-2" />
                      Clear All
                    </Button>
                  )}
                </div>
              </div>

              {/* Sort Options */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Sort by:</span>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Name</SelectItem>
                      <SelectItem value="rating">Rating</SelectItem>
                      <SelectItem value="performance">Performance</SelectItem>
                      <SelectItem value="loads">Total Loads</SelectItem>
                      <SelectItem value="lastActive">Last Active</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  >
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </Button>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" || performanceFilter !== "all" || preferredFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredAndSortedCarriers.length} of {carriers.length} carriers
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {equipmentFilter !== "all" && ` with "${equipmentFilter}" equipment`}
                {locationFilter !== "all" && ` covering "${locationFilter}"`}
                {performanceFilter !== "all" && ` with ${performanceFilter} performance`}
                {preferredFilter !== "all" && ` (${preferredFilter} only)`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedCarriers.length > 0 && (
          <Card className="card bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedCarriers.length} carrier{selectedCarriers.length !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("message")}>
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("send_rates_request")}>
                    Request Rates
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("update_status")}>
                    Update Status
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedCarriers([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Carriers Table */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Carriers ({filteredAndSortedCarriers.length})</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Advanced Filters
                </Button>
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={() => router.push("/admin/carriers/add")}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Carrier
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={selectedCarriers.length === filteredAndSortedCarriers.length && filteredAndSortedCarriers.length > 0}
                        onChange={toggleAllCarriers}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700" onClick={() => handleSort("name")}>
                      <div className="flex items-center gap-1">
                        Carrier Details
                        {sortBy === "name" && <ChevronDown className={`h-3 w-3 ${sortOrder === "desc" ? "rotate-180" : ""}`} />}
                      </div>
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact Info
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700" onClick={() => handleSort("performance")}>
                      <div className="flex items-center gap-1">
                        Performance
                        {sortBy === "performance" && <ChevronDown className={`h-3 w-3 ${sortOrder === "desc" ? "rotate-180" : ""}`} />}
                      </div>
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Equipment & Coverage
                    </th>
                    <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700" onClick={() => handleSort("loads")}>
                      <div className="flex items-center gap-1">
                        Activity
                        {sortBy === "loads" && <ChevronDown className={`h-3 w-3 ${sortOrder === "desc" ? "rotate-180" : ""}`} />}
                      </div>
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
                  {filteredAndSortedCarriers.map((carrier) => (
                    <tr
                      key={carrier.id}
                      className={`hover:bg-gray-50 h-16 ${selectedCarriers.includes(carrier.id) ? "bg-blue-50" : ""}`}
                    >
                      <td className="py-3 px-6">
                        <input
                          type="checkbox"
                          checked={selectedCarriers.includes(carrier.id)}
                          onChange={() => toggleCarrierSelection(carrier.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <p
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[160px]"
                              onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                            >
                              {carrier.name}
                            </p>
                            <div className="flex items-center space-x-1">
                              {carrier.preferred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                              {carrier.verified && <Shield className="h-4 w-4 text-green-500" />}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <p className="text-xs text-gray-500">{carrier.dot_number}</p>
                            <span className="text-xs text-gray-400">•</span>
                            <p className="text-xs text-gray-500">{carrier.mc_number}</p>
                          </div>
                          <div className="flex items-center space-x-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < Math.floor(carrier.rating) ? "text-yellow-400 fill-current" : "text-gray-300"
                                }`}
                              />
                            ))}
                            <span className="text-xs text-gray-500 ml-1">{carrier.rating || 0}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[140px]">
                            {carrier.contact_info.name}
                          </p>
                          <div className="flex items-center space-x-1 text-xs text-gray-500">
                            <Phone className="h-3 w-3" />
                            <a href={`tel:${carrier.contact_info.phone}`} className="hover:text-blue-600 truncate max-w-[100px]">
                              {carrier.contact_info.phone}
                            </a>
                          </div>
                          <div className="flex items-center space-x-1 text-xs text-gray-500">
                            <Mail className="h-3 w-3" />
                            <a href={`mailto:${carrier.contact_info.email}`} className="hover:text-blue-600 truncate max-w-[100px]">
                              {carrier.contact_info.email}
                            </a>
                          </div>
                          {carrier.contacts.length > 1 && (
                            <p className="text-xs text-gray-400">+{carrier.contacts.length - 1} more contacts</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <p className={`text-sm font-medium ${getPerformanceColor(carrier.performance_score || 0)}`}>
                              {carrier.performance_score || 0}%
                            </p>
                            <Activity className={`h-3 w-3 ${getPerformanceColor(carrier.performance_score || 0)}`} />
                          </div>
                          <p className="text-xs text-gray-500">On-time: {carrier.on_time_rate || 0}%</p>
                          <p className="text-xs text-gray-500">Damage: {carrier.damage_claim_rate || 0}%</p>
                          <p className="text-xs text-gray-500">Avg response: {carrier.avg_response_time || 0}h</p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-2">
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-1">Equipment</p>
                            <div className="flex flex-wrap gap-1">
                              {(carrier.equipment_types && carrier.equipment_types.length > 0) 
                                ? carrier.equipment_types.slice(0, 2).map((equipment, index) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {equipment.split(" ")[0]}
                                    </Badge>
                                  ))
                                : <span className="text-xs text-gray-400">None specified</span>
                              }
                              {(carrier.equipment_types && carrier.equipment_types.length > 2) && (
                                <Badge variant="outline" className="text-xs">
                                  +{carrier.equipment_types.length - 2}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-1">Coverage</p>
                            <div className="flex items-center text-xs text-gray-600">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate max-w-[120px]">
                                {(carrier.coverage_areas && carrier.coverage_areas.length > 0) 
                                  ? carrier.coverage_areas.slice(0, 2).join(", ") + 
                                    (carrier.coverage_areas.length > 2 ? ` +${carrier.coverage_areas.length - 2}` : "")
                                  : "No areas specified"
                                }
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">{carrier.active_loads || 0}</p>
                            <span className="text-xs text-gray-500">active</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-gray-600">{carrier.available_capacity || 0}</p>
                            <span className="text-xs text-gray-500">available</span>
                          </div>
                          <p className="text-xs text-gray-500">{carrier.total_loads || 0} total loads</p>
                          <p className="text-xs text-gray-400">
                            Last: {carrier.last_load_date ? new Date(carrier.last_load_date).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-6">
                        <Badge
                          className={`status-badge ${getStatusColor(carrier.status)} text-xs px-2 py-1 whitespace-nowrap`}
                        >
                          {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                        </Badge>
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/admin/carriers/${carrier.id}`)}
                            title="View Details"
                            className="h-8 px-3 text-xs"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setMessageCarriers([carrier.id])
                              setIsMessageModalOpen(true)
                            }}
                            title="Send Message"
                            className="h-8 w-8 p-0"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="More Actions">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {isLoading && (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading carriers...</p>
              </div>
            )}

            {!isLoading && filteredAndSortedCarriers.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Truck className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No carriers found</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Carriers will appear here as they are added to your network."}
                </p>
                {searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" || performanceFilter !== "all" || preferredFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => router.push("/admin/carriers/add")}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Carrier
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Carrier Modal */}
        <Dialog open={isAddCarrierOpen} onOpenChange={setIsAddCarrierOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Carrier</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="carrierName">Company Name</Label>
                  <Input id="carrierName" placeholder="Enter company name" />
                </div>
                <div>
                  <Label htmlFor="dotNumber">DOT Number</Label>
                  <Input id="dotNumber" placeholder="DOT123456" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="mcNumber">MC Number</Label>
                  <Input id="mcNumber" placeholder="MC-123456" />
                </div>
                <div>
                  <Label htmlFor="contactName">Primary Contact</Label>
                  <Input id="contactName" placeholder="Contact name" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" placeholder="(555) 123-4567" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="contact@company.com" />
                </div>
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input id="address" placeholder="123 Street Name, City, Province" />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsAddCarrierOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  setIsAddCarrierOpen(false)
                  router.push("/admin/carriers/add")
                }}>
                  Add Carrier
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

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