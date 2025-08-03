"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Truck, X } from "lucide-react"

interface CarrierQuote {
  id: string
  name: string
  rating: number
  onTimeRate: number
  responseTime: string
  dotNumber: string
  contactPhone: string
  contactEmail: string
  status: "available" | "busy" | "unavailable"
  activeLoads: number
  coverage: string[]
  quote: {
    price: number
    pickupDate: string
    deliveryDate: string
    validUntil: string
    transitDays: string
  }
}

interface DispatchInterfaceModalProps {
  isOpen: boolean
  onClose: () => void
  order: any
  onDispatch: (dispatchData: any) => void
}

// Sample alternative carriers with quotes for dispatch management
const sampleAlternativeCarriers: CarrierQuote[] = [
  {
    id: "CAR-001",
    name: "Premium Transport Co.",
    rating: 4.8,
    onTimeRate: 96,
    responseTime: "2.5 hours",
    dotNumber: "DOT-789012",
    contactPhone: "(416) 555-0101",
    contactEmail: "dispatch@premiumtransport.com",
    status: "available",
    activeLoads: 8,
    coverage: ["ON", "BC", "AB"],
    quote: {
      price: 1425,
      pickupDate: "March 26, 2025",
      deliveryDate: "March 29, 2025",
      validUntil: "March 30, 2025",
      transitDays: "2-3 days",
    },
  },
  {
    id: "CAR-002",
    name: "Cross Country Logistics",
    rating: 4.6,
    onTimeRate: 94,
    responseTime: "1.8 hours",
    dotNumber: "DOT-901234",
    contactPhone: "(514) 555-0202",
    contactEmail: "dispatch@crosscountry.com",
    status: "available",
    activeLoads: 12,
    coverage: ["ON", "QC", "BC", "AB"],
    quote: {
      price: 1375,
      pickupDate: "March 27, 2025",
      deliveryDate: "March 31, 2025",
      validUntil: "March 30, 2025",
      transitDays: "3-4 days",
    },
  },
  {
    id: "CAR-003",
    name: "Swift Auto Transport",
    rating: 4.4,
    onTimeRate: 92,
    responseTime: "4.1 hours",
    dotNumber: "DOT-567890",
    contactPhone: "(905) 555-0404",
    contactEmail: "dispatch@swiftauto.com",
    status: "busy",
    activeLoads: 10,
    coverage: ["ON", "BC"],
    quote: {
      price: 1450,
      pickupDate: "March 26, 2025",
      deliveryDate: "March 29, 2025",
      validUntil: "March 30, 2025",
      transitDays: "2-3 days",
    },
  },
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "available":
      return "bg-green-100 text-green-800"
    case "busy":
      return "bg-orange-100 text-orange-800"
    case "unavailable":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

// Helper function to calculate dates based on carrier selection
const calculateDatesForCarrier = (carrier: CarrierQuote, orderDate: string) => {
  const today = new Date()
  const orderCreated = new Date(orderDate)

  // Calculate pickup date (2-3 days from order for first carrier, 3-4 for second, etc.)
  const pickupDaysFromOrder = carrier.id === "CAR-001" ? 2 : carrier.id === "CAR-002" ? 3 : 2
  const pickupDate = new Date(today)
  pickupDate.setDate(today.getDate() + pickupDaysFromOrder)

  // Calculate delivery date based on transit days
  const transitDays = carrier.id === "CAR-001" ? 3 : carrier.id === "CAR-002" ? 4 : 3
  const deliveryDate = new Date(pickupDate)
  deliveryDate.setDate(pickupDate.getDate() + transitDays)

  return {
    pickup: pickupDate.toISOString().split("T")[0],
    delivery: deliveryDate.toISOString().split("T")[0],
  }
}

export default function DispatchInterfaceModal({ isOpen, onClose, order, onDispatch }: DispatchInterfaceModalProps) {
  const [selectedDispatchCarrier, setSelectedDispatchCarrier] = useState("CAR-001") // Pre-select first carrier
  const [dispatchInstructions, setDispatchInstructions] = useState("")
  const [dispatchPickupDate, setDispatchPickupDate] = useState("")
  const [dispatchDeliveryDate, setDispatchDeliveryDate] = useState("")

  // Auto-calculate dates when carrier selection changes
  useEffect(() => {
    if (selectedDispatchCarrier && order) {
      const selectedCarrier = sampleAlternativeCarriers.find((c) => c.id === selectedDispatchCarrier)
      if (selectedCarrier) {
        const dates = calculateDatesForCarrier(selectedCarrier, order.createdDate)
        setDispatchPickupDate(dates.pickup)
        setDispatchDeliveryDate(dates.delivery)
      }
    }
  }, [selectedDispatchCarrier, order])

  const handleDispatch = () => {
    if (!order || !selectedDispatchCarrier) return

    const selectedCarrier = sampleAlternativeCarriers.find((c) => c.id === selectedDispatchCarrier)
    if (!selectedCarrier) return

    const dispatchData = {
      carrier: {
        id: selectedCarrier.id,
        name: selectedCarrier.name,
        rating: selectedCarrier.rating,
        onTimeRate: selectedCarrier.onTimeRate,
        dotNumber: selectedCarrier.dotNumber,
        contactPhone: selectedCarrier.contactPhone,
        contactEmail: selectedCarrier.contactEmail,
        contactPerson: "Dispatch Team",
      },
      carrierCost: selectedCarrier.quote.price,
      pickupDate: dispatchPickupDate,
      deliveryDate: dispatchDeliveryDate,
      instructions: dispatchInstructions,
      dispatchedBy: order?.assignedVA || "System",
      dispatchedAt: new Date().toISOString(),
    }

    onDispatch(dispatchData)
  }

  if (!isOpen || !order) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Dispatch Order</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-6">
          {/* Order Summary */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">Order Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-blue-700">Order ID:</span>
                <span className="text-blue-900 font-medium ml-2">{order.id}</span>
              </div>
              <div>
                <span className="text-blue-700">Customer:</span>
                <span className="text-blue-900 font-medium ml-2">{order.customer?.name}</span>
              </div>
              <div>
                <span className="text-blue-700">Vehicle:</span>
                <span className="text-blue-900 font-medium ml-2">
                  {order.vehicle?.year} {order.vehicle?.make} {order.vehicle?.model}
                </span>
              </div>
              <div>
                <span className="text-blue-700">Route:</span>
                <span className="text-blue-900 font-medium ml-2">
                  {order.route?.from} → {order.route?.to}
                </span>
              </div>
            </div>
          </div>

          {/* Carrier Selection */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Select Carrier</h3>
            <div className="space-y-3">
              {sampleAlternativeCarriers.map((carrier) => (
                <div
                  key={carrier.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${
                    selectedDispatchCarrier === carrier.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setSelectedDispatchCarrier(carrier.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <input
                          type="radio"
                          checked={selectedDispatchCarrier === carrier.id}
                          onChange={() => setSelectedDispatchCarrier(carrier.id)}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <h4 className="font-medium text-gray-900">{carrier.name}</h4>
                        <Badge className={`${getStatusColor(carrier.status)} text-xs px-2 py-1`}>
                          {carrier.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 ml-6">
                        <div>DOT: {carrier.dotNumber}</div>
                        <div>Rating: {carrier.rating}/5</div>
                        <div>On-Time: {carrier.onTimeRate}%</div>
                        <div>Active Loads: {carrier.activeLoads}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">${carrier.quote.price.toLocaleString()}</p>
                      <p className="text-sm text-gray-600">{carrier.quote.transitDays}</p>
                      {order.customerPrice && (
                        <div className="mt-1 text-xs">
                          <span className="text-gray-500">Margin: </span>
                          <span className="font-medium text-green-600">
                            ${(order.customerPrice - carrier.quote.price).toLocaleString()} (
                            {Math.round(((order.customerPrice - carrier.quote.price) / order.customerPrice) * 100)}%)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pickupDate">Est. Pickup Date</Label>
              <Input
                id="pickupDate"
                type="date"
                value={dispatchPickupDate}
                onChange={(e) => setDispatchPickupDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="deliveryDate">Est. Delivery Date</Label>
              <Input
                id="deliveryDate"
                type="date"
                value={dispatchDeliveryDate}
                onChange={(e) => setDispatchDeliveryDate(e.target.value)}
              />
            </div>
          </div>

          {/* Instructions */}
          <div>
            <Label htmlFor="instructions">Dispatch Instructions (Optional)</Label>
            <Textarea
              id="instructions"
              placeholder="Add any special instructions for the carrier..."
              value={dispatchInstructions}
              onChange={(e) => setDispatchInstructions(e.target.value)}
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleDispatch} className="bg-blue-600 hover:bg-blue-700">
              <Truck className="h-4 w-4 mr-2" />
              Dispatch Order
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
