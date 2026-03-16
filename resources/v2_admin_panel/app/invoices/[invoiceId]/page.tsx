"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import {
  ArrowLeft,
  Download,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  Eye,
  Edit,
  X,
  Trash2,
  Send,
  DollarSign,
  Save,
  Plus,
} from "lucide-react"

interface Invoice {
  id: string
  number: string
  status: "paid" | "unpaid" | "overdue" | "processing" | "voided"
  statusLabel: string
  issueDate: string
  dueDate: string
  paidDate?: string
  amount: number
  subtotal: number
  tax: number
  taxRate: number
  gst: number
  pst: number
  order: {
    id: string
    status: string
    vehicle: string
    route: string
  }
  lineItems: Array<{
    description: string
    details: string
    quantity: number
    unitPrice: number
    total: number
  }>
  customer: {
    name: string
    email: string
    phone: string
    company: string
    billingAddress: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
  }
  company: {
    name: string
    address: {
      street: string
      city: string
      province: string
      postalCode: string
      country: string
    }
    phone: string
    email: string
    taxId: string
  }
  payment?: {
    method: string
    reference: string
    processedDate: string
    amount: number
  }
  terms: string[]
  daysOverdue?: number
}

// Comprehensive sample invoice data matching the Finance page
const sampleInvoiceData: Record<string, Invoice> = {
  "INV-2025-001234": {
    id: "INV-2025-001234",
    number: "INV-2025-001234",
    status: "unpaid",
    statusLabel: "Unpaid",
    issueDate: "2025-01-16",
    dueDate: "2025-02-15",
    amount: 1850.0,
    subtotal: 1700.0,
    tax: 150.0,
    taxRate: 8.8,
    gst: 85.0,
    pst: 65.0,
    order: {
      id: "CF-2025-001236",
      status: "delivered",
      vehicle: "2023 Ford F-150",
      route: "Toronto, ON → Vancouver, BC",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2023 Ford F-150 - VIN: 1FTFW1ET5DFC10312",
        quantity: 1,
        unitPrice: 1700.0,
        total: 1700.0,
      },
    ],
    customer: {
      name: "John Smith",
      email: "john.smith@smithauto.com",
      phone: "(416) 555-0123",
      company: "Smith Auto Dealership",
      billingAddress: {
        street: "123 Business Ave",
        city: "Toronto",
        province: "ON",
        postalCode: "M5V 3A8",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "1680 Bd Marie-Victorin",
        city: "Longueuil",
        province: "QC",
        postalCode: "J4G 1A5",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $100,000 per vehicle",
    ],
  },
  "INV-2025-001235": {
    id: "INV-2025-001235",
    number: "INV-2025-001235",
    status: "overdue",
    statusLabel: "Overdue",
    issueDate: "2025-01-12",
    dueDate: "2025-01-27",
    amount: 1650.0,
    subtotal: 1515.0,
    tax: 135.0,
    taxRate: 8.9,
    gst: 75.75,
    pst: 59.25,
    daysOverdue: 5,
    order: {
      id: "CF-2025-001238",
      status: "delivered",
      vehicle: "2024 Tesla Model 3",
      route: "Montreal, QC → Toronto, ON",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2024 Tesla Model 3 - VIN: 5YJ3E1EA8PF123460",
        quantity: 1,
        unitPrice: 1515.0,
        total: 1515.0,
      },
    ],
    customer: {
      name: "Sarah Johnson",
      email: "sarah@metromotors.ca",
      phone: "(514) 555-2468",
      company: "Metro Motors",
      billingAddress: {
        street: "789 Auto Row",
        city: "Montreal",
        province: "QC",
        postalCode: "H2X 1Y4",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "1680 Bd Marie-Victorin",
        city: "Longueuil",
        province: "QC",
        postalCode: "J4G 1A5",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    terms: [
      "Payment is due within 15 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $100,000 per vehicle",
    ],
  },
  "INV-2025-001236": {
    id: "INV-2025-001236",
    number: "INV-2025-001236",
    status: "paid",
    statusLabel: "Paid",
    issueDate: "2025-01-25",
    dueDate: "2025-02-24",
    paidDate: "2025-01-23",
    amount: 2100.0,
    subtotal: 1930.0,
    tax: 170.0,
    taxRate: 8.8,
    gst: 96.5,
    pst: 73.5,
    order: {
      id: "CF-2025-001239",
      status: "delivered",
      vehicle: "2023 Mercedes C-Class",
      route: "Vancouver, BC → Calgary, AB",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2023 Mercedes C-Class - VIN: WDDGF4HB8PR123461",
        quantity: 1,
        unitPrice: 1930.0,
        total: 1930.0,
      },
    ],
    customer: {
      name: "Michael Chen",
      email: "michael@premiumauto.com",
      phone: "(604) 555-7890",
      company: "Premium Auto Group",
      billingAddress: {
        street: "456 Luxury Lane",
        city: "Vancouver",
        province: "BC",
        postalCode: "V6B 2N9",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "1680 Bd Marie-Victorin",
        city: "Longueuil",
        province: "QC",
        postalCode: "J4G 1A5",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    payment: {
      method: "Credit Card",
      reference: "ch_3N2K8L2eZvKYlo2C0987654321",
      processedDate: "2025-01-23",
      amount: 2100.0,
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $100,000 per vehicle",
    ],
  },
  "INV-2025-001237": {
    id: "INV-2025-001237",
    number: "INV-2025-001237",
    status: "processing",
    statusLabel: "Processing",
    issueDate: "2025-01-11",
    dueDate: "2025-02-10",
    amount: 1750.0,
    subtotal: 1610.0,
    tax: 140.0,
    taxRate: 8.7,
    gst: 80.5,
    pst: 59.5,
    order: {
      id: "CF-2025-001240",
      status: "delivered",
      vehicle: "2024 BMW X5",
      route: "Calgary, AB → Vancouver, BC",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2024 BMW X5 - VIN: 5UXCR6C0XP9123462",
        quantity: 1,
        unitPrice: 1610.0,
        total: 1610.0,
      },
    ],
    customer: {
      name: "David Wilson",
      email: "david@westcoastauto.ca",
      phone: "(403) 555-3691",
      company: "West Coast Automotive",
      billingAddress: {
        street: "321 Motor Blvd",
        city: "Calgary",
        province: "AB",
        postalCode: "T2P 1M4",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "1680 Bd Marie-Victorin",
        city: "Longueuil",
        province: "QC",
        postalCode: "J4G 1A5",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    payment: {
      method: "Bank Transfer",
      reference: "TXN-20250130-001",
      processedDate: "2025-01-30",
      amount: 1750.0,
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $100,000 per vehicle",
    ],
  },
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-orange-100 text-orange-800"
    case "overdue":
      return "bg-red-100 text-red-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "voided":
      return "bg-gray-100 text-gray-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function InvoiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const invoiceId = params.invoiceId as string
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [editingSection, setEditingSection] = useState<string | null>(null)

  // Modal states
  const [showProcessPayment, setShowProcessPayment] = useState(false)
  const [showVoidInvoice, setShowVoidInvoice] = useState(false)
  const [showSendReminder, setShowSendReminder] = useState(false)

  // Payment form state
  const [paymentForm, setPaymentForm] = useState({
    method: "",
    amount: 0,
    reference: "",
    notes: "",
  })

  // Void form state
  const [voidForm, setVoidForm] = useState({
    reason: "",
    notes: "",
  })

  useEffect(() => {
    const fetchInvoice = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const invoiceData = sampleInvoiceData[invoiceId]
      setInvoice(invoiceData || null)
      if (invoiceData) {
        setPaymentForm({
          method: "",
          amount: invoiceData.amount,
          reference: "",
          notes: "",
        })
      }
      setIsLoading(false)
    }

    fetchInvoice()
  }, [invoiceId])

  const handleBack = () => {
    router.push("/finance")
  }

  const handleViewOrder = () => {
    if (invoice?.order) {
      router.push(`/orders/${invoice.order.id}`)
    }
  }

  const handleDownloadPDF = () => {
    alert(`📄 Invoice PDF downloaded for ${invoiceId}`)
  }

  const handleEditSection = (section: string) => {
    setEditingSection(section)
  }

  const handleSaveSection = () => {
    console.log("Saving section:", editingSection)
    // In real app, this would update the invoice
    setEditingSection(null)
  }

  const handleCancelEdit = () => {
    setEditingSection(null)
  }

  const handleProcessPayment = () => {
    setShowProcessPayment(true)
  }

  const handleSendReminder = () => {
    setShowSendReminder(true)
  }

  const handleVoidInvoice = () => {
    setShowVoidInvoice(true)
  }

  const handlePaymentSubmit = () => {
    if (!paymentForm.method) {
      alert("Please select a payment method")
      return
    }
    if (!paymentForm.reference.trim()) {
      alert("Please enter a reference number")
      return
    }
    alert(`💰 Payment of $${paymentForm.amount.toLocaleString()} processed successfully via ${paymentForm.method}!`)
    setShowProcessPayment(false)
  }

  const handleVoidSubmit = () => {
    if (!voidForm.reason) {
      alert("Please select a reason for voiding")
      return
    }
    if (!voidForm.notes.trim()) {
      alert("Please provide additional notes")
      return
    }
    alert(`❌ Invoice voided successfully! Reason: ${voidForm.reason}`)
    setShowVoidInvoice(false)
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="finance">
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

  if (!invoice) {
    return (
      <DashboardLayout currentPage="finance">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Finance", href: "/finance" },
              { label: invoiceId, href: `/invoices/${invoiceId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Not Found</h1>
            <p className="text-gray-600 mb-6">The invoice you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Finance
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="finance">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Finance", href: "/finance" },
            { label: invoice.id, href: `/invoices/${invoice.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{invoice.number}</h1>
                <Badge className={`${getStatusColor(invoice.status)} text-sm px-3 py-1`}>{invoice.statusLabel}</Badge>
                {invoice.daysOverdue && (
                  <Badge className="bg-red-100 text-red-800 text-sm px-3 py-1">
                    {invoice.daysOverdue} days overdue
                  </Badge>
                )}
              </div>
              <p className="text-lg text-gray-700 mb-1">Order: {invoice.order.id}</p>
              <p className="text-sm text-gray-500">
                Issue Date: {new Date(invoice.issueDate).toLocaleDateString()} • Due Date:{" "}
                {new Date(invoice.dueDate).toLocaleDateString()}
                {invoice.paidDate && ` • Paid: ${new Date(invoice.paidDate).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Finance
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Details Section */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("invoice-details")}>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Invoice Details
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Company Info */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">From</h3>
                    <div className="space-y-2">
                      {editingSection === "invoice-details" ? (
                        <div className="space-y-3">
                          <Input defaultValue={invoice.company.name} placeholder="Company name" />
                          <Input defaultValue={invoice.company.address.street} placeholder="Street address" />
                          <div className="grid grid-cols-2 gap-2">
                            <Input defaultValue={invoice.company.address.city} placeholder="City" />
                            <Input defaultValue={invoice.company.address.province} placeholder="Province" />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Input defaultValue={invoice.company.address.postalCode} placeholder="Postal code" />
                            <Input defaultValue={invoice.company.address.country} placeholder="Country" />
                          </div>
                          <Input defaultValue={invoice.company.phone} placeholder="Phone" />
                          <Input defaultValue={invoice.company.email} placeholder="Email" />
                          <Input defaultValue={invoice.company.taxId} placeholder="Tax ID" />
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-gray-900">{invoice.company.name}</p>
                          <div className="text-sm text-gray-600">
                            <p>{invoice.company.address.street}</p>
                            <p>
                              {invoice.company.address.city}, {invoice.company.address.province}{" "}
                              {invoice.company.address.postalCode}
                            </p>
                            <p>{invoice.company.address.country}</p>
                          </div>
                          <div className="text-sm text-gray-600 mt-3">
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-2" />
                              {invoice.company.phone}
                            </div>
                            <div className="flex items-center mt-1">
                              <Mail className="h-4 w-4 mr-2" />
                              {invoice.company.email}
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 mt-2">Tax ID: {invoice.company.taxId}</p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div>
                    <div className="section-header" onClick={() => handleEditSection("bill-to")}>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Bill To</h3>
                      <Edit className="h-4 w-4 section-edit-icon" />
                    </div>
                    <div className="space-y-2">
                      {editingSection === "bill-to" ? (
                        <div className="space-y-3">
                          <Input defaultValue={invoice.customer.company} placeholder="Company name" />
                          <Input defaultValue={invoice.customer.name} placeholder="Contact name" />
                          <Input defaultValue={invoice.customer.email} placeholder="Email" />
                          <Input defaultValue={invoice.customer.phone} placeholder="Phone" />
                          <Input defaultValue={invoice.customer.billingAddress.street} placeholder="Street address" />
                          <div className="grid grid-cols-2 gap-2">
                            <Input defaultValue={invoice.customer.billingAddress.city} placeholder="City" />
                            <Input defaultValue={invoice.customer.billingAddress.province} placeholder="Province" />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              defaultValue={invoice.customer.billingAddress.postalCode}
                              placeholder="Postal code"
                            />
                            <Input defaultValue={invoice.customer.billingAddress.country} placeholder="Country" />
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-gray-900">{invoice.customer.company}</p>
                          <p className="text-gray-700">{invoice.customer.name}</p>
                          <div className="text-sm text-gray-600">
                            <p>{invoice.customer.billingAddress.street}</p>
                            <p>
                              {invoice.customer.billingAddress.city}, {invoice.customer.billingAddress.province}{" "}
                              {invoice.customer.billingAddress.postalCode}
                            </p>
                            <p>{invoice.customer.billingAddress.country}</p>
                          </div>
                          <div className="text-sm text-gray-600 mt-3">
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-2" />
                              {invoice.customer.phone}
                            </div>
                            <div className="flex items-center mt-1">
                              <Mail className="h-4 w-4 mr-2" />
                              {invoice.customer.email}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {(editingSection === "invoice-details" || editingSection === "bill-to") && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveSection} className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Related Order */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Related Order
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Order ID</p>
                      <p
                        className="text-lg font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                        onClick={handleViewOrder}
                      >
                        {invoice.order.id}
                      </p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">Delivered</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Vehicle</p>
                    <p className="text-sm text-gray-900">{invoice.order.vehicle}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Route</p>
                    <div className="flex items-center text-sm text-gray-900">
                      <MapPin className="h-4 w-4 mr-1" />
                      {invoice.order.route}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleViewOrder}>
                    <Eye className="h-4 w-4 mr-2" />
                    View Order Details
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Services Section */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("services")}>
                  <CardTitle className="flex items-center">
                    <DollarSign className="h-5 w-5 mr-2" />
                    Services
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="text-center py-3 px-3 text-xs font-medium text-gray-500 uppercase">Qty</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                        <th className="text-right py-3 px-3 text-xs font-medium text-gray-500 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.lineItems.map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="py-3 px-3">
                            {editingSection === "services" ? (
                              <div className="space-y-2">
                                <Input defaultValue={item.description} placeholder="Description" className="text-sm" />
                                <Input defaultValue={item.details} placeholder="Details" className="text-xs" />
                              </div>
                            ) : (
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.description}</p>
                                <p className="text-xs text-gray-500">{item.details}</p>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {editingSection === "services" ? (
                              <Input type="number" defaultValue={item.quantity} className="w-16 text-center text-sm" />
                            ) : (
                              <span className="text-sm text-gray-900">{item.quantity}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {editingSection === "services" ? (
                              <Input type="number" defaultValue={item.unitPrice} className="w-24 text-right text-sm" />
                            ) : (
                              <span className="text-sm text-gray-900">${item.unitPrice.toLocaleString()}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right text-sm font-medium text-gray-900">
                            ${item.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="bg-gray-50 p-4 mt-4">
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal:</span>
                      {editingSection === "services" ? (
                        <Input type="number" defaultValue={invoice.subtotal} className="w-24 text-right text-sm" />
                      ) : (
                        <span className="text-gray-900">${invoice.subtotal.toLocaleString()}</span>
                      )}
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">GST (5%):</span>
                      <span className="text-gray-900">${invoice.gst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">PST (3%):</span>
                      <span className="text-gray-900">${invoice.pst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-gray-600">Total Tax:</span>
                      <span className="text-gray-900">${invoice.tax.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-semibold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">${invoice.amount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {editingSection === "services" && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveSection} className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Terms and Conditions */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("terms")}>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Terms & Conditions
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon" />
                </div>
              </CardHeader>
              <CardContent>
                {editingSection === "terms" ? (
                  <div className="space-y-3">
                    {invoice.terms.map((term, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <span className="text-gray-400 mt-2">•</span>
                        <Input defaultValue={term} className="flex-1 text-sm" />
                        <Button variant="ghost" size="sm" className="mt-1">
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Term
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-2 text-sm text-gray-600">
                    {invoice.terms.map((term, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-gray-400 mr-2">•</span>
                        {term}
                      </li>
                    ))}
                  </ul>
                )}

                {editingSection === "terms" && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveSection} className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("invoice-summary")}>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Invoice Summary
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Invoice:</span>
                    {editingSection === "invoice-summary" ? (
                      <Input defaultValue={invoice.number} className="w-32 text-sm text-right" />
                    ) : (
                      <span className="text-sm font-medium">{invoice.number}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Issue Date:</span>
                    {editingSection === "invoice-summary" ? (
                      <Input type="date" defaultValue={invoice.issueDate} className="w-32 text-sm" />
                    ) : (
                      <span className="text-sm text-gray-900">{new Date(invoice.issueDate).toLocaleDateString()}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Due Date:</span>
                    {editingSection === "invoice-summary" ? (
                      <Input type="date" defaultValue={invoice.dueDate} className="w-32 text-sm" />
                    ) : (
                      <span className="text-sm text-gray-900">{new Date(invoice.dueDate).toLocaleDateString()}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    {editingSection === "invoice-summary" ? (
                      <Input type="number" defaultValue={invoice.amount} className="w-32 text-sm text-right" />
                    ) : (
                      <span className="text-lg font-bold text-gray-900">${invoice.amount.toLocaleString()}</span>
                    )}
                  </div>
                </div>

                {editingSection === "invoice-summary" && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveSection} className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Status */}
            <Card
              className={`${invoice.status === "paid" ? "border-green-200" : invoice.status === "overdue" ? "border-red-200" : "border-orange-200"}`}
            >
              <CardHeader>
                <div className="section-header" onClick={() => handleEditSection("payment-status")}>
                  <CardTitle className="flex items-center">
                    {invoice.status === "paid" ? (
                      <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                    ) : invoice.status === "overdue" ? (
                      <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
                    ) : (
                      <Clock className="h-5 w-5 mr-2 text-orange-600" />
                    )}
                    Payment Status
                  </CardTitle>
                  <Edit className="h-4 w-4 section-edit-icon" />
                </div>
              </CardHeader>
              <CardContent>
                {editingSection === "payment-status" ? (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="paymentStatus">Status</Label>
                      <Select defaultValue={invoice.status}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unpaid">Unpaid</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="voided">Voided</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {invoice.payment && (
                      <>
                        <div>
                          <Label htmlFor="paymentMethod">Payment Method</Label>
                          <Input defaultValue={invoice.payment.method} />
                        </div>
                        <div>
                          <Label htmlFor="paymentReference">Reference</Label>
                          <Input defaultValue={invoice.payment.reference} />
                        </div>
                        <div>
                          <Label htmlFor="paymentDate">Payment Date</Label>
                          <Input type="date" defaultValue={invoice.payment.processedDate} />
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <Badge className={`${getStatusColor(invoice.status)} text-sm px-3 py-1 mb-3`}>
                      {invoice.statusLabel}
                    </Badge>

                    {invoice.status === "paid" && invoice.payment && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="space-y-2">
                          <div className="flex items-center text-green-800">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">Payment Received</span>
                          </div>
                          <div className="text-sm text-green-700">
                            <p>Amount: ${invoice.payment.amount.toLocaleString()}</p>
                            <p>Method: {invoice.payment.method}</p>
                            <p>Date: {new Date(invoice.payment.processedDate).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {invoice.status === "overdue" && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="flex items-center text-red-800">
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment Overdue</span>
                        </div>
                        <p className="text-sm text-red-700 mt-1">
                          This invoice is {invoice.daysOverdue} days past due. Please make payment to avoid additional
                          fees.
                        </p>
                      </div>
                    )}

                    {invoice.status === "processing" && invoice.payment && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="space-y-2">
                          <div className="flex items-center text-blue-800">
                            <Clock className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">Payment Processing</span>
                          </div>
                          <div className="text-sm text-blue-700">
                            <p>Amount: ${invoice.payment.amount.toLocaleString()}</p>
                            <p>Method: {invoice.payment.method}</p>
                            <p>Reference: {invoice.payment.reference}</p>
                            <p>Processing since: {new Date(invoice.payment.processedDate).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {invoice.status === "unpaid" && (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <div className="flex items-center text-orange-800">
                          <Clock className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment Pending</span>
                        </div>
                        <p className="text-sm text-orange-700 mt-1">
                          Payment is due by {new Date(invoice.dueDate).toLocaleDateString()}.
                        </p>
                      </div>
                    )}
                  </>
                )}

                {editingSection === "payment-status" && (
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveSection} className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admin Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Admin Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button onClick={handleDownloadPDF} variant="outline" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>

                {invoice.status !== "paid" && (
                  <Button onClick={handleProcessPayment} className="w-full bg-green-600 hover:bg-green-700">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Process Payment
                  </Button>
                )}

                <Button onClick={handleSendReminder} variant="outline" className="w-full justify-start bg-transparent">
                  <Send className="h-4 w-4 mr-2" />
                  Send Payment Reminder
                </Button>

                {invoice.status !== "voided" && (
                  <Button
                    onClick={handleVoidInvoice}
                    variant="outline"
                    className="w-full justify-start bg-transparent text-red-600 hover:text-red-700"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Void Invoice
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Enhanced Process Payment Modal */}
        <Dialog open={showProcessPayment} onOpenChange={setShowProcessPayment}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Process Payment - {invoice.number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="text-center">
                  <p className="text-sm font-medium text-green-800">Amount Due</p>
                  <p className="text-2xl font-bold text-green-900">${invoice.amount.toLocaleString()}</p>
                </div>
              </div>

              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select
                  value={paymentForm.method}
                  onValueChange={(value) => setPaymentForm({ ...paymentForm, method: value })}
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
                <Label htmlFor="paymentAmount">Amount</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="Enter payment amount"
                />
              </div>

              <div>
                <Label htmlFor="paymentReference">Reference</Label>
                <Input
                  id="paymentReference"
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                  placeholder="Enter reference number"
                />
              </div>

              <div>
                <Label htmlFor="paymentNotes">Notes (Optional)</Label>
                <Textarea
                  id="paymentNotes"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowProcessPayment(false)}>
                  Cancel
                </Button>
                <Button onClick={handlePaymentSubmit} className="bg-green-600 hover:bg-green-700">
                  Process Payment
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Send Reminder Modal */}
        <Dialog open={showSendReminder} onOpenChange={setShowSendReminder}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Send Payment Reminder</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="reminderType">Reminder Type</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select reminder type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                    <SelectItem value="phone">Phone Call</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="reminderMessage">Message</Label>
                <Textarea
                  id="reminderMessage"
                  placeholder="Enter reminder message..."
                  defaultValue={`Dear ${invoice.customer.name},\n\nThis is a friendly reminder that invoice ${invoice.number} for $${invoice.amount.toLocaleString()} is due on ${new Date(invoice.dueDate).toLocaleDateString()}.\n\nPlease process payment at your earliest convenience.\n\nThank you,\nCentral Fleet Transport`}
                  rows={6}
                />
              </div>
              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowSendReminder(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    alert("📧 Payment reminder sent successfully!")
                    setShowSendReminder(false)
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Send Reminder
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Enhanced Void Invoice Modal */}
        <Dialog open={showVoidInvoice} onOpenChange={setShowVoidInvoice}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Void Invoice</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-center text-red-800">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  <span className="text-sm font-medium">Warning</span>
                </div>
                <p className="text-sm text-red-700 mt-1">
                  Are you sure you want to void this invoice? This action cannot be undone.
                </p>
              </div>

              <div>
                <Label htmlFor="voidReason">Void Reason *</Label>
                <Select value={voidForm.reason} onValueChange={(value) => setVoidForm({ ...voidForm, reason: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="duplicate">Duplicate Invoice</SelectItem>
                    <SelectItem value="error">Invoice Error</SelectItem>
                    <SelectItem value="cancelled_order">Order Cancelled</SelectItem>
                    <SelectItem value="customer_request">Customer Request</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="voidNotes">Additional Notes *</Label>
                <Textarea
                  id="voidNotes"
                  value={voidForm.notes}
                  onChange={(e) => setVoidForm({ ...voidForm, notes: e.target.value })}
                  placeholder="Please provide detailed reason for voiding this invoice..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowVoidInvoice(false)}>
                  Cancel
                </Button>
                <Button onClick={handleVoidSubmit} className="bg-red-600 hover:bg-red-700">
                  Void Invoice
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
