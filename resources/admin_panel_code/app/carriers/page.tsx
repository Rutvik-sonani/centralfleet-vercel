"use client"

import { useState, useMemo, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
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
  Grid3X3,
  List,
  Calendar,
} from "lucide-react"
import { useRouter } from "next/navigation"

// Carrier interface
interface Carrier {
  id: string
  name: string
  dot_number: string
  contact_info: {
    name: string
    email: string
    phone: string
    address: string
  }
  rating: number
  performance_score: number
  active_loads: number
  equipment_types: string[]
  coverage_areas: string[]
  insurance: {
    liability: string
    cargo: string
    expiry: string
  }
  status: "active" | "inactive" | "pending" | "suspended"
  last_load_date: string
  total_loads: number
  on_time_rate: number
  preferred: boolean
}

// Sample carriers data
const carriersData: Carrier[] = [
  {
    id: "CAR-001",
    name: "Reliable Transport Co.",
    dot_number: "DOT123456",
    contact_info: {
      name: "Mike Johnson",
      email: "mike@reliabletransport.com",
      phone: "(416) 555-0123",
      address: "123 Transport Ave, Toronto, ON",
    },
    rating: 4.8,
    performance_score: 95,
    active_loads: 3,
    equipment_types: ["Open Trailer", "Enclosed Trailer"],
    coverage_areas: ["Ontario", "Quebec", "Alberta"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$100,000",
      expiry: "2025-12-31",
    },
    status: "active",
    last_load_date: "2025-01-10",
    total_loads: 156,
    on_time_rate: 98,
    preferred: true,
  },
  {
    id: "CAR-002",
    name: "Express Logistics",
    dot_number: "DOT789012",
    contact_info: {
      name: "Sarah Wilson",
      email: "sarah@expresslogistics.com",
      phone: "(604) 555-0456",
      address: "456 Logistics Blvd, Vancouver, BC",
    },
    rating: 4.6,
    performance_score: 88,
    active_loads: 5,
    equipment_types: ["Open Trailer", "Flatbed"],
    coverage_areas: ["British Columbia", "Alberta", "Saskatchewan"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$100,000",
      expiry: "2025-08-15",
    },
    status: "active",
    last_load_date: "2025-01-08",
    total_loads: 89,
    on_time_rate: 94,
    preferred: false,
  },
  {
    id: "CAR-003",
    name: "Coast to Coast Transport",
    dot_number: "DOT345678",
    contact_info: {
      name: "David Chen",
      email: "david@coasttocoast.com",
      phone: "(902) 555-0789",
      address: "789 Highway Dr, Halifax, NS",
    },
    rating: 4.9,
    performance_score: 97,
    active_loads: 2,
    equipment_types: ["Open Trailer", "Enclosed Trailer", "Flatbed"],
    coverage_areas: ["Nova Scotia", "New Brunswick", "Ontario", "Quebec"],
    insurance: {
      liability: "$2,000,000",
      cargo: "$150,000",
      expiry: "2025-11-20",
    },
    status: "active",
    last_load_date: "2025-01-12",
    total_loads: 234,
    on_time_rate: 99,
    preferred: true,
  },
  {
    id: "CAR-004",
    name: "Prairie Haulers Inc.",
    dot_number: "DOT901234",
    contact_info: {
      name: "Lisa Thompson",
      email: "lisa@prairiehaulers.com",
      phone: "(306) 555-0321",
      address: "321 Prairie Rd, Saskatoon, SK",
    },
    rating: 4.2,
    performance_score: 82,
    active_loads: 1,
    equipment_types: ["Open Trailer"],
    coverage_areas: ["Saskatchewan", "Manitoba", "Alberta"],
    insurance: {
      liability: "$1,000,000",
      cargo: "$75,000",
      expiry: "2025-06-30",
    },
    status: "active",
    last_load_date: "2025-01-05",
    total_loads: 67,
    on_time_rate: 91,
    preferred: false,
  },
]

