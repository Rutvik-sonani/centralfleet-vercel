"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Phone,
  Mail,
  MapPin,
  Truck,
  Star,
  CheckCircle,
  Edit,
  MessageSquare,
  FileText,
  ArrowLeft,
  ExternalLink,
  Clock,
  Package,
  Eye,
  Plus,
  Filter,
  User,
  Save,
  X,
} from "lucide-react"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import AddContactModal from "@/components/modals/add-contact-modal"
import MessageContactModal from "@/components/modals/message-contact-modal"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
}

interface Carrier {
  id: string
  name: string
  dotNumber: string
  mcNumber: string
  status: "active" | "inactive" | "suspended"
  rating: number
  totalShipments: number
  onTimeRate: number
  damageRate: number
  contactPerson: string
  phone: string
  email: string
  address: string
  insuranceExpiry: string
  equipmentTypes: string[]
  coverageAreas: string[]
  preferredRoutes: string[]
  ratePerMile: number
  lastActive: string
  joinedDate: string
  activeLoads: number
  availableCapacity: number
  contacts: Contact[]
}

interface QuoteHistory {
  id: string
  quoteId: string
  route: string
  requestDate: string
  responseTime: string
  amount: number
  status: "pending" | "accepted" | "rejected" | "expired"
  orderId?: string
  vehicleCount: number
}

interface ActiveLoad {
  id: string
  orderId: string
  route: string
  vehicle: string
  status: "pickup_scheduled" | "in_transit" | "delivered"
  pickupDate: string
  deliveryDate: string
  eta?: string
  customer: string
}

interface CarrierPerformance {
  month: string
  shipments: number
  onTime: number
  revenue: number
  avgResponseTime: number
}

