"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  MapPin,
  Download,
  MessageCircle,
  CheckCircle,
  Clock,
  Package,
  FileText,
  CreditCard,
  DollarSign,
} from "lucide-react"
import { Paperclip, Upload, Eye, ImageIcon, XCircle } from "lucide-react"
import { useState } from "react"

interface Order {
  id: string
  vehicle: {
    year: string
    make: string
    model: string
    vin: string
    condition?: string
    transportType?: string
  }
  route: {
    from: string
    to: string
    pickup?: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery?: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_declined" | "in_transit" | "delivered"
  statusLabel: string
  amount: string
  requestDate: string
  pickupDate: string | null
  deliveryDate: string | null
  paymentStatus: string
  quote?: {
    id: string
    amount: number
    validUntil: string
    specialInstructions?: string
    acceptedDate?: string
    declinedDate?: string
    declineReason?: string
  }
  invoice?: {
    id: string
    number: string
    paymentStatus: string
  }
}

interface EnhancedOrderDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  selectedOrder: Order | null
}

const EnhancedOrderDetailsModal = ({ isOpen, onClose, selectedOrder }: EnhancedOrderDetailsModalProps) => {
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [isUploadingFile, setIsUploadingFile] = useState(false)

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setIsUploadingFile(true)
      setTimeout(() => {
        setIsUploadingFile(false)
        alert(`${files.length} file(s) uploaded successfully!`)
      }, 2000)
    }
  }

  // Return null if no order is selected
  if (!selectedOrder) return null

  const openInvoiceModal = () => {
    setShowInvoiceModal(true)
  }

  const handleQuoteAction = async (action: "accept" | "decline") => {
    if (action === "accept") {
      setIsAcceptingQuote(true)
      setTimeout(() => {
        setIsAcceptingQuote(false)
        alert("Booking confirmed! You'll receive pickup details within 24 hours.")
        onClose()
      }, 1500)
    } else {
      setIsDecliningQuote(true)
      setTimeout(() => {
        setIsDecliningQuote(false)
        alert("Quote declined. We'll send you a new quote within 24 hours.")
        onClose()
      }, 1000)
    }
  }

  const handleRequestNewQuote = () => {
    alert("New quote request submitted! We'll send you updated quotes within 2-4 hours.")
  }

  const getProgressSteps = (status: string) => {
    const allSteps = [
      { id: "quote_requested", label: "Quote Requested", completed: true },
      {
        id: "quote_sent",
        label: "Quote Sent",
        completed: ["quote_sent", "quote_accepted", "in_transit", "delivered"].includes(status),
      },
      {
        id: "quote_accepted",
        label: "Quote Accepted",
        completed: ["quote_accepted", "in_transit", "delivered"].includes(status),
      },
      { id: "in_transit", label: "In Transit", completed: ["in_transit", "delivered"].includes(status) },
      { id: "delivered", label: "Delivered", completed: status === "delivered" },
    ]

    // Handle declined quotes
    if (status === "quote_declined") {
      return [
        { id: "quote_requested", label: "Quote Requested", completed: true },
        { id: "quote_sent", label: "Quote Sent", completed: true },
        { id: "quote_declined", label: "Quote Declined", completed: true, current: true },
      ]
    }

    return allSteps.map((step, index) => ({
      ...step,
      current: step.id === status,
    }))
  }

  const renderQuoteInformation = () => {
    switch (selectedOrder.status) {
      case "quote_requested":
        return (
          <div className="bg-orange-50 border border-orange-200 rounded p-3">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-3 w-3 text-orange-600" />
              <span className="text-xs font-medium text-orange-900">Processing</span>
            </div>
            <p className="text-xs text-orange-700">Expected response: 2-4 hours</p>
          </div>
        )

      case "quote_sent":
        return (
          <div className="space-y-3">
            <div className="bg-blue-50 border border-blue-200 rounded p-3">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-blue-900">Quote Amount</span>
                <span className="text-lg font-bold text-gray-900">
                  ${selectedOrder.quote?.amount?.toLocaleString() || "N/A"}
                </span>
              </div>
              <p className="text-xs text-blue-700">Valid until {selectedOrder.quote?.validUntil || "N/A"}</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handleQuoteAction("accept")}
                disabled={isAcceptingQuote}
                className="flex-1 bg-green-600 hover:bg-green-700 text-xs"
              >
                {isAcceptingQuote ? "Processing..." : "Accept Quote"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuoteAction("decline")}
                disabled={isDecliningQuote}
                className="text-xs"
              >
                Decline
              </Button>
            </div>
          </div>
        )

      case "quote_accepted":
        return (
          <div className="bg-green-50 border border-green-200 rounded p-3">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              <span className="text-xs font-medium text-green-900">Quote Accepted</span>
            </div>
            <p className="text-sm font-semibold text-green-900">
              ${selectedOrder.quote?.amount?.toLocaleString() || "N/A"}
            </p>
            <p className="text-xs text-green-600">Booking confirmed</p>
          </div>
        )

      case "quote_declined":
        return (
          <div className="bg-red-50 border border-red-200 rounded p-3">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="h-3 w-3 text-red-600" />
              <span className="text-xs font-medium text-red-900">Quote Declined</span>
            </div>
            <Button size="sm" onClick={handleRequestNewQuote} className="w-full bg-blue-600 hover:bg-blue-700 text-xs">
              Request New Quote
            </Button>
          </div>
        )

      default:
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">Amount:</span>
              <span className="font-semibold">${selectedOrder.quote?.amount?.toLocaleString() || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Valid Until:</span>
              <span>{selectedOrder.quote?.validUntil || "N/A"}</span>
            </div>
          </div>
        )
    }
  }

  const handleTrackShipment = () => {
    alert("Real-time tracking feature coming soon!")
  }

  const handleContactSupport = () => {
    alert("Support chat feature coming soon! Call (514) 556-3597 for immediate assistance.")
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800 border border-green-200"
      case "in_transit":
        return "bg-purple-100 text-purple-800 border border-purple-200"
      case "quote_sent":
        return "bg-blue-100 text-blue-800 border border-blue-200"
      case "quote_accepted":
        return "bg-green-100 text-green-800 border border-green-200"
      case "quote_requested":
        return "bg-orange-100 text-orange-800 border border-orange-200"
      case "quote_declined":
        return "bg-red-100 text-red-800 border border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border border-gray-200"
    }
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800 border border-green-200"
      case "unpaid":
        return "bg-orange-100 text-orange-800 border border-orange-200"
      case "overdue":
        return "bg-red-100 text-red-800 border border-red-200"
      case "processing":
        return "bg-blue-100 text-blue-800 border border-blue-200"
      default:
        return "bg-gray-100 text-gray-800 border border-gray-200"
    }
  }

  const progressSteps = getProgressSteps(selectedOrder.status)

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-6xl w-[95vw] h-[95vh] md:max-h-[90vh] overflow-y-auto">
          {/* Compact Header */}
          <DialogHeader className="border-b pb-3 mb-4 flex-shrink-0">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <DialogTitle className="text-lg font-semibold text-gray-900">{selectedOrder.id}</DialogTitle>
                  <Badge className={`text-xs px-2 py-1 ${getStatusColor(selectedOrder.status)}`}>
                    {selectedOrder.statusLabel}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600">
                  {selectedOrder.vehicle.year} {selectedOrder.vehicle.make} {selectedOrder.vehicle.model}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Order Date: {selectedOrder.requestDate}
                  {selectedOrder.deliveryDate && ` • Delivered: ${selectedOrder.deliveryDate}`}
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-6">
            {/* Left Column */}
            <div className="space-y-3 md:space-y-4">
              {/* Vertical Timeline */}
              <div className="bg-gray-50 rounded-lg p-3 flex-shrink-0">
                <h3 className="text-sm font-medium text-gray-900 mb-2">Order Progress</h3>
                <div className="relative">
                  {progressSteps.map((step, index) => (
                    <div key={step.id} className="flex items-start pb-2 last:pb-0">
                      <div className="flex flex-col items-center mr-3">
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center ${
                            step.completed
                              ? step.current
                                ? "bg-blue-600 text-white"
                                : "bg-green-600 text-white"
                              : "bg-gray-300 text-gray-600"
                          }`}
                        >
                          {step.completed ? (
                            <CheckCircle className="h-2 w-2" />
                          ) : (
                            <div className="w-1 h-1 bg-current rounded-full" />
                          )}
                        </div>
                        {index < progressSteps.length - 1 && (
                          <div className={`w-0.5 h-4 mt-0.5 ${step.completed ? "bg-green-600" : "bg-gray-300"}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-0.5">
                        <p className={`text-xs font-medium ${step.completed ? "text-gray-900" : "text-gray-400"}`}>
                          {step.label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Vehicle & Route Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-shrink-0">
                {/* Vehicle Info */}
                <div className="bg-white border rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                    <Package className="h-4 w-4 mr-2" />
                    Vehicle Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Vehicle:</span>
                      <span className="font-medium text-right">
                        {selectedOrder.vehicle.year} {selectedOrder.vehicle.make} {selectedOrder.vehicle.model}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">VIN:</span>
                      <span className="font-mono">{selectedOrder.vehicle.vin}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Condition:</span>
                      <span>{selectedOrder.vehicle.condition || "Running"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Transport:</span>
                      <span>{selectedOrder.vehicle.transportType || "Open Transport"}</span>
                    </div>
                  </div>
                </div>

                {/* Route Info */}
                <div className="bg-white border rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                    <MapPin className="h-4 w-4 mr-2" />
                    Route Information
                  </h3>
                  <div className="space-y-3">
                    {selectedOrder.route.pickup && (
                      <div className="border-l-2 border-blue-500 pl-3">
                        <p className="text-xs font-medium text-blue-900">Pickup</p>
                        <p className="text-xs text-gray-600">{selectedOrder.route.pickup.address}</p>
                        <p className="text-xs text-gray-500">
                          {selectedOrder.route.pickup.date} • {selectedOrder.route.pickup.contact}
                        </p>
                      </div>
                    )}
                    {selectedOrder.route.delivery && (
                      <div className="border-l-2 border-green-500 pl-3">
                        <p className="text-xs font-medium text-green-900">Delivery</p>
                        <p className="text-xs text-gray-600">{selectedOrder.route.delivery.address}</p>
                        <p className="text-xs text-gray-500">
                          {selectedOrder.route.delivery.date} • {selectedOrder.route.delivery.contact}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Attachments Section */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                  <Paperclip className="h-4 w-4 mr-2" />
                  Attachments
                </h3>
                <div className="grid grid-cols-1 gap-2 max-h-32 overflow-y-auto">
                  {[
                    { name: "Vehicle_Registration.pdf", type: "pdf", size: "2.4 MB" },
                    { name: "Insurance_Certificate.pdf", type: "pdf", size: "1.8 MB" },
                    { name: "Vehicle_Photos.jpg", type: "image", size: "3.2 MB" },
                  ].map((file, index) => (
                    <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded text-sm">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {file.type === "pdf" ? (
                          <FileText className="h-4 w-4 text-red-500 flex-shrink-0" />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-blue-500 flex-shrink-0" />
                        )}
                        <span className="text-gray-900 truncate">{file.name}</span>
                        <span className="text-gray-500 text-xs">({file.size})</span>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="w-full mt-3 h-8 text-xs">
                  <Upload className="h-3 w-3 mr-2" />
                  Upload Document
                </Button>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Quote Information */}
              <div className="bg-white border rounded-lg p-4 flex-shrink-0">
                <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Quote Information
                </h3>
                <div className="text-sm">{renderQuoteInformation()}</div>
              </div>

              {/* Invoice Section */}
              {selectedOrder.status === "delivered" && selectedOrder.invoice && (
                <div className="bg-white border rounded-lg p-4 flex-shrink-0">
                  <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    Invoice & Payment
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Invoice:</span>
                      <span className="text-blue-600 cursor-pointer">{selectedOrder.invoice.number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount:</span>
                      <span className="font-semibold">{selectedOrder.amount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Status:</span>
                      <Badge
                        className={`text-xs px-2 py-0.5 ${getPaymentStatusColor(selectedOrder.invoice.paymentStatus)}`}
                      >
                        {selectedOrder.invoice.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Actions</h3>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-10 text-xs justify-start"
                    onClick={handleContactSupport}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Contact Support
                  </Button>
                  {selectedOrder.status === "delivered" && selectedOrder.invoice && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full h-10 text-xs justify-start"
                      onClick={openInvoiceModal}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Invoice
                    </Button>
                  )}
                  {(selectedOrder.status === "quote_requested" || selectedOrder.status === "quote_declined") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full h-10 text-xs justify-start"
                      onClick={handleRequestNewQuote}
                    >
                      <DollarSign className="h-4 w-4 mr-2" />
                      Request Quote Update
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start">
                    <FileText className="h-4 w-4 mr-2" />
                    View Order History
                  </Button>
                  <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start">
                    <Upload className="h-4 w-4 mr-2" />
                    Share Order Details
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Details Modal */}
      <Dialog open={showInvoiceModal} onOpenChange={setShowInvoiceModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Details - {selectedOrder.invoice?.number}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Related Order Section */}
            <Card className="border border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg">Related Order</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Order ID</p>
                    <p className="text-sm font-medium text-blue-600 cursor-pointer hover:text-blue-800">
                      {selectedOrder.id}
                    </p>
                  </div>
                  <Badge className={`status-badge ${getStatusColor(selectedOrder.status)}`}>
                    {selectedOrder.statusLabel}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Vehicle</p>
                  <p className="text-sm text-gray-900">
                    {selectedOrder.vehicle.year} {selectedOrder.vehicle.make} {selectedOrder.vehicle.model}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Route</p>
                  <p className="text-sm text-gray-900">
                    {selectedOrder.route.from} → {selectedOrder.route.to}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowInvoiceModal(false)
                  }}
                >
                  View Order Details
                </Button>
              </CardContent>
            </Card>

            {/* Invoice Details */}
            <Card>
              <CardHeader>
                <CardTitle>Invoice Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Invoice Number</p>
                    <p className="text-sm text-gray-900">{selectedOrder.invoice?.number}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Issue Date</p>
                    <p className="text-sm text-gray-900">March 25, 2025</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Amount</p>
                    <p className="text-lg font-bold text-gray-900">{selectedOrder.amount}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Payment Status</p>
                    <Badge
                      className={`status-badge ${getPaymentStatusColor(selectedOrder.invoice?.paymentStatus || "")}`}
                    >
                      {selectedOrder.invoice?.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                    </Badge>
                  </div>
                </div>

                <div className="flex space-x-3 pt-4">
                  <Button variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Button>
                  {selectedOrder.invoice?.paymentStatus !== "paid" && (
                    <Button className="bg-green-600 hover:bg-green-700">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Pay Now
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default EnhancedOrderDetailsModal
