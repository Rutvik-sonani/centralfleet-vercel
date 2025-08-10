"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
  Key,
  UserPlus,
  Ban,
  AlertTriangle,
  CheckCircle,
  History,
  Download,
  Eye,
  FileText,
  Clock,
} from "lucide-react"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import AddContactModal from "@/components/modals/add-contact-modal"
import MessageContactModal from "@/components/modals/message-contact-modal"
import AddAddressModal from "@/components/modals/add-address-modal"
import CustomerEditSectionModal from "@/components/modals/customer-edit-section-modal"
import { AddressItem } from "@/components/ui/address-item"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
}

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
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
  creditStatus: string
  preferredService: string
  portalAccess: {
    status: "active" | "inactive" | "suspended"
    lastLogin: string
    userCount: number
  }
  contacts: Contact[]
  savedAddresses: SavedAddress[]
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

interface CustomerInvoice {
  id: string
  invoice_number: string
  order_id: string
  amount: number
  due_date: string
  issue_date: string
  payment_status: "unpaid" | "paid" | "overdue" | "processing"
}

export default function CustomerDetailPage() {
  const params = useParams()
  const customerId = params.id as string
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [recentOrders, setRecentOrders] = useState<CustomerOrder[]>([])
  const [stats, setStats] = useState<CustomerStats[]>([])
  const [currentActivity, setCurrentActivity] = useState<CurrentActivity[]>([])
  const [customerInvoices, setCustomerInvoices] = useState<CustomerInvoice[]>([])
  const [loading, setLoading] = useState(true)

  const router = useRouter()

  // Edit states
  const [editingContact, setEditingContact] = useState<string | null>(null)
  const [addContactModalOpen, setAddContactModalOpen] = useState(false)
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedContact, setSelectedContact] = useState<any>(null)
  const [addAddressModalOpen, setAddAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null)
  const [editSectionModalOpen, setEditSectionModalOpen] = useState(false)
  const [editingSection, setEditingSection] = useState<string>("")

  // Invoice management states
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [showBulkPayment, setShowBulkPayment] = useState(false)
  const [showPullStatement, setShowPullStatement] = useState(false)

  // Bulk payment form
  const [bulkPaymentForm, setBulkPaymentForm] = useState({
    method: "",
    reference: "",
    paymentDate: new Date().toISOString().split("T")[0],
  })

  // Statement form
  const [statementForm, setStatementForm] = useState({
    fromDate: "",
    toDate: "",
    deliveryMethod: "download",
  })

  // Form states
  const [contactForm, setContactForm] = useState<Contact>({} as Contact)

  const handleBack = () => {
    router.push("/admin/customers")
  }

  const handleViewAllOrders = () => {
    router.push(`/admin/orders?customer=${encodeURIComponent(customer?.name || "")}`)
  }

  const handleViewAllQuotes = () => {
    router.push(`/admin/quotes?customer=${encodeURIComponent(customer?.name || "")}`)
  }

  const handleCreateQuote = () => {
    router.push(`/admin/quotes/new?customer=${customerId}`)
  }

  const handleAddContact = () => {
    setAddContactModalOpen(true)
  }

  const handleMessageContact = (contact: any) => {
    setSelectedContact(contact)
    setMessageModalOpen(true)
  }

  const handleEmailCustomer = () => {
    const primaryContact = customer?.contacts.find((c) => c.isPrimary)
    if (primaryContact) {
      window.location.href = `mailto:${primaryContact.email}?subject=Central Fleet - ${customer?.name}`
    }
  }

  const handleAddAddress = () => {
    setEditingAddress(null)
    setAddAddressModalOpen(true)
  }

  const handleEditAddress = (address: SavedAddress) => {
    setEditingAddress(address)
    setAddAddressModalOpen(true)
  }

  const handleDeleteAddress = (address: SavedAddress) => {
    if (customer) {
      const updatedAddresses = customer.savedAddresses.filter((addr) => addr.id !== address.id)
      setCustomer({ ...customer, savedAddresses: updatedAddresses })
    }
  }

  const handleSaveAddress = (address: SavedAddress) => {
    if (customer) {
      let updatedAddresses = [...customer.savedAddresses]

      if (editingAddress) {
        // Update existing address
        updatedAddresses = updatedAddresses.map((addr) => (addr.id === editingAddress.id ? address : addr))
      } else {
        // Add new address
        updatedAddresses.push(address)
      }

      // Handle main location logic
      if (address.isMain) {
        updatedAddresses = updatedAddresses.map((addr) => ({
          ...addr,
          isMain: addr.id === address.id,
        }))
      }

      setCustomer({ ...customer, savedAddresses: updatedAddresses })
    }
    setAddAddressModalOpen(false)
    setEditingAddress(null)
  }

  const handleEditSection = (section: string) => {
    setEditingSection(section)
    setEditSectionModalOpen(true)
  }

  const handleSaveSection = (updatedData: any) => {
    if (customer) {
      setCustomer({ ...customer, ...updatedData })
    }
    setEditSectionModalOpen(false)
    setEditingSection("")
  }

  // Invoice management functions
  const toggleInvoiceSelection = (invoiceId: string) => {
    setSelectedInvoices((prev) =>
      prev.includes(invoiceId) ? prev.filter((id) => id !== invoiceId) : [...prev, invoiceId],
    )
  }

  const toggleAllInvoices = () => {
    setSelectedInvoices(selectedInvoices.length === customerInvoices.length ? [] : customerInvoices.map((i) => i.id))
  }

  const handleBulkPayment = () => {
    if (selectedInvoices.length === 0) {
      alert("Please select invoices first")
      return
    }
    setShowBulkPayment(true)
  }

  const handlePullStatement = () => {
    setShowPullStatement(true)
  }

  const handleExportCSV = () => {
    alert("📊 Invoice data exported to CSV")
  }

  const handleBulkPaymentSubmit = () => {
    if (!bulkPaymentForm.method) {
      alert("Please select a payment method")
      return
    }
    if (!bulkPaymentForm.reference.trim()) {
      alert("Please enter a reference number")
      return
    }

    const totalAmount = selectedInvoices.reduce((sum, invoiceId) => {
      const invoice = customerInvoices.find((i) => i.id === invoiceId)
      return sum + (invoice?.amount || 0)
    }, 0)

    alert(`💰 ${selectedInvoices.length} invoices marked as paid! Total: $${totalAmount.toLocaleString()}`)
    setShowBulkPayment(false)
    setSelectedInvoices([])
  }

  const handleStatementSubmit = () => {
    if (!statementForm.fromDate || !statementForm.toDate) {
      alert("Please select date range")
      return
    }

    if (statementForm.deliveryMethod === "download") {
      alert("📄 Customer statement generated and downloaded")
    } else {
      alert("📧 Customer statement sent via email")
    }
    setShowPullStatement(false)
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

  useEffect(() => {
    // Simulate API call - using reference data structure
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
        lastOrderDate: "2024-01-15T14:30:00Z",
        joinedDate: "2022-03-15",
        accountManager: "Mike Rodriguez",
        activeQuotes: 3,
        activeOrders: 5,
        overdueInvoices: 1,
        paymentVelocity: 28,
        creditStatus: "Good",
        preferredService: "Mixed",
        portalAccess: {
          status: "active",
          lastLogin: "3 days ago",
          userCount: 4,
        },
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
        savedAddresses: [
          {
            id: "1",
            label: "Main Location",
            address: "456 Dealer Blvd, Austin, TX 78701",
            isMain: true,
          },
          {
            id: "2",
            label: "North Branch",
            address: "789 Commerce St, Austin, TX 78702",
            isMain: false,
          },
          {
            id: "3",
            label: "Service Center",
            address: "123 Industrial Way, Austin, TX 78703",
            isMain: false,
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

      setCustomerInvoices([
        {
          id: "INV-001",
          invoice_number: "INV-2025-001234",
          order_id: "CF-2025-001236",
          amount: 1850.0,
          due_date: "2025-02-15",
          issue_date: "2025-01-16",
          payment_status: "unpaid",
        },
        {
          id: "INV-002",
          invoice_number: "INV-2025-001235",
          order_id: "CF-2025-001238",
          amount: 1650.0,
          due_date: "2025-01-27",
          issue_date: "2025-01-12",
          payment_status: "overdue",
        },
        {
          id: "INV-003",
          invoice_number: "INV-2025-001236",
          order_id: "CF-2025-001239",
          amount: 2100.0,
          due_date: "2025-02-24",
          issue_date: "2025-01-25",
          payment_status: "paid",
        },
        {
          id: "INV-004",
          invoice_number: "INV-2025-001237",
          order_id: "CF-2025-001240",
          amount: 1750.0,
          due_date: "2025-02-10",
          issue_date: "2025-01-11",
          payment_status: "processing",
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

  const getInvoiceStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800"
      case "unpaid":
        return "bg-orange-100 text-orange-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      case "processing":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getInvoiceStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="h-3 w-3" />
      case "unpaid":
        return <Clock className="h-3 w-3" />
      case "overdue":
        return <AlertTriangle className="h-3 w-3" />
      case "processing":
        return <Clock className="h-3 w-3" />
      default:
        return <FileText className="h-3 w-3" />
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

  const getCreditStatusColor = (status: string) => {
    switch (status) {
      case "Good":
        return "text-green-600"
      case "Watch":
        return "text-yellow-600"
      case "Hold":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  const getPortalStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600"
      case "inactive":
        return "text-gray-600"
      case "suspended":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <DashboardLayout currentPage="customers">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Customers", href: "/admin/customers" },
            { label: customer?.name || customerId, href: `/admin/customers/${customerId}` },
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
                Customer ID: {customer.id} | {customer.totalOrders.toLocaleString()} orders • $
                {customer.totalSpent.toLocaleString()} total spent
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
                    <Button variant="outline" size="sm" onClick={handleAddContact}>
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
                        // View mode with section-level hover edit
                        <>
                          <div className="contact-card-header" onClick={() => startEditingContact(contact)}>
                            <div className="flex items-center space-x-3">
                              <User className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="font-medium text-gray-900">{contact.name}</p>
                                <div className="flex items-center space-x-2 mt-1">
                                  <Badge
                                    variant={contact.isPrimary ? "secondary" : "outline"}
                                    className="text-xs px-2 py-0.5"
                                  >
                                    {contact.role}
                                  </Badge>
                                  <Badge
                                    variant={contact.id === "1" || contact.id === "2" ? "secondary" : "outline"}
                                    className={`text-xs px-2 py-0.5 ${
                                      contact.id === "1" || contact.id === "2"
                                        ? "bg-green-100 text-green-800"
                                        : "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {contact.id === "1" || contact.id === "2" ? (
                                      <>
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Portal User
                                      </>
                                    ) : (
                                      <>
                                        <X className="h-3 w-3 mr-1" />
                                        No Access
                                      </>
                                    )}
                                  </Badge>
                                </div>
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
                            {contact.id === "1" || contact.id === "2" ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => alert(`Password reset sent to ${contact.name}`)}
                                >
                                  <Key className="h-4 w-4 mr-1" />
                                  Reset Password
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (confirm(`Remove portal access for ${contact.name}? This cannot be undone.`)) {
                                      alert(`Portal access revoked for ${contact.name}`)
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Ban className="h-4 w-4 mr-1" />
                                  Revoke Access
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  if (
                                    confirm(`Send portal access invitation to ${contact.name} at ${contact.email}?`)
                                  ) {
                                    alert(`Portal invitation sent to ${contact.name}`)
                                  }
                                }}
                              >
                                <Mail className="h-4 w-4 mr-1" />
                                Send Login
                              </Button>
                            )}
                          </div>
                        </>
                      )}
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
                    <span className="text-sm text-gray-600">Customer ID:</span>
                    <span className="text-sm font-medium">{customer.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Account Type:</span>
                    <span className="text-sm font-medium">
                      {customer.type.charAt(0).toUpperCase() + customer.type.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Credit Status:</span>
                    <span className={`text-sm font-medium ${getCreditStatusColor(customer.creditStatus)}`}>
                      {customer.creditStatus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Payment Terms:</span>
                    <span className="text-sm font-medium">{customer.paymentTerms}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Joined:</span>
                    <span className="text-sm font-medium">{customer.joinedDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Order:</span>
                    <span className="text-sm font-medium">{new Date(customer.lastOrderDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Preferred Service:</span>
                    <span className="text-sm font-medium">{customer.preferredService}</span>
                  </div>

                  {/* Portal Status Section */}
                  <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-600">Portal Status:</span>
                      <span
                        className={`text-sm font-medium flex items-center ${getPortalStatusColor(customer.portalAccess.status)}`}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {customer.portalAccess.status.charAt(0).toUpperCase() + customer.portalAccess.status.slice(1)} (
                        {customer.portalAccess.userCount} users)
                      </span>
                    </div>
                    <div className="flex justify-between mb-3">
                      <span className="text-sm text-gray-600">Last Activity:</span>
                      <span className="text-sm font-medium">{customer.portalAccess.lastLogin}</span>
                    </div>

                    {/* Saved Addresses Section */}
                    <div className="border-t pt-4 mt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium text-gray-900">Saved Addresses:</h4>
                        <Button variant="outline" size="sm" onClick={handleAddAddress}>
                          <Plus className="h-4 w-4 mr-1" />
                          Add Address
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {customer.savedAddresses.map((address) => (
                          <AddressItem
                            key={address.id}
                            address={address}
                            onEdit={handleEditAddress}
                            onDelete={handleDeleteAddress}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Organization Controls */}
                    <div className="border-t pt-4 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-red-600 hover:text-red-700 bg-transparent"
                        onClick={() => {
                          const reason = prompt("Please provide a reason for suspension:")
                          if (reason) {
                            if (
                              confirm(
                                `This will suspend portal access for all ${customer.portalAccess.userCount} users. Continue?`,
                              )
                            ) {
                              alert(`Organization suspended. Reason: ${reason}`)
                            }
                          }
                        }}
                      >
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        Suspend Organization
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Preferred Carriers */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("carriers")}>
                  <CardTitle>Preferred Carriers</CardTitle>
                  <Edit className="section-edit-icon h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-2">Preferred Carriers</h4>
                    <div className="flex flex-wrap gap-2">
                      {customer.preferredCarriers.map((carrier) => (
                        <Badge key={carrier} variant="secondary">
                          {carrier}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Button
                    variant="outline"
                    onClick={handleAddContact}
                    className="flex items-center space-x-2 bg-transparent"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Add New Contact</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleEmailCustomer}
                    className="flex items-center space-x-2 bg-transparent"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Email Customer</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleViewAllOrders}
                    className="flex items-center space-x-2 bg-transparent"
                  >
                    <History className="h-4 w-4" />
                    <span>View Order History</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="current-activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Current Activity</CardTitle>
                <CardDescription>Recent quotes, orders, and communications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {currentActivity.map((activity) => (
                    <div key={activity.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          {getActivityIcon(activity.type)}
                          <div>
                            <h4 className="font-medium text-gray-900">{activity.title}</h4>
                            <p className="text-sm text-gray-600">{activity.description}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={getActivityStatusColor(activity.status)}>
                            {activity.status.replace("_", " ").charAt(0).toUpperCase() +
                              activity.status.replace("_", " ").slice(1)}
                          </Badge>
                          {activity.amount && (
                            <p className="text-sm font-medium mt-1">${activity.amount.toLocaleString()}</p>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">{activity.date}</p>
                    </div>
                  ))}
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
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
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

          <TabsContent value="billing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Billing & Payment Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Credit Limit:</span>
                      <span className="text-sm font-medium">${customer.creditLimit.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Current Balance:</span>
                      <span className="text-sm font-medium">${customer.currentBalance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Available Credit:</span>
                      <span className="text-sm font-medium text-green-600">
                        ${(customer.creditLimit - customer.currentBalance).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Payment Terms:</span>
                      <span className="text-sm font-medium">{customer.paymentTerms}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Overdue Invoices:</span>
                      <span
                        className={`text-sm font-medium ${customer.overdueInvoices > 0 ? "text-red-600" : "text-green-600"}`}
                      >
                        {customer.overdueInvoices}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Avg Payment Time:</span>
                      <span className="text-sm font-medium">{customer.paymentVelocity} days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Credit Status:</span>
                      <span className={`text-sm font-medium ${getCreditStatusColor(customer.creditStatus)}`}>
                        {customer.creditStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Customer Invoices Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Customer Invoices</CardTitle>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={handlePullStatement}>
                      <FileText className="h-4 w-4 mr-2" />
                      Pull Statement
                    </Button>
                    {selectedInvoices.length > 0 && (
                      <Button variant="outline" size="sm" onClick={handleBulkPayment}>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Mark Multiple as Paid
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={handleExportCSV}>
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          <input
                            type="checkbox"
                            checked={selectedInvoices.length === customerInvoices.length && customerInvoices.length > 0}
                            onChange={toggleAllInvoices}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Invoice #
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Order ID
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Due Date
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
                      {customerInvoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className={`hover:bg-gray-50 h-16 ${selectedInvoices.includes(invoice.id) ? "bg-blue-50" : ""}`}
                        >
                          <td className="py-3 px-6">
                            <input
                              type="checkbox"
                              checked={selectedInvoices.includes(invoice.id)}
                              onChange={() => toggleInvoiceSelection(invoice.id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => router.push(`/admin/invoices/${invoice.invoice_number}`)}
                            >
                              {invoice.invoice_number}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={() => router.push(`/admin/orders/${invoice.order_id}`)}
                            >
                              {invoice.order_id}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <p className="text-sm font-medium text-gray-900">${invoice.amount.toLocaleString()}</p>
                          </td>
                          <td className="py-3 px-6">
                            <p
                              className={`text-sm ${
                                invoice.payment_status === "overdue" ? "text-red-600 font-medium" : "text-gray-900"
                              }`}
                            >
                              {invoice.due_date}
                            </p>
                          </td>
                          <td className="py-3 px-6">
                            <Badge
                              className={`${getInvoiceStatusColor(invoice.payment_status)} text-xs px-2 py-1 flex items-center space-x-1 w-fit`}
                            >
                              {getInvoiceStatusIcon(invoice.payment_status)}
                              <span>
                                {invoice.payment_status.charAt(0).toUpperCase() + invoice.payment_status.slice(1)}
                              </span>
                            </Badge>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/admin/invoices/${invoice.invoice_number}`)}
                                title="View Details"
                                className="h-8 px-3 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Download PDF"
                                className="h-8 px-3 text-xs bg-transparent"
                                onClick={() => alert(`📄 Invoice PDF downloaded for ${invoice.invoice_number}`)}
                              >
                                <Download className="h-3 w-3" />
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
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Customer Analytics</CardTitle>
                <CardDescription>Performance metrics and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.map((stat) => (
                    <div key={stat.month} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{stat.month}</span>
                        <span>
                          {stat.orders} orders • ${stat.revenue.toLocaleString()} revenue • {stat.satisfaction}{" "}
                          satisfaction
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(stat.satisfaction / 5) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Address Modal */}
      {addAddressModalOpen && (
        <AddAddressModal
          isOpen={addAddressModalOpen}
          onClose={() => {
            setAddAddressModalOpen(false)
            setEditingAddress(null)
          }}
          onSave={handleSaveAddress}
          existingAddresses={customer.savedAddresses}
          editingAddress={editingAddress}
        />
      )}

      {/* Edit Section Modal */}
      {editSectionModalOpen && (
        <CustomerEditSectionModal
          isOpen={editSectionModalOpen}
          onClose={() => {
            setEditSectionModalOpen(false)
            setEditingSection("")
          }}
          section={editingSection as 'info' | 'billing' | 'notes'}
          customerData={customer}
          onSave={handleSaveSection}
        />
      )}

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

      {/* Bulk Payment Modal */}
      <Dialog open={showBulkPayment} onOpenChange={setShowBulkPayment}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Multiple Invoices as Paid</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-800">Selected Invoices ({selectedInvoices.length}):</p>
              <p className="text-xs text-blue-700 mt-1">
                {selectedInvoices
                  .map((id) => {
                    const invoice = customerInvoices.find((i) => i.id === id)
                    return invoice?.invoice_number
                  })
                  .join(", ")}
              </p>
              <p className="text-lg font-bold text-blue-900 mt-2">
                Total Amount: $
                {selectedInvoices
                  .reduce((sum, id) => {
                    const invoice = customerInvoices.find((i) => i.id === id)
                    return sum + (invoice?.amount || 0)
                  }, 0)
                  .toLocaleString()}
              </p>
            </div>

            <div>
              <Label htmlFor="bulkPaymentMethod">Payment Method</Label>
              <Select
                value={bulkPaymentForm.method}
                onValueChange={(value) => setBulkPaymentForm({ ...bulkPaymentForm, method: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="bulkReference">Reference</Label>
              <Input
                id="bulkReference"
                value={bulkPaymentForm.reference}
                onChange={(e) => setBulkPaymentForm({ ...bulkPaymentForm, reference: e.target.value })}
                placeholder="Enter reference number"
              />
            </div>

            <div>
              <Label htmlFor="bulkPaymentDate">Payment Date</Label>
              <Input
                id="bulkPaymentDate"
                type="date"
                value={bulkPaymentForm.paymentDate}
                onChange={(e) => setBulkPaymentForm({ ...bulkPaymentForm, paymentDate: e.target.value })}
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowBulkPayment(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkPaymentSubmit} className="bg-green-600 hover:bg-green-700">
                Mark as Paid
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pull Statement Modal */}
      <Dialog open={showPullStatement} onOpenChange={setShowPullStatement}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Customer Statement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="fromDate">From</Label>
              <Input
                id="fromDate"
                type="date"
                value={statementForm.fromDate}
                onChange={(e) => setStatementForm({ ...statementForm, fromDate: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="toDate">To</Label>
              <Input
                id="toDate"
                type="date"
                value={statementForm.toDate}
                onChange={(e) => setStatementForm({ ...statementForm, toDate: e.target.value })}
              />
            </div>

            <div>
              <Label>Delivery Method</Label>
              <div className="space-y-2 mt-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="download"
                    name="deliveryMethod"
                    value="download"
                    checked={statementForm.deliveryMethod === "download"}
                    onChange={(e) => setStatementForm({ ...statementForm, deliveryMethod: e.target.value })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="download" className="text-sm">
                    Download PDF
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="email"
                    name="deliveryMethod"
                    value="email"
                    checked={statementForm.deliveryMethod === "email"}
                    onChange={(e) => setStatementForm({ ...statementForm, deliveryMethod: e.target.value })}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <Label htmlFor="email" className="text-sm">
                    Email to Customer
                  </Label>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowPullStatement(false)}>
                Cancel
              </Button>
              <Button onClick={handleStatementSubmit} className="bg-blue-600 hover:bg-blue-700">
                Generate Statement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}