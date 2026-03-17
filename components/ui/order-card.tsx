"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  MapPin,
  Calendar,
  Eye,
  MoreVertical,
  Package,
  User,
  Truck,
} from "lucide-react"

interface OrderCardProps {
  order: {
    id: string
    order_id: string
    status: string
    created_at: string
    estimated_pickup_date?: string
    vehicle?: {
      year: number
      make: string
      model: string
      vin?: string
    }
    quote?: {
      pickupCity: string
      pickupState: string
      deliveryCity: string
      deliveryState: string
      totalPrice?: number
    }
    customer?: {
      first_name: string
      last_name: string
      company: string
    }
    carrier_name?: string
    assigned_va?: string
    revenue?: number
  }
  onViewDetails: (order: any) => void
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "confirmed":
    case "order_received":
      return "bg-blue-100 text-blue-800"
    case "pending":
    case "awaiting_pickup":
      return "bg-orange-100 text-orange-800"
    case "cancelled":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getStatusLabel = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "Delivered"
    case "in_transit":
      return "In Transit"
    case "confirmed":
    case "order_received":
      return "Order Received"
    case "pending":
    case "awaiting_pickup":
      return "Awaiting Pickup"
    case "cancelled":
      return "Cancelled"
    default:
      return status.charAt(0).toUpperCase() + status.slice(1)
  }
}

export default function OrderCard({
  order,
  onViewDetails,
}: OrderCardProps) {
  const [showActions, setShowActions] = useState(false)

  const formatCurrency = (amount?: number) => {
    if (!amount) return "$0"
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  const getCustomerName = () => {
    if (order.customer?.company) {
      return order.customer.company
    }
    if (order.customer?.first_name || order.customer?.last_name) {
      return `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim()
    }
    return "Customer"
  }

  return (
    <Card className="hover:shadow-md transition-shadow duration-200 cursor-pointer">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-blue-600 cursor-pointer hover:text-blue-800">
              {order.order_id}
            </h3>
          </div>
          <Badge className={`${getStatusColor(order.status)} text-xs px-2 py-1`}>
            {getStatusLabel(order.status)}
          </Badge>
        </div>


        {/* Vehicle Information */}
        <div className="flex items-start space-x-2 mb-3">
          <Package className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-gray-900">
              {order.vehicle?.year} {order.vehicle?.make} {order.vehicle?.model}
            </p>
            <p className="text-xs text-gray-500">
              Vehicle Type: {order.vehicle?.type || "—"}
            </p>
            <p className="text-xs text-gray-500">
              VIN: {order.vehicle?.vin || "N/A"}
            </p>
          </div>
        </div>

        {/* Route Information */}
        <div className="flex items-start space-x-2 mb-3">
          <MapPin className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-gray-900">
              {order.quote?.pickupCity}, {order.quote?.pickupState} → {order.quote?.deliveryCity}, {order.quote?.deliveryState}
            </p>
            {order.estimated_pickup_date && (
              <p className="text-xs text-gray-500">
                Pickup: {formatDate(order.estimated_pickup_date)}
              </p>
            )}
          </div>
        </div>

        {/* Agent and Carrier Information */}
        <div className="flex items-start space-x-2 mb-4">
          <User className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-gray-900">
              VA: {order.assigned_va || "Unassigned"}
            </p>
            <div className="flex items-center space-x-1">
              {order.carrier_name ? (
                <>
                  <Truck className="h-3 w-3 text-green-600" />
                  <p className="text-xs text-gray-500">
                    {order.carrier_name}
                  </p>
                </>
              ) : (
                <p className="text-xs text-gray-500">
                  No carrier assigned
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Revenue Information */}
        <div className="mb-4">
          <p className="text-xs text-gray-600">Revenue</p>
          <p className="text-lg font-bold text-gray-900">
            {formatCurrency(order.revenue || order.quote?.totalPrice)}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <Calendar className="h-3 w-3" />
            <span>{formatDate(order.created_at)}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails(order)
              }}
              className="h-8 px-3 text-xs"
            >
              <Eye className="h-3 w-3 mr-1" />
              View
            </Button>
          </div>
        </div>

        {/* Actions Dropdown */}
        {showActions && (
          <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10 min-w-[120px]">
            <div className="py-1">
              <button
                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                onClick={(e) => {
                  e.stopPropagation()
                  onViewDetails(order)
                  setShowActions(false)
                }}
              >
                View Details
              </button>
              <button
                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                onClick={(e) => {
                  e.stopPropagation()
                  // Add download functionality here
                  setShowActions(false)
                }}
              >
                Download PDF
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
