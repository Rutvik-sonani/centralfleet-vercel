"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { useOrderPolling } from "@/hooks/use-polling"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import GoogleMapsRoute from "@/components/ui/google-maps-route"
import { getOrderById } from "@/lib/api/orders"
import { formatDate, formatTime, formatTimelineDate, formatTimelineTime, formatCurrency } from "@/lib/utils/date-time"
import OrderDocuments from "@/components/orders/order-documents"
import { InvoiceViewPopup } from "@/components/invoice-view-popup"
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
  Loader2,
  Map,
  X,
  Loader,
} from "lucide-react"

interface Order {
  id: number
  order_id: string
  orderId: string
  quote_id: number
  quoteId?: number
  user_id: number
  userId?: number
  vehicle_id?: number
  vehicleId?: number
  status: string
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  tracking_number?: string
  estimated_pickup_date?: string
  actual_pickup_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
  created_at: string
  updated_at: string
  createdAt?: string
  updatedAt?: string
  customerPrice?: number
  quote?: {
    id: number
    quoteId: string
    pickupAddress: string
    pickupCity: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
    totalPrice?: number
    pickupContactName?: string
    pickupContactPhone?: string
    deliveryContactName?: string
    deliveryContactPhone?: string
    vehicles?: Array<{
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }>
    pickupInstructions?: string
    deliveryInstructions?: string
  }
  vehicle?: {
    id: number
    year: number
    make: string
    model: string
    vin?: string
    condition: string
    transportType: string
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  carrier?: {
    id: string
    name: string
    contactName: string
    contactPhone: string
    contactEmail: string
  }
  invoice?: {
    id: number
    invoiceNumber: string
    number: string
    status: string
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue"
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue"
    amountDue: number
    amountPaid?: number
    dueDate: string
    sentDate?: string
    paidDate?: string
    paymentMethod?: string
    paymentNotes?: string
  }
}


const getStatusLabel = (status: string) => {
  switch ((status || "").toLowerCase()) {
    case "pending":
      return "Pending"
    case "confirmed":
      return "Confirmed"
    case "in_transit":
      return "In Transit"
    case "delivered":
      return "Delivered"
    case "cancelled":
      return "Cancelled"
    default:
      return status
  }
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
      return "bg-blue-100 text-blue-800"
    case "pending":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getPaymentStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "paid":
      return "bg-green-100 text-green-800"
    case "unpaid":
      return "bg-red-100 text-red-800"
    case "processing":
      return "bg-blue-100 text-blue-800"
    case "overdue":
      return "bg-orange-100 text-orange-800"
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

const generateTimeline = (order: Order) => {
  const status = (order.status || "").toLowerCase()

  // If order is cancelled, show only "Order Received" as completed
  if (status === 'cancelled') {
    return [
      {
        step: "Order Received",
        completed: true,
        date: formatTimelineDate(order.created_at),
        time: formatTimelineTime(order.created_at),
        current: false,
        detail: null as string | null,
      },
      {
        step: "Order Cancelled",
        completed: true,
        date: formatTimelineDate(order.updated_at),
        time: formatTimelineTime(order.updated_at),
        current: true,
        detail: null as string | null,
      }
    ]
  }

  const estimatedPickup = order.estimated_pickup_date ?? undefined
  const estimatedDelivery = order.estimated_delivery_date ?? undefined
  const isPickedUp = ['in_transit', 'delivered'].includes(status)

  const timeline = [
    {
      step: "Order Received",
      completed: true,
      date: formatTimelineDate(order.created_at),
      time: formatTimelineTime(order.created_at),
      current: status === 'pending',
      detail: null as string | null,
    },
    {
      step: "Order Confirmed",
      completed: status !== 'pending',
      date: status !== 'pending' ? formatTimelineDate(order.updated_at) : null,
      time: status !== 'pending' ? formatTimelineTime(order.updated_at) : null,
      current: false,
      detail: null as string | null,
    },
    {
      step: "Order Awaiting Pickup",
      completed: isPickedUp,
      date: isPickedUp
        ? (order.actual_pickup_date ? formatTimelineDate(order.actual_pickup_date) : null)
        : (estimatedPickup ? `Est. pickup ${formatTimelineDate(estimatedPickup)}` : null),
      time: isPickedUp && order.actual_pickup_date ? formatTimelineTime(order.actual_pickup_date) : null,
      current: status === 'confirmed',
      detail: null as string | null,
    },
    {
      step: "In Transit",
      completed: status === 'delivered',
      date: isPickedUp
        ? (order.actual_pickup_date
            ? `Picked up ${formatTimelineDate(order.actual_pickup_date)}`
            : estimatedDelivery
              ? `Est. delivery ${formatTimelineDate(estimatedDelivery)}`
              : null)
        : (estimatedDelivery ? `Est. delivery ${formatTimelineDate(estimatedDelivery)}` : null),
      time: isPickedUp && order.actual_pickup_date ? formatTimelineTime(order.actual_pickup_date) : null,
      current: status === 'in_transit',
      detail: status === 'in_transit' && estimatedDelivery
        ? `Est. delivery ${formatTimelineDate(estimatedDelivery)}`
        : null,
    },
    {
      step: "Delivered",
      completed: status === 'delivered',
      date: status === 'delivered'
        ? (order.actual_delivery_date
            ? formatTimelineDate(order.actual_delivery_date)
            : estimatedDelivery
              ? formatTimelineDate(estimatedDelivery)
              : null)
        : null,
      time: order.actual_delivery_date ? formatTimelineTime(order.actual_delivery_date) : null,
      current: false,
      detail: null as string | null,
    }
  ]

  return timeline
}



export default function OrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const [emptyApiCallCount, setEmptyApiCallCount] = useState(0)
  const orderId = params?.orderId as string
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(false)
  const [isCancellingOrder, setIsCancellingOrder] = useState(false)
  const [showInvoicePopup, setShowInvoicePopup] = useState(false)
  const [invoiceIdForPopup, setInvoiceIdForPopup] = useState<string | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const convertToEnhancedOrder = (orderData: any): Order => {
    // If there are regular invoices, use the first one
    if (orderData.invoices && orderData.invoices.length > 0) {
      const invoice = orderData.invoices[0]
      return {
        ...orderData,
        invoice: {
          id: invoice.id,
          invoiceNumber: invoice.invoiceId,
          number: invoice.invoiceId,
          status: invoice.status,
          paymentStatus: invoice.status.toLowerCase() as "unpaid" | "paid" | "processing" | "overdue",
          invoiceStatus: invoice.status.toLowerCase() as "unsent" | "sent" | "completed" | "overdue",
          amountDue: parseFloat(invoice.totalAmount) || 0,
          amountPaid: invoice.paidDate ? parseFloat(invoice.totalAmount) || 0 : undefined,
          dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split('T')[0] : '',
          sentDate: invoice.issueDate ? new Date(invoice.issueDate).toISOString().split('T')[0] : undefined,
          paidDate: invoice.paidDate ? new Date(invoice.paidDate).toISOString().split('T')[0] : undefined,
          paymentMethod: invoice.paymentMethod || undefined,
          paymentNotes: undefined
        }
      }
    }
        
    // No invoice information
    return orderData
  }

  const fetchOrder = async () => {
    if(emptyApiCallCount == 0) {
      setIsLoading(true)
    }
    try {
      const orderData = await getOrderById(orderId)
      if (orderData) {
        const enhancedOrder = convertToEnhancedOrder(orderData)
        setOrder(enhancedOrder)
      } else {
        setOrder(null)
      }
    } catch (error) {
      console.error('Error fetching order:', error)
      setOrder(null)
    } finally {
      setIsLoading(false)
    }
  }

  // Initial fetch
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setEmptyApiCallCount(prev => prev + 1)
    }, 5000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  useEffect(() => {
    fetchOrder()
  }, [orderId, emptyApiCallCount])

