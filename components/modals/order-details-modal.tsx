"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import {
  MapPin,
  Calendar,
  Phone,
  Truck,
  Shield,
  Download,
  MessageCircle,
  CheckCircle,
  Clock,
  Package,
  X,
} from "lucide-react"

interface OrderDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  orderId: string
}

// Sample order data - in real app this would come from props or API
const orderData = {
  id: "CF-2025-001234",
  status: "in_transit",
  statusLabel: "In Transit",
  orderDate: "March 15, 2025",
  estimatedDelivery: "March 25, 2025",
  vehicle: {
    year: "2023",
    make: "Honda",
    model: "Civic",
    vin: "1HGCV1F36PA123456",
    condition: "Running",
    transportType: "Open Transport",
  },
  route: {
    pickup: {
      address: "123 Main Street, Toronto, ON M5V 3A8",
      date: "March 20, 2025",
      contact: "John Doe",
      phone: "(416) 555-0123",
    },
    delivery: {
      address: "456 Oak Avenue, Vancouver, BC V6B 1A1",
      date: "March 25, 2025 (Estimated)",
      contact: "Jane Smith",
      phone: "(604) 555-0456",
    },
  },
  quote: {
    amount: 1250.0,
    validUntil: "March 30, 2025",
    instructions: "Handle with care, new vehicle. Please call before pickup.",
  },
  carrier: {
    name: "Professional Carrier #247",
    transportType: "Open Transport",
    insurance: "Fully Insured - $100,000",
  },
  timeline: [
    { step: "Quote Requested", completed: true, date: "March 15, 2025", time: "2:30 PM" },
    { step: "Quote Sent", completed: true, date: "March 16, 2025", time: "10:15 AM" },
    { step: "Quote Accepted", completed: true, date: "March 16, 2025", time: "3:45 PM" },
    { step: "In Transit", completed: true, date: "March 20, 2025", time: "11:30 AM", current: true },
    { step: "Delivered", completed: false, date: null, time: null },
  ],
  updates: [
    { message: "Vehicle picked up in Toronto", date: "March 20, 2025", time: "11:30 AM", type: "pickup" },
    { message: "Carrier assigned", date: "March 18, 2025", time: "9:20 AM", type: "info" },
    { message: "Quote approved by customer", date: "March 16, 2025", time: "3:45 PM", type: "approval" },
    { message: "Quote sent to customer", date: "March 16, 2025", time: "10:15 AM", type: "quote" },
    { message: "Order created", date: "March 15, 2025", time: "2:30 PM", type: "created" },
  ],
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "quote_sent":
      return "bg-blue-100 text-blue-800"
    case "quote_accepted":
      return "bg-green-100 text-green-800"
    case "quote_requested":
      return "bg-orange-100 text-orange-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function OrderDetailsModal({ isOpen, onClose, orderId }: OrderDetailsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[1200px] w-[90vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <DialogTitle className="text-2xl font-bold text-gray-900">{orderData.id}</DialogTitle>
                <p className="text-gray-600 mt-1">
                  {orderData.vehicle.year} {orderData.vehicle.make} {orderData.vehicle.model}{orderData.vehicle.type ? ` ${orderData.vehicle.type}` : ''}
                </p>
                <p className="text-sm text-gray-500">
                  Order Date: {orderData.orderDate} • Est. Delivery: {orderData.estimatedDelivery}
                </p>
              </div>
              <Badge className={`status-badge ${getStatusColor(orderData.status)} text-sm px-3 py-1`}>
                {orderData.statusLabel}
              </Badge>
            </div>
            <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Timeline */}
          <Card className="card">
            <CardHeader>
              <CardTitle className="text-lg">Order Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="flex items-center justify-between">
                  {orderData.timeline.map((step, index) => (
                    <div key={step.step} className="flex flex-col items-center flex-1 relative">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                          step.completed
                            ? step.current
                              ? "bg-purple-600 border-purple-600 text-white"
                              : "bg-green-600 border-green-600 text-white"
                            : "bg-white border-gray-300 text-gray-400"
                        }`}
                      >
                        {step.completed ? <CheckCircle className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                      </div>
                      <div className="text-center mt-3">
                        <p
                          className={`text-sm font-medium ${
                            step.completed ? (step.current ? "text-purple-600" : "text-gray-900") : "text-gray-400"
                          }`}
                        >
                          {step.step}
                        </p>
                        {step.date && <p className="text-xs text-gray-500 mt-1">{step.date}</p>}
                      </div>
                      {index < orderData.timeline.length - 1 && (
                        <div
                          className={`absolute top-5 left-1/2 w-full h-0.5 ${
                            orderData.timeline[index + 1].completed ? "bg-green-600" : "bg-gray-300"
                          }`}
                          style={{ transform: "translateX(50%)", zIndex: -1 }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Vehicle Information */}
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Package className="h-5 w-5 mr-2" />
                    Vehicle Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Year, Make, Model</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {orderData.vehicle.year} {orderData.vehicle.make} {orderData.vehicle.model}{orderData.vehicle.type ? ` ${orderData.vehicle.type}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">VIN</p>
                    <p className="text-sm text-gray-900 font-mono">{orderData.vehicle.vin}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                    <p className="text-sm text-gray-900">{orderData.vehicle.type || "—"}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Condition</p>
                      <p className="text-sm text-gray-900">{orderData.vehicle.condition}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Transport Type</p>
                      <p className="text-sm text-gray-900">{orderData.vehicle.transportType}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Route Information */}
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" />
                    Route Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="border-l-4 border-green-500 pl-4">
                    <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                    <p className="text-sm text-gray-600 mb-2">{orderData.route.pickup.address}</p>
                    <div className="space-y-1">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-2" />
                        Pickup Date: {orderData.route.pickup.date}
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Phone className="h-4 w-4 mr-2" />
                        Pickup Contact: {orderData.route.pickup.contact} - {orderData.route.pickup.phone}
                      </div>
                    </div>
                  </div>

                  <div className="border-l-4 border-blue-500 pl-4">
                    <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                    <p className="text-sm text-gray-600 mb-2">{orderData.route.delivery.address}</p>
                    <div className="space-y-1">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-2" />
                        Delivery Date: {orderData.route.delivery.date}
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Phone className="h-4 w-4 mr-2" />
                        Delivery Contact: {orderData.route.delivery.contact} - {orderData.route.delivery.phone}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Quote Information */}
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Download className="h-5 w-5 mr-2" />
                    Quote Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Quote Amount</p>
                    <p className="text-2xl font-bold text-gray-900">${orderData.quote.amount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Valid Until</p>
                    <p className="text-sm text-gray-900">{orderData.quote.validUntil}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Special Instructions</p>
                    <p className="text-sm text-gray-900">{orderData.quote.instructions}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Carrier Information */}
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Truck className="h-5 w-5 mr-2" />
                    Carrier Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Carrier</p>
                    <p className="text-sm text-gray-900">{orderData.carrier.name}</p>
                    <p className="text-xs text-gray-500">(Name hidden for security)</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Transport Type</p>
                      <p className="text-sm text-gray-900">{orderData.carrier.transportType}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Insurance Coverage</p>
                      <div className="flex items-center">
                        <Shield className="h-4 w-4 text-green-600 mr-2" />
                        <p className="text-sm text-gray-900">{orderData.carrier.insurance}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Status Updates */}
              <Card className="card">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MessageCircle className="h-5 w-5 mr-2" />
                    Status Updates Feed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-64 overflow-y-auto">
                    {orderData.updates.map((update, index) => (
                      <div key={index} className="flex items-start space-x-3">
                        <div className="bg-blue-100 p-1.5 rounded-full flex-shrink-0">
                          <CheckCircle className="h-3 w-3 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{update.message}</p>
                          <p className="text-xs text-gray-500">
                            {update.date}, {update.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">

            <Button variant="outline" className="flex-1">
              <Download className="h-4 w-4 mr-2" />
              Download Quote
            </Button>
            <Button variant="outline" className="flex-1">
              <MessageCircle className="h-4 w-4 mr-2" />
              Contact Support
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
