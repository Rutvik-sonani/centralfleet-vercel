"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Truck, Star, Phone, Mail, AlertTriangle, CheckCircle, DollarSign, Search, X, RefreshCw } from "lucide-react"

interface CarrierChangeModalProps {
  isOpen: boolean
  onClose: () => void
  currentCarrier: any
  onCarrierChange: (newCarrier: any, changeData: any) => void
}

// Sample alternative carriers
const alternativeCarriers = [
  {
    id: "CAR-ALT-001",
    name: "Swift Transport Solutions",
    rating: 4.6,
    onTimeRate: 94,
    dotNumber: "DOT-987654",
    contactPhone: "(416) 555-0301",
    contactEmail: "dispatch@swifttransport.com",
    quote: {
      price: 1380,
      pickupDate: "March 27, 2025",
      deliveryDate: "March 30, 2025",
      transitDays: "2-3 days",
    },
    status: "available",
    activeLoads: 9,
    lastUsed: "March 12, 2025",
  },
  {
    id: "CAR-ALT-002",
    name: "Roadway Express Inc.",
    rating: 4.8,
    onTimeRate: 96,
    dotNumber: "DOT-456789",
    contactPhone: "(905) 555-0402",
    contactEmail: "ops@roadwayexpress.com",
    quote: {
      price: 1450,
      pickupDate: "March 26, 2025",
      deliveryDate: "March 29, 2025",
      transitDays: "2-3 days",
    },
    status: "available",
    activeLoads: 7,
    lastUsed: "March 18, 2025",
  },
  {
    id: "CAR-ALT-003",
    name: "Continental Auto Movers",
    rating: 4.4,
    onTimeRate: 92,
    dotNumber: "DOT-321654",
    contactPhone: "(647) 555-0503",
    contactEmail: "dispatch@continental.com",
    quote: {
      price: 1320,
      pickupDate: "March 28, 2025",
      deliveryDate: "March 31, 2025",
      transitDays: "3-4 days",
    },
    status: "busy",
    activeLoads: 14,
    lastUsed: "March 8, 2025",
  },
]

