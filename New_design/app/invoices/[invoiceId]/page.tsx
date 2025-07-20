"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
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
  MessageCircle,
  Eye,
} from "lucide-react"

interface Invoice {
  id: string
  number: string
  status: "paid" | "unpaid" | "overdue" | "processing"
  statusLabel: string
  issueDate: string
  dueDate: string
  paidDate?: string
  amount: number
  subtotal: number
  tax: number
  taxRate: number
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
}

// Comprehensive sample invoice data
const sampleInvoiceData: Record<string, Invoice> = {
  "INV-2025-001234": {
    id: "INV-2025-001234",
    number: "INV-2025-001234",
    status: "paid",
    statusLabel: "Paid",
    issueDate: "March 25, 2025",
    dueDate: "April 15, 2025",
    paidDate: "March 28, 2025",
    amount: 1250.0,
    subtotal: 1150.0,
    tax: 100.0,
    taxRate: 8.7,
    order: {
      id: "CF-2025-001234",
      status: "delivered",
      vehicle: "2023 Honda Civic",
      route: "Toronto, ON → Vancouver, BC",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2023 Honda Civic - Open Transport",
        quantity: 1,
        unitPrice: 1150.0,
        total: 1150.0,
      },
    ],
    customer: {
      name: "John Smith",
      email: "john.smith@dealership.com",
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
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    payment: {
      method: "Credit Card",
      reference: "ch_3N2K8L2eZvKYlo2C0123456789",
      processedDate: "March 28, 2025",
      amount: 1250.0,
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $100,000 per vehicle",
    ],
  },
  "INV-2025-001236": {
    id: "INV-2025-001236",
    number: "INV-2025-001236",
    status: "unpaid",
    statusLabel: "Unpaid",
    issueDate: "March 16, 2025",
    dueDate: "April 15, 2025",
    amount: 1850.0,
    subtotal: 1700.0,
    tax: 150.0,
    taxRate: 8.8,
    order: {
      id: "CF-2025-001236",
      status: "awaiting_pickup",
      vehicle: "2023 Ford F-150",
      route: "Halifax, NS → Toronto, ON",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2023 Ford F-150 - Open Transport",
        quantity: 1,
        unitPrice: 1700.0,
        total: 1700.0,
      },
    ],
    customer: {
      name: "Mike Atlantic",
      email: "mike@atlanticauto.ca",
      phone: "(902) 555-1234",
      company: "Atlantic Auto Sales",
      billingAddress: {
        street: "1234 Spring Garden Road",
        city: "Halifax",
        province: "NS",
        postalCode: "B3J 1A6",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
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
  "INV-2025-001238": {
    id: "INV-2025-001238",
    number: "INV-2025-001238",
    status: "paid",
    statusLabel: "Paid",
    issueDate: "March 12, 2025",
    dueDate: "April 12, 2025",
    paidDate: "March 15, 2025",
    amount: 1650.0,
    subtotal: 1520.0,
    tax: 130.0,
    taxRate: 8.6,
    order: {
      id: "CF-2025-001238",
      status: "in_transit",
      vehicle: "2024 Tesla Model 3",
      route: "Ottawa, ON → Saskatoon, SK",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2024 Tesla Model 3 - Enclosed Transport",
        quantity: 1,
        unitPrice: 1520.0,
        total: 1520.0,
      },
    ],
    customer: {
      name: "Alex Capital",
      email: "alex@capitalcars.ca",
      phone: "(613) 555-0100",
      company: "Capital Cars Ltd",
      billingAddress: {
        street: "100 Wellington Street",
        city: "Ottawa",
        province: "ON",
        postalCode: "K1A 0A6",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    payment: {
      method: "Bank Transfer",
      reference: "TXN-2025-003456",
      processedDate: "March 15, 2025",
      amount: 1650.0,
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $150,000 per vehicle (Enclosed Transport)",
    ],
  },
  "INV-2025-001239": {
    id: "INV-2025-001239",
    number: "INV-2025-001239",
    status: "unpaid",
    statusLabel: "Unpaid",
    issueDate: "March 10, 2025",
    dueDate: "April 10, 2025",
    amount: 2100.0,
    subtotal: 1930.0,
    tax: 170.0,
    taxRate: 8.8,
    order: {
      id: "CF-2025-001239",
      status: "delivered",
      vehicle: "2023 Mercedes C-Class",
      route: "Victoria, BC → Montreal, QC",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2023 Mercedes C-Class - Open Transport",
        quantity: 1,
        unitPrice: 1930.0,
        total: 1930.0,
      },
    ],
    customer: {
      name: "Rachel Pacific",
      email: "rachel@pacificmotors.ca",
      phone: "(250) 555-0777",
      company: "Pacific Motors Inc",
      billingAddress: {
        street: "777 Government Street",
        city: "Victoria",
        province: "BC",
        postalCode: "V8W 1W5",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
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
  "INV-2025-001240": {
    id: "INV-2025-001240",
    number: "INV-2025-001240",
    status: "overdue",
    statusLabel: "Overdue",
    issueDate: "February 18, 2025",
    dueDate: "March 20, 2025",
    amount: 1750.0,
    subtotal: 1610.0,
    tax: 140.0,
    taxRate: 8.7,
    order: {
      id: "CF-2025-001240",
      status: "delivered",
      vehicle: "2022 BMW X5",
      route: "Calgary, AB → Winnipeg, MB",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2022 BMW X5 - Enclosed Transport",
        quantity: 1,
        unitPrice: 1610.0,
        total: 1610.0,
      },
    ],
    customer: {
      name: "David Mountain",
      email: "david@mountainauto.ca",
      phone: "(403) 555-0999",
      company: "Mountain Auto Group",
      billingAddress: {
        street: "999 Centre Street",
        city: "Calgary",
        province: "AB",
        postalCode: "T2E 2W2",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
        country: "Canada",
      },
      phone: "(514) 556-3597",
      email: "billing@centralfleet.ca",
      taxId: "123456789 RT0001",
    },
    terms: [
      "Payment is due within 30 days of invoice date",
      "Late payments may incur additional fees of 2% per month",
      "All services are subject to our Terms of Service",
      "Insurance coverage: $200,000 per vehicle (Premium Enclosed)",
    ],
  },
  "INV-2025-001241": {
    id: "INV-2025-001241",
    number: "INV-2025-001241",
    status: "processing",
    statusLabel: "Processing",
    issueDate: "March 28, 2025",
    dueDate: "April 25, 2025",
    amount: 1950.0,
    subtotal: 1790.0,
    tax: 160.0,
    taxRate: 8.9,
    order: {
      id: "CF-2025-001241",
      status: "awaiting_pickup",
      vehicle: "2024 Audi Q7",
      route: "Vancouver, BC → Edmonton, AB",
    },
    lineItems: [
      {
        description: "Vehicle Transport Service",
        details: "2024 Audi Q7 - Enclosed Transport",
        quantity: 1,
        unitPrice: 1790.0,
        total: 1790.0,
      },
    ],
    customer: {
      name: "Emma Coast",
      email: "emma@coastluxury.ca",
      phone: "(604) 555-0222",
      company: "Coast Luxury Motors",
      billingAddress: {
        street: "222 Granville Street",
        city: "Vancouver",
        province: "BC",
        postalCode: "V6C 1N3",
        country: "Canada",
      },
    },
    company: {
      name: "Central Fleet Transport",
      address: {
        street: "456 Transport Way",
        city: "Montreal",
        province: "QC",
        postalCode: "H3B 2Y7",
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
      "Insurance coverage: $250,000 per vehicle (Premium Enclosed)",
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

  useEffect(() => {
    const fetchInvoice = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const invoiceData = sampleInvoiceData[invoiceId]
      setInvoice(invoiceData || null)
      setIsLoading(false)
    }

    fetchInvoice()
  }, [invoiceId])

  const handleBack = () => {
    router.push("/invoices")
  }

  const handleViewOrder = () => {
    if (invoice?.order) {
      router.push(`/orders/${invoice.order.id}`)
    }
  }

  const handleDownloadPDF = () => {
    alert(`📄 Invoice PDF downloaded for ${invoiceId}`)
  }

  const handlePayNow = () => {
    alert("Payment integration coming soon!")
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="invoices">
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
      <DashboardLayout currentPage="invoices">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Invoices", href: "/invoices" },
              { label: invoiceId, href: `/invoices/${invoiceId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Not Found</h1>
            <p className="text-gray-600 mb-6">The invoice you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Invoices
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="invoices">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Invoices", href: "/invoices" },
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
              </div>
              <p className="text-lg text-gray-700 mb-1">Order: {invoice.order.id}</p>
              <p className="text-sm text-gray-500">
                Issue Date: {invoice.issueDate} • Due Date: {invoice.dueDate}
                {invoice.paidDate && ` • Paid: ${invoice.paidDate}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Invoices
              </Button>
              <Button onClick={handleDownloadPDF} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Header */}
            <Card>
              <CardHeader>
                <CardTitle>Invoice Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Company Info */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">From</h3>
                    <div className="space-y-2">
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
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Bill To</h3>
                    <div className="space-y-2">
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
                    </div>
                  </div>
                </div>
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

            {/* Line Items */}
            <Card>
              <CardHeader>
                <CardTitle>Services</CardTitle>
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
                            <div>
                              <p className="text-sm font-medium text-gray-900">{item.description}</p>
                              <p className="text-xs text-gray-500">{item.details}</p>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-sm text-gray-900">{item.quantity}</td>
                          <td className="py-3 px-3 text-right text-sm text-gray-900">
                            ${item.unitPrice.toLocaleString()}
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
                      <span className="text-gray-900">${invoice.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax ({invoice.taxRate}%):</span>
                      <span className="text-gray-900">${invoice.tax.toLocaleString()}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-semibold">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">${invoice.amount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Terms and Conditions */}
            <Card>
              <CardHeader>
                <CardTitle>Terms & Conditions</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-600">
                  {invoice.terms.map((term, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-gray-400 mr-2">•</span>
                      {term}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Invoice Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Invoice:</span>
                    <span className="text-sm font-medium">{invoice.number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Issue Date:</span>
                    <span className="text-sm text-gray-900">{invoice.issueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Due Date:</span>
                    <span className="text-sm text-gray-900">{invoice.dueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    <span className="text-lg font-bold text-gray-900">${invoice.amount.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Status */}
            <Card className={`${invoice.status === "paid" ? "border-green-200" : "border-orange-200"}`}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  {invoice.status === "paid" ? (
                    <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  ) : (
                    <Clock className="h-5 w-5 mr-2 text-orange-600" />
                  )}
                  Payment Status
                </CardTitle>
              </CardHeader>
              <CardContent>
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
                        <p>Date: {invoice.payment.processedDate}</p>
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
                      This invoice is past due. Please make payment to avoid additional fees.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button onClick={handleDownloadPDF} variant="outline" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>

                {invoice.status !== "paid" && (
                  <Button onClick={handlePayNow} className="w-full bg-green-600 hover:bg-green-700">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Pay Now - Coming Soon
                  </Button>
                )}

                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <Mail className="h-4 w-4 mr-2" />
                  Email Invoice
                </Button>

                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>

                <Button onClick={handleViewOrder} variant="outline" className="w-full justify-start bg-transparent">
                  <Eye className="h-4 w-4 mr-2" />
                  View Related Order
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
