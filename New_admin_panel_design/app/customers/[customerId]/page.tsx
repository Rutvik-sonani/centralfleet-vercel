"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Phone,
  Mail,
  Building,
  Star,
  DollarSign,
  CreditCard,
  Package,
  Edit,
  MessageSquare,
  BarChart3,
  User,
  Truck,
  ArrowLeft,
  ExternalLink,
  Plus,
  AlertCircle,
  Save,
  X,
} from "lucide-react"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
}

interface Customer {
  id: string
  name: string
  type: "dealership" | "individual" | "fleet"
  status: "active" | "inactive" | "suspended"
  rating: number
  totalOrders: number
  totalSpent: number
  averageOrderValue: number
  contactPerson: string
  phone: string
  email: string
  address: string
  paymentTerms: string
  creditLimit: number
  currentBalance: number
  preferredCarriers: string[]
  lastOrderDate: string
  joinedDate: string
  accountManager: string
  activeQuotes: number
  activeOrders: number
  overdueInvoices: number
  paymentVelocity: number
  contacts: Contact[]
}

interface CustomerOrder {
  id: string
  date: string
  route: string
  vehicle: string
  status: string
  amount: number
}

interface CustomerStats {
  month: string
  orders: number
  revenue: number
  satisfaction: number
}

interface CurrentActivity {
  id: string
  type: "quote" | "order" | "invoice" | "communication"
  title: string
  description: string
  date: string
  status: string
  amount?: number
}

