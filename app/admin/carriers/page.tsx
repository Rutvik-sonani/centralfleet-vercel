"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import AdminLayout from "@/components/layout/admin-layout"
import {
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Plus,
  RefreshCw,
  Mail,
  Phone,
  Building,
  Calendar,
  Truck,
  Star,
  MapPin,
  DollarSign,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Users,
  Shield,
} from "lucide-react"

interface Carrier {
  id: number
  company_name: string
  contact_name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  zip: string
  license_number: string
  insurance_policy: string
  dot_number?: string
  mc_number?: string
  status: 'active' | 'inactive' | 'suspended' | 'pending'
  rating: number
  total_deliveries: number
  on_time_rate: number
  active_routes: string[]
  vehicle_capacity: number
  specializations: string[]
  price_per_mile: number
  last_delivery?: string
  created_at: string
  updated_at: string
}

export default function AdminCarriersPage() {
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [specializationFilter, setSpecializationFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const itemsPerPage = 20

  useEffect(() => {
    loadCarriers()
  }, [statusFilter, specializationFilter, searchTerm, currentPage])

  const loadCarriers = async () => {
    try {
      setLoading(true)
      // Mock data for now - replace with actual API call
      const mockCarriers: Carrier[] = [
        {
          id: 1,
          company_name: "Fast Transport LLC",
          contact_name: "Sarah Johnson",
          email: "sarah@fasttransport.com",
          phone: "(555) 987-6543",
          address: "456 Carrier Way",
          city: "Chicago",
          state: "IL",
          zip: "60601",
          license_number: "CT-789123",
          insurance_policy: "INS-456789",
          dot_number: "DOT123456",
          mc_number: "MC789012",
          status: "active",
          rating: 4.8,
          total_deliveries: 245,
          on_time_rate: 96.5,
          active_routes: ["NY-FL", "CA-TX", "IL-NY"],
          vehicle_capacity: 8,
          specializations: ["luxury", "classic"],
          price_per_mile: 1.85,
          last_delivery: "2025-01-02T14:30:00Z",
          created_at: "2024-06-15T00:00:00Z",
          updated_at: "2025-01-02T14:30:00Z"
        },
        {
          id: 2,
          company_name: "Reliable Auto Transport",
          contact_name: "Mike Rodriguez",
          email: "mike@reliableauto.com",
          phone: "(555) 456-7890",
          address: "789 Transport Ave",
          city: "Dallas",
          state: "TX",
          zip: "75201",
          license_number: "CT-456789",
          insurance_policy: "INS-123456",
          dot_number: "DOT789012",
          status: "active",
          rating: 4.6,
          total_deliveries: 189,
          on_time_rate: 94.2,
          active_routes: ["TX-CA", "TX-FL"],
          vehicle_capacity: 12,
          specializations: ["standard", "oversized"],
          price_per_mile: 1.65,
          last_delivery: "2025-01-01T09:15:00Z",
          created_at: "2024-08-20T00:00:00Z",
          updated_at: "2025-01-01T09:15:00Z"
        },
        {
          id: 3,
          company_name: "Elite Car Carriers",
          contact_name: "Jennifer Davis",
          email: "jennifer@elitecarriers.com",
          phone: "(555) 321-9876",
          address: "321 Elite Blvd",
          city: "Miami",
          state: "FL",
          zip: "33101",
          license_number: "CT-321654",
          insurance_policy: "INS-987654",
          status: "pending",
          rating: 0,
          total_deliveries: 0,
          on_time_rate: 0,
          active_routes: [],
          vehicle_capacity: 6,
          specializations: ["luxury", "enclosed"],
          price_per_mile: 2.15,
          created_at: "2025-01-01T00:00:00Z",
          updated_at: "2025-01-01T00:00:00Z"
        }
      ]
      
      setCarriers(mockCarriers)
    } catch (error) {
      console.error('Failed to load carriers:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'inactive': return 'bg-gray-100 text-gray-800'
      case 'suspended': return 'bg-red-100 text-red-800'
      case 'pending': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < Math.floor(rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
      />
    ))
  }

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString()

  const filteredCarriers = carriers.filter(carrier => {
    const matchesSearch = searchTerm === "" || 
      carrier.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      carrier.contact_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      carrier.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === "all" || carrier.status === statusFilter
    const matchesSpecialization = specializationFilter === "all" || 
      carrier.specializations.includes(specializationFilter)
    
    return matchesSearch && matchesStatus && matchesSpecialization
  })

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Carriers Management</h1>
            <p className="text-gray-600 mt-1">Manage carrier partners and their performance</p>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => loadCarriers()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Carrier
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Carrier</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="companyName">Company Name</Label>
                      <Input id="companyName" placeholder="Fast Transport LLC" />
                    </div>
                    <div>
                      <Label htmlFor="contactName">Contact Name</Label>
                      <Input id="contactName" placeholder="John Smith" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" placeholder="contact@carrier.com" />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" placeholder="(555) 123-4567" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" placeholder="123 Carrier Street" />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="city">City</Label>
                      <Input id="city" placeholder="Chicago" />
                    </div>
                    <div>
                      <Label htmlFor="state">State</Label>
                      <Input id="state" placeholder="IL" />
                    </div>
                    <div>
                      <Label htmlFor="zip">ZIP</Label>
                      <Input id="zip" placeholder="60601" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="licenseNumber">License Number</Label>
                      <Input id="licenseNumber" placeholder="CT-123456" />
                    </div>
                    <div>
                      <Label htmlFor="insurancePolicy">Insurance Policy</Label>
                      <Input id="insurancePolicy" placeholder="INS-123456" />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                      Cancel
                    </Button>
                    <Button>Add Carrier</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Truck className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">{carriers.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Carriers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.filter(c => c.status === 'active').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Star className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Avg Rating</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.length > 0 
                      ? (carriers.reduce((sum, c) => sum + c.rating, 0) / carriers.filter(c => c.rating > 0).length).toFixed(1)
                      : '0.0'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {carriers.length > 0 
                      ? (carriers.reduce((sum, c) => sum + c.on_time_rate, 0) / carriers.filter(c => c.on_time_rate > 0).length).toFixed(1)
                      : '0.0'
                    }%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search carriers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
              <Select value={specializationFilter} onValueChange={setSpecializationFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Specialization" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="luxury">Luxury</SelectItem>
                  <SelectItem value="classic">Classic</SelectItem>
                  <SelectItem value="oversized">Oversized</SelectItem>
                  <SelectItem value="enclosed">Enclosed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Carriers Table */}
        <Card>
          <CardHeader>
            <CardTitle>Carriers ({filteredCarriers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse flex space-x-4">
                    <div className="rounded-lg bg-gray-200 h-16 w-16"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCarriers.map((carrier) => (
                  <div key={carrier.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-4">
                      <div className="h-16 w-16 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Truck className="h-8 w-8 text-blue-600" />
                      </div>
                      
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-gray-900">{carrier.company_name}</h3>
                          <Badge className={getStatusColor(carrier.status)}>
                            {carrier.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{carrier.contact_name}</p>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <span className="flex items-center">
                            <Mail className="h-3 w-3 mr-1" />
                            {carrier.email}
                          </span>
                          <span className="flex items-center">
                            <Phone className="h-3 w-3 mr-1" />
                            {carrier.phone}
                          </span>
                          <span className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {carrier.city}, {carrier.state}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          {getRatingStars(carrier.rating)}
                          {carrier.rating > 0 && (
                            <span className="text-sm text-gray-600">
                              {carrier.rating.toFixed(1)} ({carrier.total_deliveries} deliveries)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6">
                      <div className="text-right text-sm">
                        <p className="font-medium">{formatCurrency(carrier.price_per_mile)}/mile</p>
                        <p className="text-gray-500">Capacity: {carrier.vehicle_capacity}</p>
                      </div>
                      
                      <div className="text-right text-sm">
                        <p className="font-medium">{carrier.on_time_rate}%</p>
                        <p className="text-gray-500">On-time rate</p>
                      </div>

                      <div className="text-right text-sm">
                        <p className="text-gray-500">Specializes in:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {carrier.specializations.slice(0, 2).map(spec => (
                            <Badge key={spec} variant="outline" className="text-xs">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}