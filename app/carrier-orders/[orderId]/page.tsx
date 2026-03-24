"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Calendar, MapPin, Phone, Truck, Box } from "lucide-react"

interface CarrierOrder {
  id: string
  orderId: string
  status: string
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  actualPickupDate?: string
  actualDeliveryDate?: string
  carrierName?: string
  carrierEmail?: string
  quote?: {
    vehicles?: Array<{
      year?: string
      make?: string
      model?: string
      vin?: string
      type?: string
      transportType?: string
      condition?: string
    }>
    pickupCity?: string
    pickupState?: string
    deliveryCity?: string
    deliveryState?: string
    pickupAddress?: string
    deliveryAddress?: string
    pickupContactName?: string
    pickupContactPhone?: string
    deliveryContactName?: string
    deliveryContactPhone?: string
  }
}

const formatDate = (value?: string) => {
  if (!value) return "Not set"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleDateString()
}

const formatStatusLabel = (status?: string) => {
  if (!status) return "Unknown"
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

const getStatusBadgeClass = (status?: string) => {
  switch (status) {
    case "DISPATCHED":
      return "bg-blue-100 text-blue-700 border-blue-200"
    case "IN_TRANSIT":
      return "bg-amber-100 text-amber-700 border-amber-200"
    case "DELIVERED":
      return "bg-green-100 text-green-700 border-green-200"
    case "CANCELLED":
      return "bg-red-100 text-red-700 border-red-200"
    default:
      return "bg-gray-100 text-gray-700 border-gray-200"
  }
}

const formatDateTime = (value?: string) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString()
}

const formatContactLine = (name?: string, phone?: string) => {
  const displayName = name?.trim() || "N/A"
  const displayPhone = phone?.trim() || "-"
  return `${displayName} - ${displayPhone}`
}

export default function CarrierOrdersLegacyRedirectPage() {
  const params = useParams()
  const orderId = params.orderId as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [order, setOrder] = useState<CarrierOrder | null>(null)

  useEffect(() => {
    const loadOrder = async () => {
      if (!orderId) return
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/carrier/update-dates/${orderId}`)
        const result = await response.json()

        if (!response.ok || !result?.success) {
          setError(result?.message || "Order not found")
          return
        }

        setOrder(result.data)
      } catch (loadError) {
        console.error("Failed to load carrier order details:", loadError)
        setError("Failed to load order details")
      } finally {
        setLoading(false)
      }
    }

    loadOrder()
  }, [orderId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dispatch order details...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error || "Order not found"}
            </AlertDescription>
          </Alert>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-6 px-4">
        <Card className="border border-gray-200 shadow-sm">
          <CardHeader className="pb-3 border-b border-gray-100">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-gray-600" />
                Order #{order.orderId}
              </span>
              <Badge className={getStatusBadgeClass(order.status)}>{formatStatusLabel(order.status)}</Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="pt-4 space-y-6">
            <div className="text-sm text-gray-700 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-500">Carrier</p>
                <p>{order.carrierName || "Not assigned"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Pickup Date</p>
                <p>{formatDate(order.estimatedPickupDate)}{formatDateTime(order.actualPickupDate) ? ` (Actual: ${formatDateTime(order.actualPickupDate)})` : ""}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Delivery Date</p>
                <p>{formatDate(order.estimatedDeliveryDate)}</p>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-gray-600" />
                Route Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-900">Pickup</p>
                  <p className="text-gray-700">{order.quote?.pickupAddress || "Not available"}</p>
                  <p className="text-gray-600">{order.quote?.pickupCity || "Unknown"}, {order.quote?.pickupState || "Unknown"}</p>
                  <p className="text-gray-600 mt-1 flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{formatContactLine(order.quote?.pickupContactName, order.quote?.pickupContactPhone)}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Delivery</p>
                  <p className="text-gray-700">{order.quote?.deliveryAddress || "Not available"}</p>
                  <p className="text-gray-600">{order.quote?.deliveryCity || "Unknown"}, {order.quote?.deliveryState || "Unknown"}</p>
                  <p className="text-gray-600 mt-1 flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{formatContactLine(order.quote?.deliveryContactName, order.quote?.deliveryContactPhone)}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-3">
                <Box className="h-4 w-4 text-gray-600" />
                Vehicle Information
              </h3>
              {order.quote?.vehicles?.length ? (
                <div className="space-y-4">
                  {order.quote.vehicles.map((vehicle, index) => (
                    <div key={`vehicle-${index}`} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-gray-500">Vehicle</p>
                        <p className="font-semibold text-gray-900">{vehicle.year || ""} {vehicle.make || ""} {vehicle.model || ""}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">VIN</p>
                        <p className="text-gray-900 break-all">{vehicle.vin || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Condition</p>
                        <p className="text-gray-900">{vehicle.condition || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Vehicle Type</p>
                        <p className="text-gray-900">{vehicle.type || "N/A"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Transport Type</p>
                        <p className="text-gray-900">{vehicle.transportType || "N/A"}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No vehicle details available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