  const handleCancelOrder = async () => {
    if (!order) return

    setIsCancellingOrder(true)
    
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'cancelled',
          admin_notes: 'Order cancelled by customer'
        })
      })

      const result = await response.json()
      
      if (result.success && result.order) {
        setOrder(result.order)
        // Show success message
        alert('Order has been cancelled successfully!')
      } else {
        throw new Error(result.error || 'Failed to cancel order')
      }
    } catch (error) {
      console.error('Failed to cancel order:', error)
      alert('Failed to cancel order. Please try again.')
    } finally {
      setIsCancellingOrder(false)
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
            <Link
              href="/orders"
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Orders
            </Link>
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
            { label: order.order_id, href: `/orders/${order.order_id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{order.order_id}</h1>
                <Badge className={`${getStatusColor(order.status)} text-sm px-3 py-1`}>
                  {getStatusLabel(order.status)}
                </Badge>
              </div>
              <p className="text-lg text-gray-700 mb-1">
                {order.vehicle ? 
                  `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}${order.vehicle.type ? ` ${order.vehicle.type}` : ''}`.trim() :
                  order.quote?.vehicles?.[0] ? 
                    `${order.quote.vehicles[0].year} ${order.quote.vehicles[0].make} ${order.quote.vehicles[0].model}${order.quote.vehicles[0].type ? ` ${order.quote.vehicles[0].type}` : ''}`.trim() :
                    'Vehicle information not available'
                }
              </p>
              <p className="text-sm text-gray-500">
                Order Date: {formatDate(order.created_at)}
                {order.actual_delivery_date && ` • Delivered: ${formatDate(order.actual_delivery_date)}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/orders"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Link>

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
                  {generateTimeline(order).map((step, index, steps) => (
                    <div key={step.step} className="flex items-start">
                      <div className="flex flex-col items-center mr-4">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                            step.current
                              ? step.step === "Order Cancelled"
                                ? "bg-red-600 border-red-600 text-white"
                                : "bg-blue-600 border-blue-600 text-white"
                              : step.completed
                                ? "bg-green-600 border-green-600 text-white"
                                : "bg-white border-gray-300 text-gray-400"
                          }`}
                        >
                          {step.completed ? (
                            step.step === "Order Cancelled" ? <X className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`w-0.5 h-8 mt-2 ${
                              steps[index + 1].completed || steps[index + 1].current ? "bg-green-600" : "bg-gray-300"
                            }`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <p
                          className={`text-sm font-medium ${
                            step.current
                              ? step.step === "Order Cancelled"
                                ? "text-red-600"
                                : "text-blue-600"
                              : step.completed
                                ? "text-gray-900"
                                : "text-gray-400"
                          }`}
                        >
                          {step.step}
                        </p>
                        {step.date && (
                          <p className="text-xs text-gray-500 mt-1">
                            {step.date} {step.time && `at ${step.time}`}
                          </p>
                        )}
                        {step.detail && (
                          <p className="text-xs text-gray-500 mt-1">{step.detail}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Action Buttons */}
                {order.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t">
                    <Button
                      onClick={handleCancelOrder}
                      size="sm"
                      variant="outline"
                      disabled={isCancellingOrder}
                      className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isCancellingOrder ? (
                        <Loader className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <X className="h-4 w-4 mr-2" />
                      )}
                      {isCancellingOrder ? "Cancelling..." : "Cancel Order"}
                    </Button>
                  </div>
                )}

                {/* Tracking Number */}
                {order.tracking_number && (
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-blue-900">Tracking Number</h4>
                        <p className="text-sm text-blue-700 font-mono">{order.tracking_number}</p>
                      </div>
                      <Button size="sm" variant="outline">
                        <Truck className="h-4 w-4 mr-2" />
                        Track
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Vehicle Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <Package className="h-5 w-5 mr-2" />
                  Vehicle Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const vehicle = order.vehicle || order.quote?.vehicles?.[0]
                  return vehicle ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">VIN</p>
                        <p className="text-sm text-gray-900 font-mono">{vehicle.vin || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                        <p className="text-sm text-gray-900">{vehicle.type || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Condition</p>
                        <p className="text-sm text-gray-900 capitalize">{vehicle.condition.replace('_', ' ')}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Transport Type</p>
                        <p className="text-sm text-gray-900 capitalize">{vehicle.transportType}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500">Vehicle information not available</p>
                  )
                })()}
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center text-lg">
                    <MapPin className="h-5 w-5 mr-2" />
                    Route Information
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Distance: Not calculated
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMap(!showMap)}
                      className="bg-transparent"
                    >
                      <Map className="h-4 w-4 mr-2" />
                      {showMap ? "Hide Map" : "Show Map"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Map Display */}
                {showMap && order.quote?.pickupAddress && order.quote?.deliveryAddress && (
                  <div className="mb-6">
                    <GoogleMapsRoute
                      pickupAddress={`${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState} ${order.quote.pickupZip}`}
                      deliveryAddress={`${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState} ${order.quote.deliveryZip}`}
                      height="400px"
                    />
                  </div>
                )}

                <div className="border-l-4 border-green-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <div className="text-sm text-gray-600 mb-2">
                    {order.quote?.pickupAddress && order.quote?.pickupCity ? (
                      <p>{order.quote.pickupAddress}, {order.quote.pickupCity}, {order.quote.pickupState} {order.quote.pickupZip}</p>
                    ) : (
                      <p>{order.quote?.pickupAddress || 'Address not available'}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="h-4 w-4 mr-2" />
                      {getDateLabel(order.status, true)}: {
                        order.actual_pickup_date 
                          ? formatDate(order.actual_pickup_date)
                          : order.estimated_pickup_date 
                            ? formatDate(order.estimated_pickup_date)
                            : 'To be scheduled'
                      }
                    </div>
                    {order.quote?.pickupContactName && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Phone className="h-4 w-4 mr-2" />
                        Contact: {order.quote.pickupContactName} - {order.quote.pickupContactPhone}
                      </div>
                    )}
                    {order.quote?.pickupInstructions && (
                      <div className="mt-2 p-2 bg-green-50 rounded border-l-2 border-green-400">
                        <p className="text-xs font-medium text-green-800 mb-1">Pickup Instructions:</p>
                        <p className="text-xs text-green-700">{order.quote.pickupInstructions}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                  <div className="text-sm text-gray-600 mb-2">
                    {order.quote?.deliveryAddress && order.quote?.deliveryCity ? (
                      <p>{order.quote.deliveryAddress}, {order.quote.deliveryCity}, {order.quote.deliveryState} {order.quote.deliveryZip}</p>
                    ) : (
                      <p>{order.quote?.deliveryAddress || 'Address not available'}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="h-4 w-4 mr-2" />
                      {getDateLabel(order.status, false)}: {
                        order.actual_delivery_date 
                          ? formatDate(order.actual_delivery_date)
                          : order.estimated_delivery_date 
                            ? formatDate(order.estimated_delivery_date)
                            : 'To be scheduled'
                      }
                    </div>
                    {order.quote?.deliveryContactName && (
                      <div className="flex items-center text-sm text-gray-500">
                        <Phone className="h-4 w-4 mr-2" />
                        Contact: {order.quote.deliveryContactName} - {order.quote.deliveryContactPhone}
                      </div>
                    )}
                    {order.quote?.deliveryInstructions && (
                      <div className="mt-2 p-2 bg-blue-50 rounded border-l-2 border-blue-400">
                        <p className="text-xs font-medium text-blue-800 mb-1">Delivery Instructions:</p>
                        <p className="text-xs text-blue-700">{order.quote.deliveryInstructions}</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Documents */}
            <OrderDocuments 
              orderId={orderId} 
              showUploadButton={true}
              onUpload={() => {
                // Refresh order data if needed
                fetchOrder()
              }}
            />

          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-6">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <FileText className="h-5 w-5 mr-2" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Order ID:</span>
                    <span className="text-sm font-medium">{order.order_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Quote ID:</span>
                    <span className="text-sm font-medium">{order.quote?.quoteId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Amount:</span>
                    <span className="text-lg font-bold text-gray-900">{formatCurrency(order.customerPrice) || "Quote pending"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Status:</span>
                    <Badge className={`${getStatusColor(order.status)} text-xs px-2 py-1`}>
                      {getStatusLabel(order.status)}
                    </Badge>
                  </div>
                  {(order.actual_pickup_date || order.estimated_pickup_date) && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">{getDateLabel(order.status, true)}:</span>
                      <span className="text-sm text-gray-900">
                        {order.actual_pickup_date 
                          ? formatDate(order.actual_pickup_date)
                          : order.estimated_pickup_date 
                            ? formatDate(order.estimated_pickup_date)
                            : 'To be scheduled'
                        }
                      </span>
                    </div>
                  )}
                  {(order.actual_delivery_date || order.estimated_delivery_date) && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">{getDateLabel(order.status, false)}:</span>
                      <span className="text-sm text-gray-900">
                        {order.actual_delivery_date 
                          ? formatDate(order.actual_delivery_date)
                          : order.estimated_delivery_date 
                            ? formatDate(order.estimated_delivery_date)
                            : 'To be scheduled'
                        }
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Invoice Information */}
            {order.invoice && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Invoice Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500">Invoice Number:</span>
                      <span
                        className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer"
                        onClick={() => {
                          const id = order.invoice?.number || order.invoice?.invoiceNumber
                          if (id) {
                            setInvoiceIdForPopup(id)
                            setShowInvoicePopup(true)
                          }
                        }}
                      >
                        {order.invoice?.number || order.invoice?.invoiceNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500">Status:</span>
                      <Badge className={`${getPaymentStatusColor(order.invoice?.paymentStatus || order.invoice?.status)} text-xs px-2 py-1`}>
                        {order.invoice?.paymentStatus === "paid"
                          ? "Paid"
                          : order.invoice?.paymentStatus === "unpaid"
                            ? "Unpaid"
                            : order.invoice?.paymentStatus === "processing"
                              ? "Processing"
                              : "Overdue"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500">Amount Due:</span>
                      <span className="text-sm font-semibold text-gray-900">
                        ${(order.invoice?.amountDue || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-500">Due Date:</span>
                      <span className="text-sm text-gray-900">{order.invoice?.dueDate || 'Not set'}</span>
                    </div>
                    {order.invoice?.sentDate && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-500">Sent Date:</span>
                        <span className="text-sm text-gray-900">{order.invoice.sentDate}</span>
                      </div>
                    )}
                    {order.invoice?.paidDate && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-500">Paid Date:</span>
                        <span className="text-sm text-gray-900">{order.invoice.paidDate}</span>
                      </div>
                    )}

                    {/* Invoice Actions */}
                    <div className="flex gap-2 pt-3 border-t">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const id = order.invoice?.number || order.invoice?.invoiceNumber
                          if (id) {
                            setInvoiceIdForPopup(id)
                            setShowInvoicePopup(true)
                          }
                        }}
                        className="flex-1 bg-transparent"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">

                <Link
                  href={`/quotes/${order.quote?.quoteId}`}
                  className="inline-flex items-center w-full justify-start px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  View Original Quote
                </Link>
                {order?.invoice ? (
                  <button
                    type="button"
                    onClick={() => {
                      const id = order.invoice?.number || order.invoice?.invoiceNumber
                      if (id) {
                        setInvoiceIdForPopup(id)
                        setShowInvoicePopup(true)
                      }
                    }}
                    className="inline-flex items-center w-full justify-start px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    View Invoice
                  </button>
                ) : (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start bg-transparent"
                    disabled
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    Invoice Not Available
                  </Button>
                )}
                {/* <Button variant="outline" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download Documents
                </Button>
                <Button variant="outline" className="w-full justify-start bg-transparent">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact Support
                </Button> */}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <InvoiceViewPopup
        isOpen={showInvoicePopup}
        onClose={() => {
          setShowInvoicePopup(false)
          setInvoiceIdForPopup(null)
        }}
        invoiceId={invoiceIdForPopup}
        showProcessPayment={false}
      />
    </DashboardLayout>
  )
}