const changeReasons = [
  { value: "performance_issues", label: "Performance Issues" },
  { value: "schedule_conflict", label: "Schedule Conflict" },
  { value: "better_rate", label: "Better Rate Available" },
  { value: "customer_request", label: "Customer Request" },
  { value: "carrier_unavailable", label: "Carrier Became Unavailable" },
  { value: "damage_concern", label: "Damage/Safety Concern" },
  { value: "other", label: "Other" },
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

const getRatingStars = (rating: number) => {
  return Array.from({ length: 5 }, (_, i) => (
    <Star key={i} className={`h-4 w-4 ${i < Math.floor(rating) ? "text-yellow-400 fill-current" : "text-gray-300"}`} />
  ))
}

export default function CarrierChangeModal({
  isOpen,
  onClose,
  currentCarrier,
  onCarrierChange,
}: CarrierChangeModalProps) {
  const [selectedCarrier, setSelectedCarrier] = useState("")
  const [changeReason, setChangeReason] = useState("")
  const [changeNotes, setChangeNotes] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [notifyCustomer, setNotifyCustomer] = useState(true)
  const [notifyCurrentCarrier, setNotifyCurrentCarrier] = useState(true)
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0])

  const filteredCarriers = alternativeCarriers.filter(
    (carrier) =>
      carrier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      carrier.dotNumber.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const selectedCarrierInfo = filteredCarriers.find((c) => c.id === selectedCarrier)

  const handleCarrierChange = () => {
    if (!selectedCarrierInfo || !changeReason) return

    const changeData = {
      previousCarrier: currentCarrier,
      newCarrier: selectedCarrierInfo,
      reason: changeReason,
      notes: changeNotes,
      effectiveDate,
      notifyCustomer,
      notifyCurrentCarrier,
      changedBy: "Admin User", // This would come from auth context
      changedAt: new Date().toISOString(),
    }

    onCarrierChange(selectedCarrierInfo, changeData)
  }

  const getPriceDifference = () => {
    if (!selectedCarrierInfo || !currentCarrier?.quote?.price) return null

    const difference = selectedCarrierInfo.quote.price - currentCarrier.quote.price
    const isHigher = difference > 0

    return {
      difference: Math.abs(difference),
      isHigher,
      percentage: Math.round((Math.abs(difference) / currentCarrier.quote.price) * 100),
    }
  }

  const priceDiff = getPriceDifference()

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">Change Carrier</DialogTitle>
              <p className="text-gray-600 mt-1">Select a new carrier and provide reason for the change</p>
            </div>
            <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Current Carrier */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <h3 className="font-medium text-red-900">Current Carrier (Being Replaced)</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-red-700">Name:</span>
                <span className="text-red-900 font-medium ml-2">{currentCarrier?.name}</span>
              </div>
              <div>
                <span className="text-red-700">DOT:</span>
                <span className="text-red-900 font-medium ml-2">{currentCarrier?.dotNumber}</span>
              </div>
              <div>
                <span className="text-red-700">Current Rate:</span>
                <span className="text-red-900 font-medium ml-2">
                  ${currentCarrier?.quote?.price?.toLocaleString() || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-red-700">Contact:</span>
                <span className="text-red-900 font-medium ml-2">{currentCarrier?.contactPhone}</span>
              </div>
            </div>
          </div>

          {/* Change Reason */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="changeReason">Reason for Change *</Label>
              <Select value={changeReason} onValueChange={setChangeReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason for carrier change" />
                </SelectTrigger>
                <SelectContent>
                  {changeReasons.map((reason) => (
                    <SelectItem key={reason.value} value={reason.value}>
                      {reason.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="changeNotes">Additional Notes</Label>
              <Textarea
                id="changeNotes"
                value={changeNotes}
                onChange={(e) => setChangeNotes(e.target.value)}
                placeholder="Provide additional details about why the carrier change is necessary..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="effectiveDate">Effective Date</Label>
              <Input
                id="effectiveDate"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
            </div>
          </div>

          <Separator />

          {/* Search New Carrier */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="carrierSearch">Search Alternative Carriers</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="carrierSearch"
                  placeholder="Search by carrier name or DOT number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Available Carriers */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {filteredCarriers.map((carrier) => (
                <div
                  key={carrier.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${
                    selectedCarrier === carrier.id
                      ? "border-green-500 bg-green-50 shadow-md"
                      : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                  }`}
                  onClick={() => setSelectedCarrier(carrier.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <input
                          type="radio"
                          checked={selectedCarrier === carrier.id}
                          onChange={() => setSelectedCarrier(carrier.id)}
                          className="text-green-600 focus:ring-green-500"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h4 className="font-semibold text-gray-900">{carrier.name}</h4>
                            <Badge className={`${getStatusColor(carrier.status)} text-xs px-2 py-1`}>
                              {carrier.status}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              Last used: {carrier.lastUsed}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{carrier.dotNumber}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm ml-6">
                        <div className="flex items-center gap-2">
                          <div className="flex">{getRatingStars(carrier.rating)}</div>
                          <span className="font-medium">{carrier.rating}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span>{carrier.onTimeRate}% on-time</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-500" />
                          <span>{carrier.contactPhone}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-500" />
                          <span className="truncate">{carrier.contactEmail}</span>
                        </div>
                      </div>

                      <div className="mt-3 ml-6 text-sm">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-gray-50 rounded">
                          <div>
                            <span className="text-gray-600">Pickup:</span>
                            <span className="font-medium ml-2">{carrier.quote.pickupDate}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Delivery:</span>
                            <span className="font-medium ml-2">{carrier.quote.deliveryDate}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Transit:</span>
                            <span className="font-medium ml-2">{carrier.quote.transitDays}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-right ml-4">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="h-5 w-5 text-green-600" />
                        <p className="text-2xl font-bold text-gray-900">${carrier.quote.price.toLocaleString()}</p>
                      </div>

                      {currentCarrier?.quote?.price && (
                        <div className="text-sm">
                          {carrier.quote.price > currentCarrier.quote.price ? (
                            <span className="text-red-600 font-medium">
                              +${(carrier.quote.price - currentCarrier.quote.price).toLocaleString()} higher
                            </span>
                          ) : carrier.quote.price < currentCarrier.quote.price ? (
                            <span className="text-green-600 font-medium">
                              -${(currentCarrier.quote.price - carrier.quote.price).toLocaleString()} lower
                            </span>
                          ) : (
                            <span className="text-gray-500">Same price</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredCarriers.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Truck className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No carriers found matching your search.</p>
              </div>
            )}
          </div>

          {/* Price Impact Summary */}
          {selectedCarrierInfo && priceDiff && (
            <div
              className={`rounded-lg p-4 ${
                priceDiff.isHigher ? "bg-red-50 border border-red-200" : "bg-green-50 border border-green-200"
              }`}
            >
              <h4 className={`font-medium mb-2 ${priceDiff.isHigher ? "text-red-900" : "text-green-900"}`}>
                Price Impact Analysis
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className={priceDiff.isHigher ? "text-red-700" : "text-green-700"}>Current Rate:</span>
                  <span className={`font-medium ml-2 ${priceDiff.isHigher ? "text-red-900" : "text-green-900"}`}>
                    ${currentCarrier?.quote?.price?.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className={priceDiff.isHigher ? "text-red-700" : "text-green-700"}>New Rate:</span>
                  <span className={`font-medium ml-2 ${priceDiff.isHigher ? "text-red-900" : "text-green-900"}`}>
                    ${selectedCarrierInfo.quote.price.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className={priceDiff.isHigher ? "text-red-700" : "text-green-700"}>Difference:</span>
                  <span className={`font-medium ml-2 ${priceDiff.isHigher ? "text-red-900" : "text-green-900"}`}>
                    {priceDiff.isHigher ? "+" : "-"}${priceDiff.difference.toLocaleString()}({priceDiff.percentage}%{" "}
                    {priceDiff.isHigher ? "increase" : "decrease"})
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Notification Options */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-700">Notifications</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="notifyCustomer"
                  checked={notifyCustomer}
                  onChange={(e) => setNotifyCustomer(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="notifyCustomer" className="text-sm font-normal">
                  Notify customer about carrier change
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="notifyCurrentCarrier"
                  checked={notifyCurrentCarrier}
                  onChange={(e) => setNotifyCurrentCarrier(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="notifyCurrentCarrier" className="text-sm font-normal">
                  Notify current carrier about cancellation
                </Label>
              </div>
            </div>
          </div>

          {/* Warning Notice */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-yellow-900">Important Notice</h4>
                <p className="text-sm text-yellow-800 mt-1">
                  Changing carriers may impact pickup/delivery dates and could incur cancellation fees from the current
                  carrier. Please ensure all stakeholders are informed of this change.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleCarrierChange}
              disabled={!selectedCarrier || !changeReason}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Change Carrier
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
