"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Phone,
  Mail,
  Building,
  Star,
  DollarSign,
  Package,
  Edit,
  MessageSquare,
  User,
  Truck,
  ArrowLeft,
  ExternalLink,
  Plus,
  Shield,
  Clock,
  MapPin,
  TrendingUp,
  FileText,
  Calendar,
} from "lucide-react"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import AddContactModal from "@/components/modals/add-contact-modal"
import MessageContactModal from "@/components/modals/message-contact-modal"
import EditSectionModal from "@/components/modals/edit-section-modal"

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
  status: "active" | "inactive" | "suspended"
  rating: number
  totalOrders: number
  totalRevenue: number
  onTimePercentage: number
  responseTime: string
  mcNumber: string
  dotNumber: string
  insuranceAmount: number
  bondAmount: number
  paymentTerms: string
  preferredPayment: string
  joinedDate: string
  lastOrderDate: string
  accountManager: string
  activeOrders: number
  completedOrders: number
  coverageAreas: string[]
  equipmentTypes: string[]
  contacts: Contact[]
  notes: string
}

interface CarrierOrder {
  id: string
  date: string
  customer: string
  route: string
  vehicle: string
  status: string
  amount: number
}

interface CarrierStats {
  month: string
  orders: number
  revenue: number
  onTime: number
}

