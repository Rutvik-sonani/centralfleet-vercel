"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Calendar, Eye, Download, Truck, MoreVertical } from "lucide-react"
import { useState } from "react"
import { MobileCard, useTouchInteractions } from "@/components/ui/mobile-optimizations"

interface Order {
  id: string
  vehicle: {
    year: string
    make: string
    model: string
    vin: string
  }
  route: {
    from: string
    to: string
  }
  status: string
  statusLabel: string
  amount: string
  requestDate: string
  paymentStatus: string
}

interface MobileOrderCardProps {
  order: Order
  onViewDetails: (order: Order) => void
  onTrackShipment: (order: Order) => void
  onDownloadPDF?: (order: Order) => void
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
    case "quote_declined":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getPaymentStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-500"
    case "unpaid":
      return "bg-orange-500"
    case "overdue":
      return "bg-red-500"
    case "pending":
      return "bg-gray-400"
    default:
      return "bg-gray-400"
  }
}

export default function MobileOrderCard({
  order,
  onViewDetails,
  onTrackShipment,
  onDownloadPDF,
}: MobileOrderCardProps) {
  const [showActions, setShowActions] = useState(false)
  const { handleTouchStart, handleTouchMove, handleTouchEnd } = useTouchInteractions()

  const handleSwipe = () => {
    const swipeResult = handleTouchEnd()
    if (swipeResult?.isLeftSwipe) {
      setShowActions(true)
    } else if (swipeResult?.isRightSwipe) {
      setShowActions(false)
    }
  }

  return (
    <div className="relative">
      <MobileCard className="p-4 mb-3" onClick={() => onViewDetails(order)} hoverable>
        <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleSwipe}>
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-lg font-semibold text-blue-600">{order.id}</h3>
                <Badge className={`status-badge ${getStatusColor(order.status)} text-xs`}>{order.statusLabel}</Badge>
              </div>
              <p className="text-sm text-gray-600">
                {order.vehicle.year} {order.vehicle.make} {order.vehicle.model}
              </p>
              <p className="text-xs text-gray-500">VIN: ...{order.vehicle.vin.slice(-6)}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-gray-900">{order.amount}</p>
              {order.amount !== "Pending" && (
                <div className="flex items-center justify-end mt-1">
                  <div
                    className={`w-2 h-2 rounded-full ${getPaymentStatusColor(order.paymentStatus)}`}
                    title={`Payment: ${order.paymentStatus}`}
                  />
                  <span className="text-xs text-gray-500 ml-1 capitalize">{order.paymentStatus}</span>
                </div>
              )}
            </div>
          </div>

          {/* Route */}
          <div className="flex items-center text-sm text-gray-600 mb-3">
            <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">
              {order.route.from} → {order.route.to}
            </span>
          </div>

          {/* Date */}
          <div className="flex items-center text-xs text-gray-500 mb-4">
            <Calendar className="h-3 w-3 mr-1" />
            Order Date: {order.requestDate}
          </div>

          {/* Mobile Actions */}
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails(order)
              }}
              className="flex-1 text-xs"
            >
              <Eye className="h-3 w-3 mr-1" />
              View
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onTrackShipment(order)
              }}
              className="flex-1 text-xs"
            >
              <Truck className="h-3 w-3 mr-1" />
              Track
            </Button>
            {onDownloadPDF && (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onDownloadPDF(order)
                }}
                className="text-xs"
              >
                <Download className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Swipe indicator */}
          <div className="absolute top-1/2 right-2 transform -translate-y-1/2 text-gray-300">
            <MoreVertical className="h-4 w-4" />
          </div>
        </div>
      </MobileCard>

      {/* Swipe Actions Panel */}
      {showActions && (
        <div className="absolute inset-0 bg-blue-50 rounded-xl border border-blue-200 p-4 flex items-center justify-end space-x-2 z-10">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onViewDetails(order)
              setShowActions(false)
            }}
          >
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onTrackShipment(order)
              setShowActions(false)
            }}
          >
            <Truck className="h-4 w-4 mr-1" />
            Track
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowActions(false)}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}