export default function CarriersPage() {
  const [carriers] = useState<Carrier[]>(carriersData)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [equipmentFilter, setEquipmentFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState("all")
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"table" | "cards">("table")
  const router = useRouter()

  const filteredCarriers = useMemo(() => {
    let filtered = carriers

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter((carrier) => {
        const searchableText = [
          carrier.name,
          carrier.dot_number,
          carrier.contact_info.name,
          carrier.contact_info.email,
          carrier.contact_info.phone,
          ...carrier.equipment_types,
          ...carrier.coverage_areas,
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

    return filtered
  }, [searchTerm, statusFilter, equipmentFilter, locationFilter, carriers])

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setEquipmentFilter("all")
    setLocationFilter("all")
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
    setSelectedCarriers(selectedCarriers.length === filteredCarriers.length ? [] : filteredCarriers.map((c) => c.id))
  }

  const handleBulkAction = (action: string) => {
    if (selectedCarriers.length === 0) {
      alert("Please select carriers first")
      return
    }
    alert(`Bulk action: ${action} for ${selectedCarriers.length} carriers`)
  }

  const handleAddCarrier = () => {
    router.push("/carriers/new")
  }

  // Auto-switch to cards on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode("cards")
      }
    }

    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return (
    <DashboardLayout currentPage="carriers">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Carrier Directory</h1>
            <p className="text-gray-600 mt-1">Manage your carrier network and relationships</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddCarrier}>
            <Plus className="h-4 w-4 mr-2" />
            Add Carrier
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.filter((c) => c.status === "active").length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Available now</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-green-600" />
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
                  <p className="text-xs text-gray-500 mt-1">In progress</p>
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
                    {Math.round(carriers.reduce((sum, c) => sum + c.performance_score, 0) / carriers.length)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">This month</p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round(carriers.reduce((sum, c) => sum + c.on_time_rate, 0) / carriers.length)}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Excellent</p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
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

              <div className="flex gap-2">
                <select
                  value={equipmentFilter}
                  onChange={(e) => setEquipmentFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Equipment</option>
                  <option value="Open Trailer">Open Trailer</option>
                  <option value="Enclosed Trailer">Enclosed Trailer</option>
                  <option value="Flatbed">Flatbed</option>
                </select>

                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Locations</option>
                  <option value="Ontario">Ontario</option>
                  <option value="Quebec">Quebec</option>
                  <option value="British Columbia">British Columbia</option>
                  <option value="Alberta">Alberta</option>
                  <option value="Saskatchewan">Saskatchewan</option>
                  <option value="Manitoba">Manitoba</option>
                  <option value="Nova Scotia">Nova Scotia</option>
                  <option value="New Brunswick">New Brunswick</option>
                </select>

                {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredCarriers.length} of {carriers.length} carriers
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {equipmentFilter !== "all" && ` with "${equipmentFilter}" equipment`}
                {locationFilter !== "all" && ` covering "${locationFilter}"`}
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
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("send_rates_request")}>
                    Request Rates
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("update_status")}>
                    Update Status
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulkAction("export")}>
                    Export Selected
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedCarriers([])}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Carriers Table/Cards */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Carriers ({filteredCarriers.length})</span>
              <div className="flex items-center gap-2">
                {/* View Toggle */}
                <div className="flex items-center border border-gray-300 rounded-md">
                  <Button
                    variant={viewMode === "table" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className={`rounded-r-none ${viewMode === "table" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "cards" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("cards")}
                    className={`rounded-l-none ${viewMode === "cards" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid3X3 className="h-4 w-4" />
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
                          checked={selectedCarriers.length === filteredCarriers.length && filteredCarriers.length > 0}
                          onChange={toggleAllCarriers}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Carrier Details
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Performance
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Equipment
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Coverage
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Active Loads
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
                    {filteredCarriers.map((carrier) => (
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
                          <div className="space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <p
                                className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer leading-tight truncate max-w-[160px]"
                                onClick={() => router.push(`/carriers/${carrier.id}`)}
                              >
                                {carrier.name}
                              </p>
                              {carrier.preferred && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                            </div>
                            <p className="text-xs text-gray-500 leading-tight">{carrier.dot_number}</p>
                            <div className="flex items-center space-x-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${
                                    i < Math.floor(carrier.rating) ? "text-yellow-400 fill-current" : "text-gray-300"
                                  }`}
                                />
                              ))}
                              <span className="text-xs text-gray-500 ml-1">{carrier.rating}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[120px]">
                              {carrier.contact_info.name}
                            </p>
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
                            <p className={`text-sm font-medium ${getPerformanceColor(carrier.performance_score)}`}>
                              {carrier.performance_score}%
                            </p>
                            <p className="text-xs text-gray-500">On-time: {carrier.on_time_rate}%</p>
                            <p className="text-xs text-gray-500">Loads: {carrier.total_loads}</p>
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <div className="space-y-1">
                            {carrier.equipment_types.slice(0, 2).map((equipment, index) => (
                              <Badge key={index} variant="secondary" className="text-xs mr-1">
                                {equipment}
                              </Badge>
                            ))}
                            {carrier.equipment_types.length > 2 && (
                              <Badge variant="secondary" className="text-xs">
                                +{carrier.equipment_types.length - 2}
                              </Badge>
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
                              onClick={() => router.push(`/carriers/${carrier.id}`)}
                              title="View Details"
                              className="h-8 px-3 text-xs"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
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
                  {filteredCarriers.map((carrier) => {
                    const isSelected = selectedCarriers.includes(carrier.id)
                    return (
                      <div
                        key={carrier.id}
                        className={`border rounded-lg overflow-hidden transition-all duration-200 ${
                          isSelected ? "ring-2 ring-blue-500 border-blue-200" : "border-gray-200"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header with carrier name and status badge */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleCarrierSelection(carrier.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                              />
                              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                                <Truck className="h-3 w-3 text-blue-600" />
                              </div>
                              <h3
                                className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                onClick={() => router.push(`/carriers/${carrier.id}`)}
                              >
                                {carrier.name}
                              </h3>
                            </div>
                            <Badge className={`${getStatusColor(carrier.status)} text-xs px-2 py-1`}>
                              {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                            </Badge>
                          </div>

                          {/* DOT number and rating */}
                          <div className="flex justify-between items-center mb-2">
                            <p className="text-sm text-gray-500">{carrier.dot_number}</p>
                            <div className="flex items-center space-x-1">
                              <Star className="h-3 w-3 text-yellow-400 fill-current" />
                              <span className="text-sm text-gray-700">{carrier.rating}</span>
                            </div>
                          </div>

                          {/* Empty spacer line */}
                          <div className="mb-2"></div>

                          {/* Contact info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Phone className="h-3 w-3 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">{carrier.contact_info.name}</p>
                            </div>
                          </div>

                          {/* Email info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Mail className="h-3 w-3 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">{carrier.contact_info.email}</p>
                            </div>
                          </div>

                          {/* Performance info */}
                          <div className="flex items-start mb-2">
                            <div className="w-5 h-5 bg-orange-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <TrendingUp className="h-3 w-3 text-orange-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-700">
                                Score: {carrier.performance_score}% • On-time: {carrier.on_time_rate}%
                              </p>
                            </div>
                          </div>

                          {/* Equipment info */}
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

                          {/* Empty spacer line */}
                          <div className="mb-2"></div>

                          {/* Coverage areas */}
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

                          {/* Active loads */}
                          <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                            <div className="text-xs text-gray-500">
                              <Calendar className="h-3 w-3 inline mr-1" />
                              Active loads: {carrier.active_loads}
                            </div>
                            <div className="flex space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/carriers/${carrier.id}`)}
                                className="h-7 px-2 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                <MoreHorizontal className="h-4 w-4" />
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

            {filteredCarriers.length === 0 && (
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
                {searchTerm || statusFilter !== "all" || equipmentFilter !== "all" || locationFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddCarrier}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Carrier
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
