"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  MapPin,
  DollarSign,
  Clock,
  CheckCircle,
  Plus,
  Eye,
  MessageCircle,
  Download,
  Package,
  Paperclip,
  Upload,
  ImageIcon,
  FileText,
  AlertTriangle,
} from "lucide-react"
import { getQuoteExpirationStatus } from "@/lib/utils/quote-expiration"

interface Quote {
  id: string
  route: {
    from: string
    to: string
    pickup: {
      address: string
      date: string
      contact: string
      phone: string
    }
    delivery: {
      address: string
      date: string
      contact: string
      phone: string
    }
  }
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin: string
    condition: string
    transportType: string
  }>
  pricing?: {
    pricePerVehicle: number
    totalPrice: number
    validUntil: string
  }
  status: "quote_requested" | "quote_sent" | "quote_accepted" | "quote_rejected" | "quote_expired"
  statusLabel: string
  requestDate: string
  responseDate?: string
  acceptedDate?: string
  rejectedDate?: string
  rejectionReason?: string
  generatedOrderIds?: string[]
  expiresIn?: string
  isUrgent?: boolean
  isExpired?: boolean
}

interface QuoteDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  selectedQuote: Quote | null
}

const QuoteDetailsModal = ({ isOpen, onClose, selectedQuote }: QuoteDetailsModalProps) => {
  const [isAcceptingQuote, setIsAcceptingQuote] = useState(false)
  const [isDecliningQuote, setIsDecliningQuote] = useState(false)
  const [isClient, setIsClient] = useState(false)

  // Prevent hydration mismatch by only calculating expiration on client
  useEffect(() => {
    setIsClient(true)
  }, [])

  if (!selectedQuote) return null

  const handleAcceptQuote = async () => {
    setIsAcceptingQuote(true)
    setTimeout(() => {
      setIsAcceptingQuote(false)
      alert("Quote accepted! Individual orders have been created for each vehicle. Check your Orders section.")
      onClose()
    }, 2000)
  }

  const handleDeclineQuote = async () => {
    setIsDecliningQuote(true)
    setTimeout(() => {
      setIsDecliningQuote(false)
      alert("Quote declined. We'll work on getting you a better offer.")
      onClose()
    }, 1000)
  }

  const handleViewGeneratedOrders = () => {
    window.location.href = "/orders"
  }

  const handleRequestNewQuote = () => {
    window.location.href = "/quote-request"
  }

  const getStatusColor = (status: string, isExpired?: boolean, isUrgent?: boolean) => {
    // Override with expired styling if quote is expired
    if (isExpired || status === "quote_expired") {
      return "bg-red-100 text-red-800 border-red-200"
    }
    
    // Show urgent styling if quote is urgent but not expired
    if (isUrgent) {
      return "bg-orange-100 text-orange-800 border-orange-200"
    }
    
    switch (status) {
      case "quote_requested":
        return "bg-orange-100 text-orange-800"
      case "quote_sent":
        return "bg-blue-100 text-blue-800"
      case "quote_accepted":
        return "bg-green-100 text-green-800"
      case "quote_rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  // Get expiration status for consistent display - only on client to prevent hydration issues
  const expirationStatus = isClient && selectedQuote.pricing?.validUntil 
    ? getQuoteExpirationStatus(selectedQuote.pricing.validUntil, selectedQuote.status)
    : null

  // Quote timeline data
  const timeline = [
    {
      step: "Quote Requested",
      completed: true,
      date: selectedQuote.requestDate,
      current: selectedQuote.status === "quote_requested",
    },
    {
      step: "Quote Sent",
      completed: !!selectedQuote.responseDate,
      date: selectedQuote.responseDate,
      current: selectedQuote.status === "quote_sent",
    },
    {
      step: selectedQuote.status === "quote_accepted" ? "Quote Accepted" : "Quote Response",
      completed: !!(selectedQuote.acceptedDate || selectedQuote.rejectedDate),
      date: selectedQuote.acceptedDate || selectedQuote.rejectedDate,
      current: selectedQuote.status === "quote_accepted" || selectedQuote.status === "quote_rejected",
    },
  ]

  const updates = [
    ...(selectedQuote.acceptedDate
      ? [{ message: "Quote accepted by customer", date: selectedQuote.acceptedDate, time: "3:45 PM", type: "approval" }]
      : []),
    ...(selectedQuote.rejectedDate
      ? [
          {
            message: `Quote declined: ${selectedQuote.rejectionReason || "No reason provided"}`,
            date: selectedQuote.rejectedDate,
            time: "3:45 PM",
            type: "rejection",
          },
        ]
      : []),
    ...(selectedQuote.responseDate
      ? [{ message: "Quote sent to customer", date: selectedQuote.responseDate, time: "10:15 AM", type: "quote" }]
      : []),
    { message: "Quote request created", date: selectedQuote.requestDate, time: "2:30 PM", type: "created" },
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw] h-[95vh] md:max-h-[90vh] overflow-y-auto">
        {/* Compact Header */}
        <DialogHeader className="border-b pb-3 mb-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <DialogTitle className="text-lg font-semibold text-gray-900">{selectedQuote.id}</DialogTitle>
                <Badge className={`text-xs px-2 py-1 ${getStatusColor(selectedQuote.status, isClient ? selectedQuote.isExpired : false, isClient ? selectedQuote.isUrgent : false)}`}>
                  {isClient && expirationStatus?.isExpired ? 'Expired' : selectedQuote.statusLabel}
                </Badge>
              </div>
              <p className="text-sm text-gray-600">
                {selectedQuote.vehicles.length === 1
                  ? `${selectedQuote.vehicles[0]?.year} ${selectedQuote.vehicles[0]?.make} ${selectedQuote.vehicles[0]?.model}`
                  : `${selectedQuote.vehicles[0]?.year} ${selectedQuote.vehicles[0]?.make} ${selectedQuote.vehicles[0]?.model} +${selectedQuote.vehicles.length - 1} more`}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Quote Date: {selectedQuote.requestDate}
                {selectedQuote.responseDate && ` • Responded: ${selectedQuote.responseDate}`}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-6">
          {/* Left Column */}
          <div className="space-y-3 md:space-y-4">
            {/* Vertical Timeline */}
            <div className="bg-gray-50 rounded-lg p-3 flex-shrink-0">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Quote Progress</h3>
              <div className="relative">
                {[
                  { id: "quote_requested", label: "Awaiting Quote", completed: true },
                  { id: "quote_sent", label: "Quote Ready", completed: selectedQuote.status !== "quote_requested" },
                  {
                    id: "quote_accepted",
                    label: "Quote Accepted",
                    completed: selectedQuote.status === "quote_accepted",
                  },
                  { id: "processing", label: "Processing Quote", completed: false },
                  { id: "response", label: "Quote Response", completed: false },
                ].map((step, index, steps) => (
                  <div key={step.id} className="flex items-start pb-2 last:pb-0">
                    <div className="flex flex-col items-center mr-3">
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center ${
                          step.completed
                            ? step.id === selectedQuote.status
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
                      {index < steps.length - 1 && (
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
                  Vehicle Information ({selectedQuote.vehicles.length})
                </h3>
                {selectedQuote.vehicles.length === 1 ? (
                  // Single vehicle display
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Vehicle:</span>
                      <span className="font-medium text-right">
                        {selectedQuote.vehicles[0]?.year} {selectedQuote.vehicles[0]?.make}{" "}
                        {selectedQuote.vehicles[0]?.model}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">VIN:</span>
                      <span className="font-mono">{selectedQuote.vehicles[0]?.vin}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Condition:</span>
                      <span>{selectedQuote.vehicles[0]?.condition}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Transport:</span>
                      <span>{selectedQuote.vehicles[0]?.transportType}</span>
                    </div>
                  </div>
                ) : (
                  // Multiple vehicles display
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {selectedQuote.vehicles.map((vehicle, index) => (
                      <div key={vehicle.id} className="border rounded p-2 bg-gray-50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-900">
                            {vehicle.year} {vehicle.make} {vehicle.model}
                          </span>
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            #{index + 1}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-500">VIN:</span>
                            <span className="font-mono">{vehicle.vin}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Condition:</span>
                            <span className="capitalize">{vehicle.condition}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Transport:</span>
                            <span className="capitalize">{vehicle.transportType}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Route Info */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                  <MapPin className="h-4 w-4 mr-2" />
                  Route Information
                </h3>
                <div className="space-y-3">
                  <div className="border-l-2 border-blue-500 pl-3">
                    <p className="text-xs font-medium text-blue-900">Pickup</p>
                    <p className="text-xs text-gray-600">{selectedQuote.route.pickup.address}</p>
                    <p className="text-xs text-gray-500">
                      {selectedQuote.route.pickup.date} • {selectedQuote.route.pickup.contact}
                    </p>
                  </div>
                  <div className="border-l-2 border-green-500 pl-3">
                    <p className="text-xs font-medium text-green-900">Delivery</p>
                    <p className="text-xs text-gray-600">{selectedQuote.route.delivery.address}</p>
                    <p className="text-xs text-gray-500">
                      {selectedQuote.route.delivery.date} • {selectedQuote.route.delivery.contact}
                    </p>
                  </div>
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
              <Button variant="outline" size="sm" className="w-full mt-3 h-8 text-xs bg-transparent">
                <Upload className="h-3 w-3 mr-2" />
                Upload Document
              </Button>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-3 md:space-y-4">
            {/* Quote Information */}
            <div className="bg-white border rounded-lg p-4 flex-shrink-0">
              <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                <DollarSign className="h-4 w-4 mr-2" />
                Quote Information
              </h3>
              <div className="text-sm">
                {selectedQuote.status === "quote_requested" ? (
                  <div className="bg-orange-50 border border-orange-200 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-3 w-3 text-orange-600" />
                      <span className="text-xs font-medium text-orange-900">Processing</span>
                    </div>
                    <p className="text-xs text-orange-700">Expected response: 2-4 hours</p>
                  </div>
                ) : selectedQuote.pricing ? (
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount:</span>
                      <span className="font-semibold">${selectedQuote.pricing.totalPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Valid Until:</span>
                      <span>{selectedQuote.pricing.validUntil || 'No expiry set'}</span>
                    </div>
                    {isClient && expirationStatus && expirationStatus.timeLeft !== 'No expiry set' && expirationStatus.timeLeft !== 'Quote finalized' && (
                      <div className="bg-gray-50 rounded p-2 mt-2">
                        <div className={`flex items-center text-xs ${expirationStatus.isExpired ? 'text-red-600' : expirationStatus.isUrgent ? 'text-orange-600' : 'text-gray-600'}`}>
                          <Clock className="h-3 w-3 mr-1" />
                          <span className="font-medium">
                            {expirationStatus.isExpired ? 'Expired' : expirationStatus.timeLeft}
                          </span>
                          {expirationStatus.isExpired && <AlertTriangle className="h-3 w-3 ml-1" />}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount:</span>
                      <span className="font-semibold">$N/A</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Valid Until:</span>
                      <span>N/A</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white border rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download Quote
                </Button>
                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start bg-transparent">
                  <Eye className="h-4 w-4 mr-2" />
                  View Quote History
                </Button>
                <Button variant="outline" size="sm" className="w-full h-10 text-xs justify-start bg-transparent">
                  <Upload className="h-4 w-4 mr-2" />
                  Share Quote Details
                </Button>
              </div>
            </div>

            {/* Conditional Action Buttons */}
            {selectedQuote.status === "quote_sent" && (
              <div className="bg-white border rounded-lg p-4">
                <div className="space-y-2">
                  <Button
                    onClick={handleAcceptQuote}
                    disabled={isAcceptingQuote}
                    className="w-full bg-green-600 hover:bg-green-700 h-10"
                  >
                    {isAcceptingQuote ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept Quote
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDeclineQuote}
                    disabled={isDecliningQuote}
                    className="w-full h-10 bg-transparent"
                  >
                    {isDecliningQuote ? "Declining..." : "Decline Quote"}
                  </Button>
                </div>
              </div>
            )}

            {selectedQuote.status === "quote_accepted" && (
              <div className="bg-white border rounded-lg p-4">
                <Button onClick={handleViewGeneratedOrders} className="w-full bg-blue-600 hover:bg-blue-700 h-10">
                  <Eye className="h-4 w-4 mr-2" />
                  View Generated Orders
                </Button>
              </div>
            )}

            {selectedQuote.status === "quote_rejected" && (
              <div className="bg-white border rounded-lg p-4">
                <Button onClick={handleRequestNewQuote} className="w-full bg-blue-600 hover:bg-blue-700 h-10">
                  <Plus className="h-4 w-4 mr-2" />
                  Request New Quote
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default QuoteDetailsModal