export default function CarrierDetailPage() {
  const params = useParams()
  const carrierId = params.carrierId as string
  const [carrier, setCarrier] = useState<Carrier | null>(null)
  const [quoteHistory, setQuoteHistory] = useState<QuoteHistory[]>([])
  const [activeLoads, setActiveLoads] = useState<ActiveLoad[]>([])
  const [performance, setPerformance] = useState<CarrierPerformance[]>([])
  const [loading, setLoading] = useState(true)

  // Edit states
  const [editingContact, setEditingContact] = useState<string | null>(null)
  const [editingCompany, setEditingCompany] = useState(false)
  const [editingCoverage, setEditingCoverage] = useState(false)
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)
  const [companyForm, setCompanyForm] = useState<any>({})
  const [coverageForm, setCoverageForm] = useState<any>({})
  const [newEquipment, setNewEquipment] = useState("")
  const [newArea, setNewArea] = useState("") // Declare the setNewArea variable

  const router = useRouter()

  const handleBack = () => {
    router.push("/carriers")
  }

  const handleViewAllOrders = () => {
    router.push(`/orders?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/quotes?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleRequestQuote = () => {
    router.push(`/quotes/new?carrier=${carrierId}`)
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  // Contact editing functions
  const startEditingContact = (contact: Contact) => {
    setEditingContact(contact.id)
    setContactForm({ ...contact })
  }

  const cancelEditingContact = () => {
    setEditingContact(null)
    setContactForm({} as Contact)
  }

  const saveContact = () => {
    if (carrier) {
      const updatedContacts = carrier.contacts.map((c) => (c.id === contactForm.id ? contactForm : c))
      setCarrier({ ...carrier, contacts: updatedContacts })
    }
    setEditingContact(null)
    setContactForm({} as Contact)
  }

  // Company editing functions
  const startEditingCompany = () => {
    setEditingCompany(true)
    setCompanyForm({
      dotNumber: carrier?.dotNumber,
      mcNumber: carrier?.mcNumber,
      insuranceExpiry: carrier?.insuranceExpiry,
      ratePerMile: carrier?.ratePerMile,
    })
  }

  const cancelEditingCompany = () => {
    setEditingCompany(false)
    setCompanyForm({})
  }

  const saveCompany = () => {
    if (carrier) {
      setCarrier({ ...carrier, ...companyForm })
    }
    setEditingCompany(false)
    setCompanyForm({})
  }

  // Coverage editing functions
  const startEditingCoverage = () => {
    setEditingCoverage(true)
    setCoverageForm({
      equipmentTypes: [...(carrier?.equipmentTypes || [])],
      coverageAreas: [...(carrier?.coverageAreas || [])],
    })
  }

  const cancelEditingCoverage = () => {
    setEditingCoverage(false)
    setCoverageForm({})
    setNewEquipment("")
  }

  const saveCoverage = () => {
    if (carrier) {
      setCarrier({
        ...carrier,
        equipmentTypes: coverageForm.equipmentTypes,
        coverageAreas: coverageForm.coverageAreas,
      })
    }
    setEditingCoverage(false)
    setCoverageForm({})
    setNewEquipment("")
  }

  const addEquipmentType = () => {
    if (newEquipment.trim() && !coverageForm.equipmentTypes.includes(newEquipment.trim())) {
      setCoverageForm({
        ...coverageForm,
        equipmentTypes: [...coverageForm.equipmentTypes, newEquipment.trim()],
      })
      setNewEquipment("")
    }
  }

  const removeEquipmentType = (equipment: string) => {
    setCoverageForm({
      ...coverageForm,
      equipmentTypes: coverageForm.equipmentTypes.filter((e: string) => e !== equipment),
    })
  }

  const addCoverageArea = () => {
    if (newArea.trim() && !coverageForm.coverageAreas.includes(newArea.trim())) {
      setCoverageForm({
        ...coverageForm,
        coverageAreas: [...coverageForm.coverageAreas, newArea.trim()],
      })
      setNewArea("")
    }
  }

  const removeCoverageArea = (area: string) => {
    setCoverageForm({
      ...coverageForm,
      coverageAreas: coverageForm.coverageAreas.filter((a: string) => a !== area),
    })
  }

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCarrier({
        id: carrierId,
        name: "Reliable Transport Co.",
        dotNumber: "123456",
        mcNumber: "MC-789012",
        status: "active",
        rating: 4.8,
        totalShipments: 1247,
        onTimeRate: 96.5,
        damageRate: 0.2,
        contactPerson: "John Smith",
        phone: "(555) 123-4567",
        email: "john@reliabletransport.com",
        address: "123 Transport Ave, Dallas, TX 75201",
        insuranceExpiry: "2024-12-31",
        equipmentTypes: ["Open Trailer", "Enclosed Trailer", "Single Car Trailer"],
        coverageAreas: ["Texas", "Oklahoma", "Arkansas", "Louisiana"],
        preferredRoutes: ["Dallas-Houston", "Austin-San Antonio", "Fort Worth-Oklahoma City"],
        ratePerMile: 1.85,
        lastActive: "2024-01-15T10:30:00Z",
        joinedDate: "2022-03-15",
        activeLoads: 8,
        availableCapacity: 12,
        contacts: [
          {
            id: "1",
            name: "John Smith",
            role: "Primary Contact",
            phone: "(555) 123-4567",
            email: "john@reliabletransport.com",
            isPrimary: true,
          },
          {
            id: "2",
            name: "Mike Thompson",
            role: "Dispatch",
            phone: "(555) 123-4568",
            email: "dispatch@reliabletransport.com",
          },
          {
            id: "3",
            name: "Lisa Chen",
            role: "Accounting",
            phone: "(555) 123-4569",
            email: "billing@reliabletransport.com",
          },
        ],
      })

      setQuoteHistory([
        {
          id: "1",
          quoteId: "QT-2025-001234",
          route: "Dallas, TX → Houston, TX",
          requestDate: "2025-01-15",
          responseTime: "2.5 hours",
          amount: 485,
          status: "accepted",
          orderId: "ORD-2025-001236",
          vehicleCount: 1,
        },
        {
          id: "2",
          quoteId: "QT-2025-001235",
          route: "Austin, TX → San Antonio, TX",
          requestDate: "2025-01-14",
          responseTime: "1.8 hours",
          amount: 325,
          status: "pending",
          vehicleCount: 1,
        },
        {
          id: "3",
          quoteId: "QT-2025-001230",
          route: "Fort Worth, TX → Oklahoma City, OK",
          requestDate: "2025-01-12",
          responseTime: "3.2 hours",
          amount: 650,
          status: "rejected",
          vehicleCount: 2,
        },
      ])

      setActiveLoads([
        {
          id: "1",
          orderId: "ORD-2025-001236",
          route: "Dallas, TX → Houston, TX",
          vehicle: "2024 Honda Civic",
          status: "in_transit",
          pickupDate: "2025-01-16",
          deliveryDate: "2025-01-18",
          eta: "2025-01-18 14:00",
          customer: "Smith Auto Dealership",
        },
        {
          id: "2",
          orderId: "ORD-2025-001240",
          route: "Austin, TX → Dallas, TX",
          vehicle: "2023 Ford F-150",
          status: "pickup_scheduled",
          pickupDate: "2025-01-17",
          deliveryDate: "2025-01-19",
          customer: "Metro Motors",
        },
      ])

      setPerformance([
        { month: "Jan", shipments: 45, onTime: 97, revenue: 12500, avgResponseTime: 2.1 },
        { month: "Feb", shipments: 52, onTime: 95, revenue: 14200, avgResponseTime: 2.3 },
        { month: "Mar", shipments: 48, onTime: 98, revenue: 13100, avgResponseTime: 1.9 },
        { month: "Apr", shipments: 55, onTime: 96, revenue: 15300, avgResponseTime: 2.0 },
        { month: "May", shipments: 61, onTime: 94, revenue: 16800, avgResponseTime: 2.4 },
        { month: "Jun", shipments: 58, onTime: 97, revenue: 15900, avgResponseTime: 1.8 },
      ])

      setLoading(false)
    }, 1000)
  }, [carrierId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "suspended":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getQuoteStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "expired":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getLoadStatusColor = (status: string) => {
    switch (status) {
      case "pickup_scheduled":
        return "bg-blue-100 text-blue-800"
      case "in_transit":
        return "bg-purple-100 text-purple-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600"
    if (rating >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  if (loading || !carrier) {
    return (
      <DashboardLayout currentPage="carriers">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-48 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-4">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="carriers">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Carriers", href: "/carriers" },
            { label: carrier?.name || carrierId, href: `/carriers/${carrierId}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{carrier.name}</h1>
                <Badge className={`${getStatusColor(carrier.status)} text-sm px-3 py-1`}>
                  {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                </Badge>
                <div className="flex items-center space-x-1">
                  <Star className={`h-4 w-4 ${getRatingColor(carrier.rating)}`} fill="currentColor" />
                  <span className={`font-medium ${getRatingColor(carrier.rating)}`}>{carrier.rating}</span>
                </div>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                DOT: {carrier.dotNumber} | MC: {carrier.mcNumber}
              </p>
              <p className="text-sm text-gray-500">
                {carrier.totalShipments.toLocaleString()} shipments • {carrier.onTimeRate}% on-time rate •{" "}
                {carrier.activeLoads} active loads
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Carriers
              </Button>
              <Button onClick={handleRequestQuote} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Request Quote
              </Button>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllOrders}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Shipments</p>
                  <p className="text-2xl font-bold">{carrier.totalShipments.toLocaleString()}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all orders <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <Truck className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">On-Time Rate</p>
                  <p className="text-2xl font-bold text-green-600">{carrier.onTimeRate}%</p>
                  <p className="text-xs text-gray-500 mt-1">Industry avg: 92%</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Loads</p>
                  <p className="text-2xl font-bold text-purple-600">{carrier.activeLoads}</p>
                  <p className="text-xs text-gray-500 mt-1">Capacity: {carrier.availableCapacity}</p>
                </div>
                <Package className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg Response</p>
                  <p className="text-2xl font-bold text-orange-600">2.1hrs</p>
                  <p className="text-xs text-gray-500 mt-1">Target: 4hrs</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="quote-history">Quote History</TabsTrigger>
            <TabsTrigger value="active-loads">Active Loads</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Contact Information</CardTitle>
                    <Button variant="outline" size="sm" onClick={handleAddContact}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {carrier.contacts.map((contact) => (
                    <div key={contact.id} className="border rounded-lg p-4">
                      {editingContact === contact.id ? (
                        // Edit mode
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div className="flex-1">
                                <Input
                                  value={contactForm.name}
                                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                  className="font-medium"
                                />
                                <div className="mt-2">
                                  <Select
                                    value={contactForm.role}
                                    onValueChange={(value) => setContactForm({ ...contactForm, role: value })}
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Primary Contact">Primary Contact</SelectItem>
                                      <SelectItem value="Dispatch">Dispatch</SelectItem>
                                      <SelectItem value="Accounting">Accounting</SelectItem>
                                      <SelectItem value="Operations">Operations</SelectItem>
                                      <SelectItem value="Sales">Sales</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={saveContact}>
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={cancelEditingContact}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <Label htmlFor="phone">Phone</Label>
                              <Input
                                id="phone"
                                value={contactForm.phone}
                                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                              />
                            </div>
                            <div>
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                value={contactForm.email}
                                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="font-medium text-gray-900">{contact.name}</p>
                                <Badge
                                  variant={contact.isPrimary ? "secondary" : "outline"}
                                  className="text-xs mt-1 px-2 py-0.5"
                                >
                                  {contact.role}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => handleMessageContact(contact)}>
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Message
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => startEditingContact(contact)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center space-x-2">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.phone}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-700">{contact.email}</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}

                  {/* Company Address */}
                  <div className="pt-3 border-t">
                    <div className="flex items-start space-x-3">
                      <MapPin className="h-4 w-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Company Address</p>
                        <p className="text-sm text-gray-600 mt-1">{carrier.address}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Company Details */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Company Details</CardTitle>
                    {!editingCompany ? (
                      <Button variant="ghost" size="sm" onClick={startEditingCompany}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={saveCompany}>
                          <Save className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={cancelEditingCompany}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editingCompany ? (
                    // Edit mode
                    <>
                      <div>
                        <Label htmlFor="dotNumber">DOT Number</Label>
                        <Input
                          id="dotNumber"
                          value={companyForm.dotNumber}
                          onChange={(e) => setCompanyForm({ ...companyForm, dotNumber: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="mcNumber">MC Number</Label>
                        <Input
                          id="mcNumber"
                          value={companyForm.mcNumber}
                          onChange={(e) => setCompanyForm({ ...companyForm, mcNumber: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="insuranceExpiry">Insurance Expiry</Label>
                        <Input
                          id="insuranceExpiry"
                          type="date"
                          value={companyForm.insuranceExpiry}
                          onChange={(e) => setCompanyForm({ ...companyForm, insuranceExpiry: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="ratePerMile">Rate Per Mile ($)</Label>
                        <Input
                          id="ratePerMile"
                          type="number"
                          step="0.01"
                          value={companyForm.ratePerMile}
                          onChange={(e) => setCompanyForm({ ...companyForm, ratePerMile: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    // View mode
                    <>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">DOT Number:</span>
                        <span className="text-sm font-medium">{carrier.dotNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">MC Number:</span>
                        <span className="text-sm font-medium">{carrier.mcNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Insurance Expiry:</span>
                        <span className="text-sm font-medium">{carrier.insuranceExpiry}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Joined:</span>
                        <span className="text-sm font-medium">{carrier.joinedDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Last Active:</span>
                        <span className="text-sm font-medium">{new Date(carrier.lastActive).toLocaleDateString()}</span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Coverage Areas */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Coverage Areas & Equipment</CardTitle>
                  {!editingCoverage ? (
                    <Button variant="ghost" size="sm" onClick={startEditingCoverage}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={saveCoverage}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={cancelEditingCoverage}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingCoverage ? (
                  // Edit mode
                  <div className="space-y-6">
                    <div>
                      <Label className="text-base font-medium">Equipment Types</Label>
                      <div className="flex flex-wrap gap-2 mt-2 mb-3">
                        {coverageForm.equipmentTypes?.map((equipment: string) => (
                          <Badge key={equipment} variant="outline" className="flex items-center gap-1">
                            {equipment}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeEquipmentType(equipment)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add equipment type"
                          value={newEquipment}
                          onChange={(e) => setNewEquipment(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && addEquipmentType()}
                        />
                        <Button type="button" onClick={addEquipmentType}>
                          Add
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-base font-medium">Coverage Areas</Label>
                      <div className="flex flex-wrap gap-2 mt-2 mb-3">
                        {coverageForm.coverageAreas?.map((area: string) => (
                          <Badge key={area} variant="secondary" className="flex items-center gap-1">
                            {area}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeCoverageArea(area)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add coverage area"
                          value={newArea}
                          onChange={(e) => setNewArea(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && addCoverageArea()}
                        />
                        <Button type="button" onClick={addCoverageArea}>
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  // View mode
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">Service Areas</h4>
                      <div className="flex flex-wrap gap-2">
                        {carrier.coverageAreas.map((area) => (
                          <Badge key={area} variant="secondary">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-medium mb-2">Equipment Types</h4>
                      <div className="flex flex-wrap gap-2">
                        {carrier.equipmentTypes.map((equipment) => (
                          <Badge key={equipment} variant="outline">
                            {equipment}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="quote-history" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Quote History</CardTitle>
                    <CardDescription>Recent quotes submitted by this carrier</CardDescription>
                  </div>
                  <Button onClick={handleViewAllQuotes} variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    View All Quotes
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {quoteHistory.map((quote) => (
                    <div key={quote.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <h4 className="font-medium text-blue-600 cursor-pointer hover:text-blue-800">
                            {quote.quoteId}
                          </h4>
                          <Badge className={getQuoteStatusColor(quote.status)}>
                            {quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
                          </Badge>
                          {quote.orderId && (
                            <Badge variant="outline" className="text-xs">
                              Order: {quote.orderId}
                            </Badge>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${quote.amount.toLocaleString()}</p>
                          <p className="text-xs text-gray-500">{quote.vehicleCount} vehicle(s)</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Route</p>
                          <p className="font-medium">{quote.route}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Request Date</p>
                          <p className="font-medium">{quote.requestDate}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Response Time</p>
                          <p className="font-medium">{quote.responseTime}</p>
                        </div>
                      </div>
                      <div className="flex justify-end mt-3">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="active-loads" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Active Loads</CardTitle>
                    <CardDescription>Current shipments assigned to this carrier</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{activeLoads.length} Active</Badge>
                    <Badge variant="outline">{carrier.availableCapacity} Available</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activeLoads.map((load) => (
                    <div key={load.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <h4 className="font-medium text-blue-600 cursor-pointer hover:text-blue-800">
                            {load.orderId}
                          </h4>
                          <Badge className={getLoadStatusColor(load.status)}>
                            {load.status.replace("_", " ").charAt(0).toUpperCase() +
                              load.status.replace("_", " ").slice(1)}
                          </Badge>
                        </div>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          Track
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Customer</p>
                          <p className="font-medium">{load.customer}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Route</p>
                          <p className="font-medium">{load.route}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Vehicle</p>
                          <p className="font-medium">{load.vehicle}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">{load.status === "in_transit" ? "ETA" : "Pickup Date"}</p>
                          <p className="font-medium">{load.status === "in_transit" ? load.eta : load.pickupDate}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Performance</CardTitle>
                <CardDescription>Shipments and on-time delivery rate</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {performance.map((month) => (
                    <div key={month.month} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{month.month}</span>
                        <span>
                          {month.shipments} shipments • {month.onTime}% on-time • {month.avgResponseTime}h avg response
                        </span>
                      </div>
                      <Progress value={month.onTime} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Documents & Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Insurance Certificate</p>
                        <p className="text-sm text-gray-600">Expires: {carrier.insuranceExpiry}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">DOT Registration</p>
                        <p className="text-sm text-gray-600">DOT: {carrier.dotNumber}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">MC Authority</p>
                        <p className="text-sm text-gray-600">MC: {carrier.mcNumber}</p>
                      </div>
                    </div>
                    <Badge variant="outline">Valid</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Contact Modal */}
      {addContactModalOpen && (
        <AddContactModal
          isOpen={addContactModalOpen}
          onClose={() => setAddContactModalOpen(false)}
          onSave={(newContact) => {
            // Handle adding new contact
            console.log("Adding contact:", newContact)
            setAddContactModalOpen(false)
          }}
        />
      )}

      {/* Message Contact Modal */}
      {messageModalOpen && (
        <MessageContactModal
          isOpen={messageModalOpen}
          onClose={() => setMessageModalOpen(false)}
          contact={selectedContact}
          onSend={(message) => {
            // Handle sending message
            console.log("Sending message:", message)
            setMessageModalOpen(false)
          }}
        />
      )}
    </DashboardLayout>
  )
}