export default function CustomerDetailPage() {
  const params = useParams()
  const customerId = params.customerId as string
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [recentOrders, setRecentOrders] = useState<CustomerOrder[]>([])
  const [stats, setStats] = useState<CustomerStats[]>([])
  const [currentActivity, setCurrentActivity] = useState<CurrentActivity[]>([])
  const [loading, setLoading] = useState(true)

  const router = useRouter()

  // Edit states
  const [editingContact, setEditingContact] = useState<string | null>(null)
  const [editingAccount, setEditingAccount] = useState(false)
  const [editingCarriers, setEditingCarriers] = useState(false)
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)
  const [accountForm, setAccountForm] = useState<any>({})
  const [carriersForm, setCarriersForm] = useState<string[]>([])
  const [newCarrier, setNewCarrier] = useState("")

  const handleEditSection = (section: string) => {
    setEditingAccount(section === "account")
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  const handleBack = () => {
    router.push("/customers")
  }

  const handleViewAllOrders = () => {
    router.push(`/orders?customer=${encodeURIComponent(customer?.name || "")}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/quotes?customer=${encodeURIComponent(customer?.name || "")}`)
  }

  const handleCreateQuote = () => {
    router.push(`/quotes/new?customer=${customerId}`)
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
    if (customer) {
      const updatedContacts = customer.contacts.map((c) => (c.id === contactForm.id ? contactForm : c))
      setCustomer({ ...customer, contacts: updatedContacts })
    }
    setEditingContact(null)
    setContactForm({} as Contact)
  }

  // Account editing functions
  const startEditingAccount = () => {
    setEditingAccount(true)
    setAccountForm({
      accountManager: customer?.accountManager,
      paymentTerms: customer?.paymentTerms,
      creditLimit: customer?.creditLimit,
      currentBalance: customer?.currentBalance,
    })
  }

  const cancelEditingAccount = () => {
    setEditingAccount(false)
    setAccountForm({})
  }

  const saveAccount = () => {
    if (customer) {
      setCustomer({ ...customer, ...accountForm })
    }
    setEditingAccount(false)
    setAccountForm({})
  }

  // Carriers editing functions
  const startEditingCarriers = () => {
    setEditingCarriers(true)
    setCarriersForm([...(customer?.preferredCarriers || [])])
  }

  const cancelEditingCarriers = () => {
    setEditingCarriers(false)
    setCarriersForm([])
    setNewCarrier("")
  }

  const saveCarriers = () => {
    if (customer) {
      setCustomer({ ...customer, preferredCarriers: carriersForm })
    }
    setEditingCarriers(false)
    setCarriersForm([])
    setNewCarrier("")
  }

  const addPreferredCarrier = () => {
    if (newCarrier.trim() && !carriersForm.includes(newCarrier.trim())) {
      setCarriersForm([...carriersForm, newCarrier.trim()])
      setNewCarrier("")
    }
  }

  const removePreferredCarrier = (carrier: string) => {
    setCarriersForm(carriersForm.filter((c) => c !== carrier))
  }

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCustomer({
        id: customerId,
        name: "Premier Auto Dealership",
        type: "dealership",
        status: "active",
        rating: 4.7,
        totalOrders: 342,
        totalSpent: 89750,
        averageOrderValue: 262,
        contactPerson: "Sarah Johnson",
        phone: "(555) 987-6543",
        email: "sarah@premierauto.com",
        address: "456 Dealer Blvd, Austin, TX 78701",
        paymentTerms: "Net 30",
        creditLimit: 25000,
        currentBalance: 3250,
        preferredCarriers: ["Reliable Transport Co.", "Swift Auto Movers", "Elite Car Carriers"],
        lastOrderDate: "2024-01-12T14:30:00Z",
        joinedDate: "2021-08-15",
        accountManager: "Mike Rodriguez",
        activeQuotes: 3,
        activeOrders: 5,
        overdueInvoices: 1,
        paymentVelocity: 28,
        contacts: [
          {
            id: "1",
            name: "Sarah Johnson",
            role: "Primary Contact",
            phone: "(555) 987-6543",
            email: "sarah@premierauto.com",
            isPrimary: true,
          },
          {
            id: "2",
            name: "David Martinez",
            role: "Fleet Manager",
            phone: "(555) 987-6544",
            email: "fleet@premierauto.com",
          },
          {
            id: "3",
            name: "Jennifer Wong",
            role: "Accounting",
            phone: "(555) 987-6545",
            email: "accounting@premierauto.com",
          },
        ],
      })

      setRecentOrders([
        {
          id: "ORD-2024-001",
          date: "2024-01-12",
          route: "Austin, TX → Dallas, TX",
          vehicle: "2024 Honda Accord",
          status: "delivered",
          amount: 285,
        },
        {
          id: "ORD-2024-002",
          date: "2024-01-10",
          route: "Houston, TX → San Antonio, TX",
          vehicle: "2023 Toyota Camry",
          status: "in-transit",
          amount: 245,
        },
        {
          id: "ORD-2024-003",
          date: "2024-01-08",
          route: "Dallas, TX → Fort Worth, TX",
          vehicle: "2024 Ford F-150",
          status: "delivered",
          amount: 195,
        },
      ])

      setCurrentActivity([
        {
          id: "1",
          type: "quote",
          title: "Quote Request - Dallas to Houston",
          description: "2024 BMW X5, Open Transport",
          date: "2025-01-15",
          status: "pending",
          amount: 485,
        },
        {
          id: "2",
          type: "order",
          title: "Order in Transit",
          description: "ORD-2025-001240 - Austin to Dallas",
          date: "2025-01-14",
          status: "in_transit",
          amount: 325,
        },
        {
          id: "3",
          type: "invoice",
          title: "Overdue Invoice",
          description: "INV-2025-001235 - Payment due",
          date: "2025-01-10",
          status: "overdue",
          amount: 450,
        },
        {
          id: "4",
          type: "communication",
          title: "Customer Called",
          description: "Inquiry about delivery schedule",
          date: "2025-01-13",
          status: "completed",
        },
      ])

      setStats([
        { month: "Jan", orders: 28, revenue: 7350, satisfaction: 4.8 },
        { month: "Feb", orders: 32, revenue: 8420, satisfaction: 4.6 },
        { month: "Mar", orders: 29, revenue: 7890, satisfaction: 4.9 },
        { month: "Apr", orders: 35, revenue: 9180, satisfaction: 4.7 },
        { month: "May", orders: 31, revenue: 8150, satisfaction: 4.8 },
        { month: "Jun", orders: 33, revenue: 8640, satisfaction: 4.7 },
      ])

      setLoading(false)
    }, 1000)
  }, [customerId])

  if (loading || !customer) {
    return (
      <DashboardLayout currentPage="customers">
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

  const getActivityStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "in_transit":
        return "bg-blue-100 text-blue-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      case "completed":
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "dealership":
        return <Building className="h-4 w-4" />
      case "fleet":
        return <Truck className="h-4 w-4" />
      default:
        return <User className="h-4 w-4" />
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "quote":
        return <DollarSign className="h-4 w-4" />
      case "order":
        return <Package className="h-4 w-4" />
      case "invoice":
        return <CreditCard className="h-4 w-4" />
      case "communication":
        return <MessageSquare className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  return (
    <DashboardLayout currentPage="customers">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Customers", href: "/customers" },
            { label: customer?.name || customerId, href: `/customers/${customerId}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
                <Badge className={getStatusColor(customer.status)}>
                  {getTypeIcon(customer.type)}
                  <span className="ml-1">{customer.type.charAt(0).toUpperCase() + customer.type.slice(1)}</span>
                </Badge>
                <Badge className={getStatusColor(customer.status)}>
                  {customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
                </Badge>
                <div className="flex items-center space-x-1">
                  <Star className={`h-4 w-4 ${getRatingColor(customer.rating)}`} fill="currentColor" />
                  <span className={`font-medium ${getRatingColor(customer.rating)}`}>{customer.rating}</span>
                </div>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                {customer.totalOrders.toLocaleString()} orders • ${customer.totalSpent.toLocaleString()} total spent
              </p>
              <p className="text-sm text-gray-500">
                {customer.activeQuotes} active quotes • {customer.activeOrders} active orders • Account Manager:{" "}
                {customer.accountManager}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Customers
              </Button>
              <Button onClick={handleCreateQuote} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create Quote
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
                  <p className="text-2xl font-bold">{customer.totalOrders.toLocaleString()}</p>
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
                  <p className="text-sm text-gray-600">Total Spent</p>
                  <p className="text-2xl font-bold">${customer.totalSpent.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">Lifetime value</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={handleViewAllQuotes}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Quotes</p>
                  <p className="text-2xl font-bold text-orange-600">{customer.activeQuotes}</p>
                  <p className="text-xs text-blue-600 mt-1 flex items-center">
                    View all quotes <ExternalLink className="h-3 w-3 ml-1" />
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Payment Health</p>
                  <p className="text-2xl font-bold text-red-600">{customer.overdueInvoices}</p>
                  <p className="text-xs text-gray-500 mt-1">Overdue invoices</p>
                </div>
                {customer.overdueInvoices > 0 ? (
                  <AlertCircle className="h-8 w-8 text-red-600" />
                ) : (
                  <CreditCard className="h-8 w-8 text-green-600" />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="current-activity">Current Activity</TabsTrigger>
            <TabsTrigger value="order-history">Order History</TabsTrigger>
            <TabsTrigger value="billing">Billing & Payments</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Contact Information</CardTitle>
                    <Button onClick={handleAddContact} variant="outline" size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {customer.contacts.map((contact) => (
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
                                      <SelectItem value="Fleet Manager">Fleet Manager</SelectItem>
                                      <SelectItem value="Accounting">Accounting</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <Phone className="h-4 w-4 text-gray-500" />
                              <Input
                                value={contactForm.phone}
                                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                                className="font-medium"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <Mail className="h-4 w-4 text-gray-500" />
                              <Input
                                value={contactForm.email}
                                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                                className="font-medium"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={saveContact} className="bg-blue-600 hover:bg-blue-700 text-white mr-2">
                              <Save className="h-4 w-4 mr-2" />
                              Save
                            </Button>
                            <Button onClick={cancelEditingContact} variant="outline">
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <User className="h-4 w-4 text-gray-500" />
                            <span className="font-medium">{contact.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Phone className="h-4 w-4 text-gray-500" />
                            <span className="font-medium">{contact.phone}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Mail className="h-4 w-4 text-gray-500" />
                            <span className="font-medium">{contact.email}</span>
                          </div>
                          <div className="flex justify-end">
                            <Button onClick={() => startEditingContact(contact)} variant="outline">
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Button>
                            <Button onClick={() => handleMessageContact(contact)} variant="outline">
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Message
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
