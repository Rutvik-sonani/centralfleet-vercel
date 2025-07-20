"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Truck,
  MapPin,
  Calendar,
  Phone,
  Shield,
  DollarSign,
  CheckCircle,
  Clock,
  Package,
  MessageCircle,
  Download,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react"

interface EnhancedOrderCardProps {
  order: {
    id: string
    status: string
    statusLabel: string
    orderDate: string
    estimatedDelivery: string
    vehicle: {
      year: string
      make: string
      model: string
      vin: string
      condition: string
      transportType: string
    }
    route: {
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
    quote: {
      amount: number
      validUntil: string
      instructions: string
    }
    carrier: {
      name: string
      transportType: string
      insurance: string
    }
    timeline: Array<{
      step: string
      completed: boolean
      date: string | null
      time: string | null
      current?: boolean
    }>
    updates: Array<{
      message: string
      date: string
      time: string
      type: string
    }>
    invoice?: {
      id: string
      number: string
      paymentStatus: string
    }
    paymentStatus: string
    trackingNumber?: string
  }
  onTrackShipment?: () => void
  onContactSupport?: () => void
  onViewInvoice?: () => void
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800 border border-green-200"
    case "in_transit":
      return "bg-purple-100 text-purple-800 border border-purple-200"
    case "confirmed":
      return "bg-blue-100 text-blue-800 border border-blue-200"
    case "pending":
      return "bg-orange-100 text-orange-800 border border-orange-200"
    case "cancelled":
      return "bg-red-100 text-red-800 border border-red-200"
    default:
      return "bg-gray-100 text-gray-800 border border-gray-200"
  }
}

const getPaymentStatusColor = (status: string) => {
  switch (status) {
    case 'paid':
      return 'bg-green-100 text-green-800 border border-green-200'
    case 'unpaid':
      return 'bg-orange-100 text-orange-800 border border-orange-200'
    case 'overdue':
      return 'bg-red-100 text-red-800 border border-red-200'
    case 'processing':
      return 'bg-blue-100 text-blue-800 border border-blue-200'
    default:
      return 'bg-gray-100 text-gray-800 border border-gray-200'
  }
}

export default function EnhancedOrderCard({ 
  order, 
  onTrackShipment, 
  onContactSupport, 
  onViewInvoice 
}: EnhancedOrderCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className="w-full">
      {/* Header */}
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-lg font-semibold">{order.id}</CardTitle>
            <Badge className={`text-xs px-2 py-1 ${getStatusColor(order.status)}`}>
              {order.statusLabel}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="h-8 w-8 p-0"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-gray-900">
            {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
          </p>
          <p className="text-xs text-gray-500">
            Order Date: {order.orderDate} • Est. Delivery: {order.estimatedDelivery}
          </p>
        </div>
      </CardHeader>

      {/* Quick Actions - Always Visible */}
      <CardContent className="pt-0 pb-3">
        <div className="flex gap-2 mb-4">
          <Button 
            onClick={onTrackShipment} 
            size="sm" 
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Truck className="h-3 w-3 mr-1" />
            Track
          </Button>
          <Button onClick={onContactSupport} size="sm" variant="outline" className="flex-1">
            <MessageCircle className="h-3 w-3 mr-1" />
            Support
          </Button>
          {order.invoice && (
            <Button onClick={onViewInvoice} size="sm" variant="outline" className="flex-1">
              <Eye className="h-3 w-3 mr-1" />
              Invoice
            </Button>
          )}
        </div>

        {/* Expanded Content */}
        {expanded && (
          <div className="space-y-4 border-t pt-4">
            {/* Progress Timeline - Compact */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">Progress</h4>
              <div className="space-y-2">
                {order.timeline.map((step, index) => (
                  <div key={step.step} className="flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center ${
                        step.completed
                          ? step.current
                            ? "bg-purple-600 text-white"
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
                    <span className={`text-xs ${step.completed ? "text-gray-900" : "text-gray-400"}`}>
                      {step.step}
                    </span>
                    {step.date && (
                      <span className="text-xs text-gray-500 ml-auto">
                        {step.date}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Vehicle & Route Info */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                  <Package className="h-3 w-3 mr-1" />
                  Vehicle
                </h4>
                <div className="text-xs text-gray-600 space-y-1">
                  <div className="flex justify-between">
                    <span>VIN:</span>
                    <span className="font-mono">{order.vehicle.vin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Condition:</span>
                    <span>{order.vehicle.condition}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transport:</span>
                    <span>{order.vehicle.transportType}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                  <MapPin className="h-3 w-3 mr-1" />
                  Route
                </h4>
                <div className="space-y-2">
                  <div className="border-l-2 border-green-500 pl-2">
                    <p className="text-xs font-medium text-green-900">Pickup</p>
                    <p className="text-xs text-gray-600">{order.route.pickup.address}</p>
                    <p className="text-xs text-gray-500">{order.route.pickup.date}</p>
                  </div>
                  <div className="border-l-2 border-blue-500 pl-2">
                    <p className="text-xs font-medium text-blue-900">Delivery</p>
                    <p className="text-xs text-gray-600">{order.route.delivery.address}</p>
                    <p className="text-xs text-gray-500">{order.route.delivery.date}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quote & Payment */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" />
                  Quote
                </h4>
                <div className="text-xs text-gray-600">
                  <div className="font-bold text-lg text-gray-900">
                    ${order.quote.amount.toLocaleString()}
                  </div>
                  <div>Valid until {order.quote.validUntil}</div>
                </div>
              </div>

              {order.invoice && (
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Payment</h4>
                  <div className="text-xs">
                    <Badge className={`text-xs px-2 py-1 ${getPaymentStatusColor(order.invoice.paymentStatus)}`}>
                      {order.invoice.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                    </Badge>
                    <div className="text-gray-500 mt-1">{order.invoice.number}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Carrier Info */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                <Truck className="h-3 w-3 mr-1" />
                Carrier
              </h4>
              <div className="text-xs text-gray-600 space-y-1">
                <div>{order.carrier.name}</div>
                <div className="flex items-center">
                  <Shield className="h-3 w-3 text-green-600 mr-1" />
                  {order.carrier.insurance}
                </div>
                {order.trackingNumber && (
                  <div className="flex justify-between">
                    <span>Tracking:</span>
                    <span className="font-mono">{order.trackingNumber}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Updates */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">Recent Updates</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {order.updates.slice(0, 3).map((update, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <div className="bg-blue-100 p-1 rounded-full flex-shrink-0 mt-0.5">
                      <CheckCircle className="h-2 w-2 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900">{update.message}</p>
                      <p className="text-xs text-gray-500">{update.date}, {update.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}