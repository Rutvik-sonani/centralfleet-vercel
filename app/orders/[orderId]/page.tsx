"use client"

import { useState, useEffect } from "react"
import { useMobileOptimizations } from "@/hooks/use-mobile"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import DashboardLayout from "@/components/layout/dashboard-layout"
import Breadcrumbs from "@/components/navigation/breadcrumbs"
import RouteMap from "@/components/ui/route-map"
import { getOrderById } from "@/lib/api/orders"
import { formatDate, formatTime, formatTimelineDate, formatTimelineTime, formatCurrency } from "@/lib/utils/date-time"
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
  quote?: {
    id: number
    quoteId: string
    pickupAddress: string
    pickupCity: string
    pickupState: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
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
  invoice?: {
    id: number
    invoiceNumber: string
    status: string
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
  const timeline = [
    {
      step: "Order Received",
      completed: true,
      date: formatTimelineDate(order.created_at),
      time: formatTimelineTime(order.created_at),
      current: false
    },
    {
      step: "Order Confirmed",
      completed: order.status !== 'pending',
      date: order.status !== 'pending' ? formatTimelineDate(order.updated_at) : null,
      time: order.status !== 'pending' ? formatTimelineTime(order.updated_at) : null,
      current: order.status === 'confirmed'
    },
    {
      step: "In Transit",
      completed: ['in_transit', 'delivered'].includes(order.status),
      date: order.actual_pickup_date ? formatTimelineDate(order.actual_pickup_date) : null,
      time: order.actual_pickup_date ? formatTimelineTime(order.actual_pickup_date) : null,
      current: order.status === 'in_transit'
    },
    {
      step: "Delivered",
      completed: order.status === 'delivered',
      date: order.actual_delivery_date ? formatTimelineDate(order.actual_delivery_date) : null,
      time: order.actual_delivery_date ? formatTimelineTime(order.actual_delivery_date) : null,
      current: order.status === 'delivered'
    }
  ]
  
  return timeline
}



export default function OrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    const fetchOrder = async () => {
      setIsLoading(true)
      try {
        const orderData = await getOrderById(orderId)
        setOrder(orderData)
      } catch (error) {
        console.error('Error fetching order:', error)
        setOrder(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrder()
  }, [orderId])





  if (isLoading) {
    return (
      <DashboardLayout currentPage="orders">
        <div className="space-y-4 md:space-y-6 p-1">
          <div className="animate-pulse">
            <div className="h-6 md:h-8 bg-gray-200 rounded w-48 md:w-64 mb-3 md:mb-4"></div>
            <div className="h-24 md:h-32 bg-gray-200 rounded mb-4 md:mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              <div className="lg:col-span-2 space-y-3 md:space-y-4">
                <div className="h-32 md:h-48 bg-gray-200 rounded"></div>
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-3 md:space-y-4">
                <div className="h-24 md:h-32 bg-gray-200 rounded"></div>
                <div className="h-20 md:h-24 bg-gray-200 rounded"></div>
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
        <div className="space-y-4 md:space-y-6 p-1">
          <Breadcrumbs
            items={[
              { label: "Orders", href: "/orders" },
              { label: orderId, href: `/orders/${orderId}` },
            ]}
          />
          <div className="text-center py-8 md:py-12">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-3 md:mb-4">Order Not Found</h1>
            <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6 px-4">The order you're looking for doesn't exist or has been removed.</p>
            <Link
              href="/orders"
              className="inline-flex items-center px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
            >
              <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              Back to Orders
            </Link>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="orders">
      <div className="space-y-4 md:space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Orders", href: "/orders" },
            { label: order.order_id, href: `/orders/${order.order_id}` },
          ]}
        />

        {/* Page Header */}
        <div className="bg-white rounded-lg border p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                <h1 className="text-lg md:text-2xl font-bold text-gray-900">{order.order_id}</h1>
                <Badge className={`${getStatusColor(order.status)} text-xs md:text-sm px-2 md:px-3 py-1 self-start`}>
                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </Badge>
              </div>
              <p className="text-sm md:text-lg text-gray-700 mb-1">
                {order.vehicle ? 
                  `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}` :
                  order.quote?.vehicles?.[0] ? 
                    `${order.quote.vehicles[0].year} ${order.quote.vehicles[0].make} ${order.quote.vehicles[0].model}` :
                    'Vehicle information not available'
                }
              </p>
              <p className="text-xs md:text-sm text-gray-500">
                Order Date: {formatDate(order.created_at)}
                {order.actual_delivery_date && <span className="hidden sm:inline"> • Delivered: {formatDate(order.actual_delivery_date)}</span>}
              </p>
              {order.actual_delivery_date && (
                <p className="text-xs text-gray-500 sm:hidden mt-1">
                  Delivered: {formatDate(order.actual_delivery_date)}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <Link
                href="/orders"
                className="inline-flex items-center justify-center px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
              >
                <ArrowLeft className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Back to Orders
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Order Progress */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="text-base md:text-lg">Order Progress</CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                <div className="space-y-3 md:space-y-4">
                  {generateTimeline(order).map((step, index, steps) => (
                    <div key={step.step} className="flex items-start">
                      <div className="flex flex-col items-center mr-3 md:mr-4">
                        <div
                          className={`w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center border-2 ${
                            step.completed
                              ? step.current
                                ? "bg-purple-600 border-purple-600 text-white"
                                : "bg-green-600 border-green-600 text-white"
                              : "bg-white border-gray-300 text-gray-400"
                          }`}
                        >
                          {step.completed ? <CheckCircle className="h-3 w-3 md:h-4 md:w-4" /> : <Clock className="h-3 w-3 md:h-4 md:w-4" />}
                        </div>
                        {index < steps.length - 1 && (
                          <div
                            className={`w-0.5 h-6 md:h-8 mt-2 ${steps[index + 1].completed ? "bg-green-600" : "bg-gray-300"}`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <p
                          className={`text-xs md:text-sm font-medium ${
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
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Vehicle Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const vehicle = order.vehicle || order.quote?.vehicles?.[0]
                  return vehicle ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <p className="text-xs md:text-sm font-medium text-gray-500">Vehicle</p>
                        <p className="text-sm md:text-lg font-semibold text-gray-900">
                          {vehicle.year} {vehicle.make} {vehicle.model}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs md:text-sm font-medium text-gray-500">VIN</p>
                        <p className="text-xs md:text-sm text-gray-900 font-mono break-all">{vehicle.vin || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-xs md:text-sm font-medium text-gray-500">Condition</p>
                        <p className="text-xs md:text-sm text-gray-900 capitalize">{vehicle.condition.replace('_', ' ')}</p>
                      </div>
                      <div>
                        <p className="text-xs md:text-sm font-medium text-gray-500">Transport Type</p>
                        <p className="text-xs md:text-sm text-gray-900 capitalize">{vehicle.transportType}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500">Vehicle information not available</p>
                  )
                })()}
              </CardContent>
            </Card>

            {/* Route Information */}
            <Card className="group">
              <CardHeader className="p-4 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <CardTitle className="flex items-center text-base md:text-lg">
                    <MapPin className="h-4 w-4 md:h-5 md:w-5 mr-2" />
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
                      className="bg-transparent text-xs md:text-sm"
                    >
                      <Map className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      Show Map
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 md:p-6 space-y-4 md:space-y-6">
                {/* Map Display */}
                {showMap && order.quote?.pickupAddress && order.quote?.deliveryAddress && (
                  <div className="mb-4 md:mb-6">
                    <RouteMap
                      pickup={{
                        address: `${order.quote.pickupAddress}, ${order.quote.pickupCity}, ${order.quote.pickupState}`,
                        city: order.quote.pickupCity
                      }}
                      delivery={{
                        address: `${order.quote.deliveryAddress}, ${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
                        city: order.quote.deliveryCity
                      }}
                    />
                  </div>
                )}

                <div className="border-l-4 border-green-500 pl-3 sm:pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                  <p className="text-sm text-gray-600 mb-2 break-words">
                    {order.quote?.pickupAddress}<br/>
                    {order.quote?.pickupCity}, {order.quote?.pickupState}
                  </p>
                  <div className="space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center text-sm text-gray-500 gap-0 sm:gap-1">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        {getDateLabel(order.status, true)}:
                      </div>
                      <span className="ml-6 sm:ml-0">
                        {order.actual_pickup_date 
                          ? formatDate(order.actual_pickup_date)
                          : order.estimated_pickup_date 
                            ? formatDate(order.estimated_pickup_date)
                            : 'To be scheduled'
                        }
                      </span>
                    </div>
                    {order.quote?.pickupContactName && (
                      <div className="flex flex-col sm:flex-row text-sm text-gray-500">
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact:
                        </div>
                        <span className="ml-6 sm:ml-1 break-words">
                          {order.quote.pickupContactName} - {order.quote.pickupContactPhone}
                        </span>
                      </div>
                    )}
                    {order.quote?.pickupInstructions && (
                      <div className="mt-2 p-2 bg-green-50 rounded border-l-2 border-green-400">
                        <p className="text-xs font-medium text-green-800 mb-1">Pickup Instructions:</p>
                        <p className="text-xs text-green-700 break-words">{order.quote.pickupInstructions}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-l-4 border-blue-500 pl-3 sm:pl-4">
                  <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                  <p className="text-sm text-gray-600 mb-2 break-words">
                    {order.quote?.deliveryAddress}<br/>
                    {order.quote?.deliveryCity}, {order.quote?.deliveryState}
                  </p>
                  <div className="space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center text-sm text-gray-500 gap-0 sm:gap-1">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        {getDateLabel(order.status, false)}:
                      </div>
                      <span className="ml-6 sm:ml-0">
                        {order.actual_delivery_date 
                          ? formatDate(order.actual_delivery_date)
                          : order.estimated_delivery_date 
                            ? formatDate(order.estimated_delivery_date)
                            : 'To be scheduled'
                        }
                      </span>
                    </div>
                    {order.quote?.deliveryContactName && (
                      <div className="flex flex-col sm:flex-row text-sm text-gray-500">
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact:
                        </div>
                        <span className="ml-6 sm:ml-1 break-words">
                          {order.quote.deliveryContactName} - {order.quote.deliveryContactPhone}
                        </span>
                      </div>
                    )}
                    {order.quote?.deliveryInstructions && (
                      <div className="mt-2 p-2 bg-blue-50 rounded border-l-2 border-blue-400">
                        <p className="text-xs font-medium text-blue-800 mb-1">Delivery Instructions:</p>
                        <p className="text-xs text-blue-700 break-words">{order.quote.deliveryInstructions}</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>


          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-4 md:space-y-6">
            {/* Order Summary */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center text-base md:text-lg">
                  <FileText className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6">
                <div className="space-y-2 md:space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Order ID:</span>
                    <span className="text-xs md:text-sm font-medium">{order.order_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Quote ID:</span>
                    <span className="text-xs md:text-sm font-medium">{order.quote?.quoteId}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Amount:</span>
                    <span className="text-lg md:text-xl font-bold text-gray-900">{formatCurrency(order.quote?.totalPrice) || "Quote pending"}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm text-gray-500">Status:</span>
                    <Badge className={`${getStatusColor(order.status)} text-xs px-2 md:px-3 py-1`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </Badge>
                  </div>
                  {(order.actual_pickup_date || order.estimated_pickup_date) && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">{getDateLabel(order.status, true)}:</span>
                      <span className="text-xs md:text-sm text-gray-900">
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
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">{getDateLabel(order.status, false)}:</span>
                      <span className="text-xs md:text-sm text-gray-900">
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

            {/* Carrier Information */}
            {order?.carrier?.id && (
              <Card>
                <CardHeader className="p-4 md:p-6">
                  <CardTitle className="flex items-center text-base md:text-lg">
                    <Truck className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                    Carrier Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 md:p-6">
                  <div className="space-y-2 md:space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs md:text-sm text-gray-500">Carrier:</span>
                      <span className="text-xs md:text-sm font-medium">{order.carrier.name}</span>
                    </div>
                    {order.carrier_contact && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm text-gray-500">Contact:</span>
                        <span className="text-xs md:text-sm text-gray-900">{order.carrier.contactName}</span>
                      </div>
                    )}
                    {order.carrier_phone && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm text-gray-500">Phone:</span>
                        <span className="text-xs md:text-sm text-gray-900">{order.carrier.contactPhone}</span>
                      </div>
                    )}
                    {order.carrier_email && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm text-gray-500">Email:</span>
                        <span className="text-xs md:text-sm text-gray-900">{order.carrier.contactEmail}</span>
                      </div>
                    )}
                  </div>
                  {order.carrier_phone && (
                    <Button variant="outline" className="w-full mt-4 bg-transparent text-xs md:text-sm">
                      <Phone className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                      <a href={"tel:"+order.carrier.contactPhone}>
                      Contact Carrier
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="text-base md:text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-4 md:p-6 space-y-2">
                <Link
                  href={`/quotes/${order.quote?.quoteId}`}
                  className="inline-flex items-center w-full justify-start px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
                >
                  <FileText className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                  View Original Quote
                </Link>
                {order?.invoice ? (
                  <Link
                    href={`/invoices/${order.invoice?.invoiceNumber}`}
                    className="inline-flex items-center w-full justify-start px-3 md:px-4 py-2 border border-gray-300 bg-transparent hover:bg-gray-50 text-gray-600 hover:text-gray-900 rounded-md transition-colors font-medium text-xs md:text-sm"
                  >
                    <CreditCard className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    View Invoice
                  </Link>
                ) : (
                  <Button 
                    variant="outline" 
                    className="w-full justify-start bg-transparent text-xs md:text-sm"
                    disabled
                  >
                    <CreditCard className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Invoice Not Available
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