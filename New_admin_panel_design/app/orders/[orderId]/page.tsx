"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import RouteMap from "@/components/ui/route-map"
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Phone,
  Truck,
  Download,
  MessageCircle,
  CheckCircle,
  Clock,
  Package,
  FileText,
  Eye,
  CreditCard,
  Paperclip,
  Upload,
  ImageIcon,
  Map,
} from "lucide-react"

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
  status: "awaiting_pickup" | "in_transit" | "delivered" | "cancelled"
  statusLabel: string
  amount: string
  requestDate: string
  pickupDate: string | null
  deliveryDate: string | null
  invoice?: {
    id: string
    number: string
    paymentStatus: string
  }
  carrier?: {
    name: string
    transportType: string
    insurance: string
  }
  timeline?: Array<{
    step: string
    completed: boolean
    date: string | null
    time: string | null
    current?: boolean
  }>
}

// Sample data
const sampleOrderData: Record<string, Order> = {
  "CF-2025-001236": {
    id: "CF-2025-001236",
    vehicle: {
      year: "2023",
      make: "Ford",
      model: "F-150",
      vin: "3HGCV1F36PA123458",
      condition: "Running",
      transportType: "Open Transport",
    },
    route: {
      from: "Halifax, NS",
      to: "Toronto, ON",
      pickup: {
        address: "1234 Spring Garden Road, Halifax, NS B3J 1A6",
        date: "March 24, 2025",
        contact: "Mike Atlantic",
        phone: "(902) 555-1234",
      },
      delivery: {
        address: "567 Bay Street, Toronto, ON M5G 2C2",
        date: "March 28, 2025",
        contact: "Lisa Central",
        phone: "(416) 555-0567",
      },
    },
    status: "awaiting_pickup",
    statusLabel: "Awaiting Pickup",
    amount: "$1,850.00",
    requestDate: "2025-03-16",
    pickupDate: "2025-03-24",
    deliveryDate: "2025-03-28",
    carrier: {
      name: "Professional Carrier #247",
      transportType: "Open Transport",
      insurance: "Fully Insured - $100,000",
    },
    timeline: [
      { step: "Order Received", completed: true, date: "March 16, 2025", time: "3:45 PM" },
      { step: "Awaiting Pickup", completed: true, date: "March 20, 2025", time: "11:30 AM", current: true },
      { step: "In Transit", completed: false, date: null, time: null },
      { step: "Delivered", completed: false, date: null, time: null },
    ],
    invoice: {
      id: "INV-2025-001236",
      number: "INV-2025-001236",
      paymentStatus: "unpaid",
    },
  },
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "awaiting_pickup":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getDateLabel = (status: string, isPickup: boolean) => {
  if (status === "delivered") {
    return isPickup ? "Pickup Date" : "Delivery Date"
  } else if (status === "in_transit") {
    return isPickup ? "Pickup Date" : "Est. Delivery Date"
  } else {
    return isPickup ? "Est. Pickup Date" : "Est. Delivery Date"
  }
}

export default function OrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(true)

  useEffect(() => {
    const fetchOrder = async () => {
      setIsLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      const orderData = sampleOrderData[orderId]
      setOrder(orderData || null)
      setIsLoading(false)
    }

    fetchOrder()
  }, [orderId])

  const handleBack = () => {
    router.push("/orders")
  }

  const handleViewInvoice = () => {
    if (order?.invoice) {
      router.push(`/invoices/${order.invoice.id}`)
    }
  }

  const handleTrackShipment = () => {
    if (order?.status === "in_transit") {
      alert(
        `🚛 Tracking Order ${order.id}\n\nCurrent Status: In Transit\nLast Update: Vehicle picked up from ${order.route.from}\nNext Update: Estimated arrival in ${order.route.to}`,
      )
    } else {
      alert(
        `📋 Order Status: ${order?.statusLabel}\n\nReal-time GPS tracking will be available when shipment is in transit.`,
      )
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="orders">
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

  if (!order) {
    return (
      <DashboardLayout currentPage="orders">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/dashboard" },
              { label: "Orders", href: "/orders" },
              { label: orderId, href: `/orders/${orderId}` },
            ]}
          />
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h1>
            <p className="text-gray-600 mb-6">The order you're looking for doesn't exist or has been removed.</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Orders
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Orders", href: "/orders" },
            { label: order.id, href: `/orders/${order.id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{order.id}</h1>
                <Badge className={`${getStatusColor(order.status)} text-sm px-3 py-1`}>{order.statusLabel}</Badge>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
              </p>
              <p className="text-sm text-gray-500">
                Order Date: {order.requestDate}
                {order.deliveryDate && ` • Delivered: ${order.deliveryDate}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Button>
              <Button onClick={() => router.push(`/orders/${order.id}`)} className="bg-blue-600 hover:bg-blue-700">
                <Eye className="h-4 w-4 mr-2" />
                View Order Details
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {order.timeline?.map((step, index, steps) => (
                    <div key={step.step} className="flex items-start">
                      <div className="flex flex-col items-center mr-4">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                            step.completed
                              ? step.current
                                ? "bg-purple-600 border-purple-600 text-white"
                                : "bg-green-600 border-green-600 text-white"
                              : "bg-white border-gray-300 text-gray-400"
                          }`}
                        >
                          {step.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`w-0.5 h-8 mt-2 ${steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"}`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <p
                          className={`text-sm font-medium ${
                            step.completed ? (step.current ? "text-purple-600" : "text-gray-900") : "text-gray-400"
                          }`}
                        >
                          {step.step}
                        </p>
                        {step.date && (
                          <p className="text-xs text-gray-500 mt-1">
                            {step.date} {step.time && `at ${step.time}`}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Vehicle Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Vehicle Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Vehicle</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">VIN</p>
                    <p className="text-sm text-gray-900 font-mono">{order.vehicle.vin}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Condition</p>
                    <p className="text-sm text-gray-900">{order.vehicle.condition}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Transport Type</p>
                    <p className="text-sm text-gray-900">{order.vehicle.transportType}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" />
                    Route Information
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => setShowMap(!showMap)} className="bg-transparent">
                    <Map className="h-4 w-4 mr-2" />
                    {showMap ? "Hide Map" : "Show Map"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Map Section */}
                {showMap && order.route.pickup && order.route.delivery && (
                  <div className="mb-6">
                    <RouteMap
                      pickup={{
                        address: order.route.pickup.address,
                        city: order.route.from,
                      }}
                      delivery={{
                        address: order.route.delivery.address,
                        city: order.route.to,
                      }}
                    />
                  </div>
                )}

                <div className="border-l-4 border-green-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <p className="text-sm text-gray-600 mb-2">{order.route.pickup?.address}</p>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="h-4 w-4 mr-2" />
                      {getDateLabel(order.status, true)}: {order.route.pickup?.date}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Phone className="h-4 w-4 mr-2" />
                      Contact: {order.route.pickup?.contact} - {order.route.pickup?.phone}
                    </div>
                  </div>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                  <p className="text-sm text-gray-600 mb-2">{order.route.delivery?.address}</p>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="h-4 w-4 mr-2" />
                      {getDateLabel(order.status, false)}: {order.route.delivery?.date}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Phone className="h-4 w-4 mr-2" />
                      Contact: {order.route.delivery?.contact} - {order.route.delivery?.phone}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Paperclip className="h-5 w-5 mr-2" />
                  Attachments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: "Vehicle_Registration.pdf", type: "pdf", size: "2.4 MB" },
                    { name: "Insurance_Certificate.pdf", type: "pdf", size: "1.8 MB" },
                    { name: "Vehicle_Photos.jpg", type: "image", size: "3.2 MB" },
                    { name: "Bill_of_Lading.pdf", type: "pdf", size: "1.2 MB" },
                  ].map((file, index) => (
                    <div key={index} className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {file.type === "pdf" ? (
                          <FileText className="h-5 w-5 text-red-500" />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-blue-500" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">{file.name}</p>
                          <p className="text-xs text-gray-500">{file.size}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4 bg-transparent">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Additional Documents
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Order ID:</span>
                    <span className="text-sm font-medium">{order.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    <span className="text-lg font-bold text-gray-900">{order.amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Status:</span>
                    <Badge className={`${getStatusColor(order.status)} text-xs px-2 py-1`}>{order.statusLabel}</Badge>
                  </div>
                  {order.pickupDate && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">{getDateLabel(order.status, true)}:</span>
                      <span className="text-sm text-gray-900">{order.pickupDate}</span>
                    </div>
                  )}
                  {order.deliveryDate && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">{getDateLabel(order.status, false)}:</span>
                      <span className="text-sm text-gray-900">{order.deliveryDate}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Invoice Information */}
            {order.invoice && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Invoice Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Invoice ID:</span>
                      <span className="text-sm font-medium">{order.invoice.number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Payment Status:</span>
                      <Badge className="text-xs px-2 py-1 bg-orange-100 text-orange-800">
                        {order.invoice.paymentStatus}
                      </Badge>
                    </div>
                  </div>
                  <Button onClick={handleViewInvoice} variant="outline" className="w-full mt-4 bg-transparent">
                    <Eye className="h-4 w-4 mr-2" />
                    View Invoice Details
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download Documents
                </Button>
                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <FileText className="h-4 w-4 mr-2" />
                  View Order History
                </Button>
                {order.status === "in_transit" && (
                  <Button variant="outline" className="w-full justify-start bg-transparent">
                    <Truck className="h-4 w-4 mr-2" />
                    Contact Carrier
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