export default function CarrierDetailPage() {
  const params = useParams()
  const carrierId = params.carrierId as string
  const [carrier, setCarrier] = useState<Carrier | null>(null)
  const [recentOrders, setRecentOrders] = useState<CarrierOrder[]>([])
  const [stats, setStats] = useState<CarrierStats[]>([])
  const [loading, setLoading] = useState(true)

  const router = useRouter()

  // Edit states
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)
  const [editSectionModalOpen, setEditSectionModalOpen] = useState(false)
  const [editingSection, setEditingSection] = useState<string>("")

  const handleBack = () => {
    router.push("/carriers")
  }

  const handleViewAllOrders = () => {
    router.push(`/orders?carrier=${encodeURIComponent(carrier?.name || "")}`)
  }

  const handleCreateOrder = () => {
    router.push(`/orders/new?carrier=${carrierId}`)
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  const handleEmailCarrier = () => {
    const primaryContact = carrier?.contacts.find((c) => c.isPrimary)
    if (primaryContact) {
      window.location.href = `mailto:${primaryContact.email}?subject=Central Fleet - ${carrier?.name}`
    }
  }

  const handleEditSection = (section: string) => {
    setEditingSection(section)
    setEditSectionModalOpen(true)
  }

  const handleSaveSection = (updatedData: any) => {
    if (carrier) {
      setCarrier({ ...carrier, ...updatedData })
    }
    setEditSectionModalOpen(false)
    setEditingSection("")
  }

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCarrier({
        id: carrierId,
        name: "Reliable Transport Co.",
        status: "active",
        rating: 4.8,
        totalOrders: 1247,
        totalRevenue: 324750,
        onTimePercentage: 94,
        responseTime: "2 hours",
        mcNumber: "MC-123456",
        dotNumber: "DOT-789012",
        insuranceAmount: 1000000,
        bondAmount: 75000,
        paymentTerms: "Net 30",
        preferredPayment: "ACH",
        joinedDate: "2021-06-15",
        lastOrderDate: "2024-01-14T16:45:00Z",
        accountManager: "Lisa Chen",
        activeOrders: 12,
        completedOrders: 1235,
        coverageAreas: ["TX", "OK", "AR", "LA", "NM"],
        equipmentTypes: ["Open Trailer", "Enclosed Trailer", "Single Car Hauler"],
        contacts: [
          {
            id: "1",
            name: "Mike Thompson",
            role: "Operations Manager",
            phone: "(555) 123-4567",
            email: "mike@reliabletransport.com",
            isPrimary: true,
          },
          {
            id: "2",
            name: "Sarah Davis",
            role: "Dispatcher",
            phone: "(555) 123-4568",
            email: "dispatch@reliabletransport.com",
          },
          {
            id: "3",
            name: "John Wilson",
            role: "Safety Manager",
            phone: "(555) 123-4569",
            email: "safety@reliabletransport.com",
          },
        ],
        notes: "Excellent performance record. Preferred for high-value shipments. Quick response times.",
      })

      setRecentOrders([
        {
          id: "ORD-2024-001",
          date: "2024-01-12",
          customer: "Premier Auto Dealership",
          route: "Austin, TX → Dallas, TX",
          vehicle: "2024 Honda Accord",
          status: "delivered",
          amount: 285,
        },
        {
          id: "ORD-2024-002",
          date: "2024-01-10",
          customer: "Metro Motors",
          route: "Houston, TX → San Antonio, TX",
          vehicle: "2023 Toyota Camry",
          status: "in-transit",
          amount: 245,
        },
        {
          id: "ORD-2024-003",
          date: "2024-01-08",
          customer: "City Auto Group",
          route: "Dallas, TX → Fort Worth, TX",
          vehicle: "2024 Ford F-150",
          status: "delivered",
          amount: 195,
        },
      ])

      setStats([
        { month: "Jan", orders: 98, revenue: 25480, onTime: 96 },
        { month: "Feb", orders: 112, revenue: 29120, onTime: 94 },
        { month: "Mar", orders: 105, revenue: 27300, onTime: 95 },
        { month: "Apr", orders: 118, revenue: 30680, onTime: 93 },
        { month: "May", orders: 109, revenue: 28340, onTime: 97 },
        { month: "Jun", orders: 115, revenue: 29900, onTime: 94 },
      ])

      setLoading(false)
    }, 1000)
  }, [carrierId])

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

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800"
      case "in-transit":
        return "bg-blue-100 text-blue-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600"
    if (rating >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  const getOnTimeColor = (percentage: number) => {
    if (percentage >= 95) return "text-green-600"
    if (percentage >= 90) return "text-yellow-600"
    return "text-red-600"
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
                <Badge className={getStatusColor(carrier.status)}>
                  <Truck className="h-4 w-4 mr-1" />
                  {carrier.status.charAt(0).toUpperCase() + carrier.status.slice(1)}
                </Badge>
                <div className="flex items-center space-x-1">
                  <Star className={`h-4 w-4 ${getRatingColor(carrier.rating)}`} fill="currentColor" />
                  <span className={`font-medium ${getRatingColor(carrier.rating)}`}>{carrier.rating}</span>
                </div>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                MC: {carrier.mcNumber} | DOT: {carrier.dotNumber} | {carrier.totalOrders.toLocaleString()} orders • $
                {carrier.totalRevenue.toLocaleString()} total revenue
              </p>
              <p className="text-sm text-gray-500">
                {carrier.activeOrders} active orders • {carrier.onTimePercentage}% on-time • Account Manager:{" "}
                {carrier.accountManager}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Carriers
              </Button>
              <Button onClick={handleCreateOrder} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create Order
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
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold">{carrier.totalOrders.toLocaleString()}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all orders <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold">${carrier.totalRevenue.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">Lifetime earnings</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">On-Time Rate</p>
                  <p className={`text-2xl font-bold ${getOnTimeColor(carrier.onTimePercentage)}`}>
                    {carrier.onTimePercentage}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Performance metric</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Orders</p>
                  <p className="text-2xl font-bold text-blue-600">{carrier.activeOrders}</p>
                  <p className="text-xs text-gray-500 mt-1">Currently hauling</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="order-history">Order History</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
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
                <CardContent className="space-y-4">
                  {carrier.contacts.map((contact) => (
                    <div key={contact.id} className="border rounded-lg p-4">
                      <div className="contact-card-header">
                        <div className="flex items-center space-x-3">
                          <User className="h-4 w-4 text-gray-500" />
                          <div>
                            <p className="font-medium text-gray-900">{contact.name}</p>
                            <Badge
                              variant={contact.isPrimary ? "secondary" : "outline"}
                              className="text-xs px-2 py-0.5"
                            >
                              {contact.role}
                            </Badge>
                          </div>
                        </div>
                        <Edit className="contact-edit-icon h-4 w-4" />
                      </div>
                      <div className="space-y-2 text-sm mb-3">
                        <div className="flex items-center space-x-2">
                          <Phone className="h-3 w-3 text-gray-400" />
                          <span className="text-gray-700">{contact.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Mail className="h-3 w-3 text-gray-400" />
                          <span className="text-gray-700">{contact.email}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleMessageContact(contact)}>
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Message
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Company Details */}
              <Card>
                <CardHeader>
                  <div className="section-header" onClick={() => handleEditSection("company")}>
                    <CardTitle>Company Details</CardTitle>
                    <Edit className="section-edit-icon h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">MC Number:</span>
                    <span className="text-sm font-medium">{carrier.mcNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">DOT Number:</span>
                    <span className="text-sm font-medium">{carrier.dotNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Insurance:</span>
                    <span className="text-sm font-medium">${carrier.insuranceAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Bond Amount:</span>
                    <span className="text-sm font-medium">${carrier.bondAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Payment Terms:</span>
                    <span className="text-sm font-medium">{carrier.paymentTerms}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Preferred Payment:</span>
                    <span className="text-sm font-medium">{carrier.preferredPayment}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Joined:</span>
                    <span className="text-sm font-medium">{carrier.joinedDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Order:</span>
                    <span className="text-sm font-medium">{new Date(carrier.lastOrderDate).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Coverage Areas & Equipment */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("coverage")}>
                  <CardTitle>Coverage Areas & Equipment</CardTitle>
                  <Edit className="section-edit-icon h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-medium mb-2">Coverage Areas</h4>
                    <div className="flex flex-wrap gap-2">
                      {carrier.coverageAreas.map((area) => (
                        <Badge key={area} variant="secondary">
                          <MapPin className="h-3 w-3 mr-1" />
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium mb-2">Equipment Types</h4>
                    <div className="flex flex-wrap gap-2">
                      {carrier.equipmentTypes.map((equipment) => (
                        <Badge key={equipment} variant="outline">
                          <Truck className="h-3 w-3 mr-1" />
                          {equipment}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Notes */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("performance")}>
                  <CardTitle>Performance Notes</CardTitle>
                  <Edit className="section-edit-icon h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Rating:</span>
                    <div className="flex items-center space-x-1">
                      <Star className={`h-4 w-4 ${getRatingColor(carrier.rating)}`} fill="currentColor" />
                      <span className={`text-sm font-medium ${getRatingColor(carrier.rating)}`}>{carrier.rating}</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Response Time:</span>
                    <span className="text-sm font-medium">{carrier.responseTime}</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium mb-2">Notes</h4>
                    <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{carrier.notes}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="order-history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Order History</CardTitle>
                <CardDescription>Recent completed and active orders</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentOrders.map((order) => (
                    <div key={order.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <h4 className="font-medium text-blue-600 cursor-pointer hover:text-blue-800">{order.id}</h4>
                          <Badge className={getOrderStatusColor(order.status)}>
                            {order.status.replace("-", " ").charAt(0).toUpperCase() +
                              order.status.replace("-", " ").slice(1)}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${order.amount.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Customer</p>
                          <p className="font-medium">{order.customer}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Route</p>
                          <p className="font-medium">{order.route}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Vehicle</p>
                          <p className="font-medium">{order.vehicle}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Date</p>
                          <p className="font-medium">{order.date}</p>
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
                <CardTitle>Performance Metrics</CardTitle>
                <CardDescription>Monthly performance trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.map((stat) => (
                    <div key={stat.month} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{stat.month}</span>
                        <span>
                          {stat.orders} orders • ${stat.revenue.toLocaleString()} revenue • {stat.onTime}% on-time
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${stat.onTime}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="compliance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Compliance Information</CardTitle>
                <CardDescription>Regulatory and insurance details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Shield className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Insurance Coverage</p>
                        <p className="text-sm text-gray-600">${carrier.insuranceAmount.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Bond Amount</p>
                        <p className="text-sm text-gray-600">${carrier.bondAmount.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Building className="h-5 w-5 text-gray-600" />
                      <div>
                        <p className="font-medium">MC Number</p>
                        <p className="text-sm text-gray-600">{carrier.mcNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-5 w-5 text-gray-600" />
                      <div>
                        <p className="font-medium">DOT Number</p>
                        <p className="text-sm text-gray-600">{carrier.dotNumber}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Section Modal */}
      {editSectionModalOpen && (
        <EditSectionModal
          isOpen={editSectionModalOpen}
          onClose={() => {
            setEditSectionModalOpen(false)
            setEditingSection("")
          }}
          section={editingSection}
          data={carrier}
          onSave={handleSaveSection}
        />
      )}

      {/* Add Contact Modal */}
      {addContactModalOpen && (
        <AddContactModal
          isOpen={addContactModalOpen}
          onClose={() => setAddContactModalOpen(false)}
          onSave={(newContact) => {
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
            console.log("Sending message:", message)
            setMessageModalOpen(false)
          }}
        />
      )}
    </DashboardLayout>
  )
}
