"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import {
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
} from "lucide-react"

interface InvoiceDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  invoiceId: string
  onViewOrder?: (orderId: string) => void
}

// Sample invoice data - in real app this would come from props or API
const invoiceData = {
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

  // Related Order
  order: {
    id: "CF-2025-001234",
    status: "delivered",
    vehicle: "2023 Honda Civic",
    route: "Toronto, ON → Vancouver, BC",
  },

  // Line Items
  lineItems: [
    {
      description: "Vehicle Transport Service",
      details: "2023 Honda Civic - Open Transport",
      quantity: 1,
      unitPrice: 1150.0,
      total: 1150.0,
    },
  ],

  // Customer Information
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

  // Company Information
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

  // Payment Information
  payment: {
    method: "Credit Card",
    reference: "ch_3N2K8L2eZvKYlo2C0123456789",
    processedDate: "March 28, 2025",
    amount: 1250.0,
  },

  // Terms
  terms: [
    "Payment is due within 30 days of invoice date",
    "Late payments may incur additional fees",
    "All services are subject to our Terms of Service",
    "Insurance coverage: $100,000 per vehicle",
  ],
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

export default function InvoiceDetailsModal({ isOpen, onClose, invoiceId, onViewOrder }: InvoiceDetailsModalProps) {
  const handleViewOrder = () => {
    if (onViewOrder) {
      onViewOrder(invoiceData.order.id)
      onClose()
    }
  }

  const handleDownloadPDF = async () => {
    if (!invoiceId) return
    try {
      const base = typeof window !== "undefined" ? window.location.origin : ""
      const res = await fetch(`${base}/api/invoices/${encodeURIComponent(invoiceId)}/pdf`, { credentials: "include" })
      if (!res.ok) throw new Error("PDF failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${invoiceId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error downloading PDF:", error)
      alert("Failed to download PDF")
    }
  }

  const handlePayNow = () => {
    // Placeholder for payment integration
    alert("Payment integration coming soon!")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw] h-[95vh] md:max-h-[90vh] overflow-y-auto">
        {/* Compact Header */}
        <DialogHeader className="border-b pb-3 mb-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <DialogTitle className="text-lg font-semibold text-gray-900">Invoice Details</DialogTitle>
                <Badge className={`text-xs px-2 py-1 ${getStatusColor(invoiceData.status)}`}>
                  {invoiceData.statusLabel}
                </Badge>
              </div>
              <p className="text-sm text-gray-600">{invoiceData.number}</p>
              <p className="text-xs text-gray-500 mt-1">
                Issue Date: {invoiceData.issueDate} • Due Date: {invoiceData.dueDate}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-6">
          {/* Left Column */}
          <div className="space-y-3 md:space-y-4">
            {/* Invoice Header */}
            <div className="bg-white border rounded-lg p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                {/* Company Info */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">From</h3>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900 text-sm">{invoiceData.company.name}</p>
                    <div className="text-xs text-gray-600">
                      <p>{invoiceData.company.address.street}</p>
                      <p>
                        {invoiceData.company.address.city}, {invoiceData.company.address.province}{" "}
                        {invoiceData.company.address.postalCode}
                      </p>
                      <p>{invoiceData.company.address.country}</p>
                    </div>
                    <div className="text-xs text-gray-600 mt-3">
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-2" />
                        {invoiceData.company.phone}
                      </div>
                      <div className="flex items-center mt-1">
                        <Mail className="h-4 w-4 mr-2" />
                        {invoiceData.company.email}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Tax ID: {invoiceData.company.taxId}</p>
                  </div>
                </div>

                {/* Customer Info */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Bill To</h3>
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900 text-sm">{invoiceData.customer.company}</p>
                    <p className="text-gray-700 text-sm">{invoiceData.customer.name}</p>
                    <div className="text-xs text-gray-600">
                      <p>{invoiceData.customer.billingAddress.street}</p>
                      <p>
                        {invoiceData.customer.billingAddress.city}, {invoiceData.customer.billingAddress.province}{" "}
                        {invoiceData.customer.billingAddress.postalCode}
                      </p>
                      <p>{invoiceData.customer.billingAddress.country}</p>
                    </div>
                    <div className="text-xs text-gray-600 mt-3">
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-2" />
                        {invoiceData.customer.phone}
                      </div>
                      <div className="flex items-center mt-1">
                        <Mail className="h-4 w-4 mr-2" />
                        {invoiceData.customer.email}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Related Order */}
            <div className="bg-white border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-900 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Related Order
                </h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Order ID</p>
                    <p
                      className="text-sm font-medium text-blue-600 cursor-pointer hover:text-blue-800"
                      onClick={handleViewOrder}
                    >
                      {invoiceData.order.id}
                    </p>
                  </div>
                  <Badge className="text-xs px-2 py-1 bg-green-100 text-green-800">Delivered</Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Vehicle</p>
                  <p className="text-sm text-gray-900">{invoiceData.order.vehicle}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Route</p>
                  <div className="flex items-center text-sm text-gray-900">
                    <MapPin className="h-4 w-4 mr-1" />
                    {invoiceData.order.route}
                  </div>
                </div>
                {onViewOrder && (
                  <Button variant="outline" size="sm" onClick={handleViewOrder}>
                    View Order Details
                  </Button>
                )}
              </div>
            </div>

            {/* Line Items */}
            <div className="bg-white border rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Services</h3>
              <div className="overflow-x-auto -mx-2 sm:mx-0">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 uppercase">Description</th>
                      <th className="text-center py-2 px-3 text-xs font-medium text-gray-500 uppercase">Qty</th>
                      <th className="text-right py-2 px-3 text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                      <th className="text-right py-2 px-3 text-xs font-medium text-gray-500 uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.lineItems.map((item, index) => (
                      <tr key={index} className="border-b">
                        <td className="py-2 px-2 sm:py-3 sm:px-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.description}</p>
                            <p className="text-xs text-gray-500">{item.details}</p>
                          </div>
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-3 text-center text-sm text-gray-900">{item.quantity}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-3 text-right text-sm text-gray-900">
                          ${item.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-3 text-right text-sm font-medium text-gray-900">
                          ${item.total.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="bg-gray-50 p-4">
                <div className="space-y-2 max-w-sm sm:ml-auto">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="text-gray-900">${invoiceData.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax ({invoiceData.taxRate}%):</span>
                    <span className="text-gray-900">${invoiceData.tax.toLocaleString()}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-semibold">
                    <span className="text-gray-900">Total:</span>
                    <span className="text-gray-900">${invoiceData.amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="bg-white border rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Terms & Conditions</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                {invoiceData.terms.map((term, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-gray-400 mr-2">•</span>
                    {term}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Invoice Summary */}
            <div className="bg-white border rounded-lg p-4 flex-shrink-0">
              <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                Invoice Summary
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Invoice:</span>
                  <span className="font-medium">{invoiceData.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Issue Date:</span>
                  <span>{invoiceData.issueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Due Date:</span>
                  <span>{invoiceData.dueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount:</span>
                  <span className="font-semibold">${invoiceData.amount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payment Status */}
            <div
              className={`bg-white border rounded-lg p-4 ${invoiceData.status === "paid" ? "border-green-200" : "border-orange-200"}`}
            >
              <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                {invoiceData.status === "paid" ? (
                  <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                ) : (
                  <Clock className="h-4 w-4 mr-2 text-orange-600" />
                )}
                Payment Status
              </h3>
              <div className="text-sm">
                <Badge className={`text-xs px-2 py-1 ${getStatusColor(invoiceData.status)}`}>
                  {invoiceData.statusLabel}
                </Badge>

                {invoiceData.status === "paid" && invoiceData.payment && (
                  <div className="bg-green-50 border border-green-200 rounded p-3 mt-3">
                    <div className="space-y-1">
                      <div className="flex items-center text-green-800">
                        <CheckCircle className="h-3 w-3 mr-2" />
                        <span className="text-xs font-medium">Payment Received</span>
                      </div>
                      <div className="text-xs text-green-700">
                        <p>Amount: ${invoiceData.payment.amount.toLocaleString()}</p>
                        <p>Method: {invoiceData.payment.method}</p>
                        <p>Date: {invoiceData.payment.processedDate}</p>
                      </div>
                    </div>
                  </div>
                )}

                {invoiceData.status === "overdue" && (
                  <div className="bg-red-50 border border-red-200 rounded p-3 mt-3">
                    <div className="flex items-center text-red-800">
                      <AlertTriangle className="h-3 w-3 mr-2" />
                      <span className="text-xs font-medium">Payment Overdue</span>
                    </div>
                    <p className="text-xs text-red-700 mt-1">
                      This invoice is past due. Please make payment to avoid additional fees.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white border rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <Button
                  onClick={handleDownloadPDF}
                  variant="outline"
                  size="sm"
                  className="w-full h-10 text-xs justify-start"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>

                {invoiceData.status !== "paid" && (
                  <Button
                    onClick={handlePayNow}
                    size="sm"
                    className="w-full h-10 text-xs bg-green-600 hover:bg-green-700"
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    Pay Now - Coming Soon
                  </Button>
                )}

                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start">
                  <Mail className="h-4 w-4 mr-2" />
                  Email Invoice
                </Button>

                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
