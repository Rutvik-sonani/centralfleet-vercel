"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Package, Truck, Clock, CheckCircle, AlertCircle, X, Save } from "lucide-react"

interface StatusEditModalProps {
  isOpen: boolean
  onClose: () => void
  currentStatus: string
  currentStatusLabel: string
  onSave: (newStatus: string, statusData: any) => void
  orderType?: "quote" | "order"
}

const statusOptions = {
  quote: [
    { value: "new_request", label: "New Request", color: "bg-blue-100 text-blue-800", icon: Package },
    { value: "sourcing_rates", label: "Sourcing Rates", color: "bg-orange-100 text-orange-800", icon: Clock },
    { value: "quote_sent", label: "Quote Sent", color: "bg-purple-100 text-purple-800", icon: CheckCircle },
    { value: "quote_accepted", label: "Quote Accepted", color: "bg-green-100 text-green-800", icon: CheckCircle },
    { value: "quote_rejected", label: "Quote Rejected", color: "bg-red-100 text-red-800", icon: X },
    { value: "quote_expired", label: "Quote Expired", color: "bg-gray-100 text-gray-800", icon: Clock },
  ],
  order: [
    { value: "order_received", label: "Order Received", color: "bg-blue-100 text-blue-800", icon: Package },
    { value: "dispatched", label: "Dispatched", color: "bg-blue-100 text-blue-800", icon: Truck },
    { value: "awaiting_pickup", label: "Awaiting Pickup", color: "bg-orange-100 text-orange-800", icon: Clock },
    { value: "in_transit", label: "In Transit", color: "bg-purple-100 text-purple-800", icon: Truck },
    { value: "delivered", label: "Delivered", color: "bg-green-100 text-green-800", icon: CheckCircle },
    { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800", icon: X },
  ],
}

export default function StatusEditModal({
  isOpen,
  onClose,
  currentStatus,
  currentStatusLabel,
  onSave,
  orderType = "order",
}: StatusEditModalProps) {
  const [selectedStatus, setSelectedStatus] = useState(currentStatus)
  const [statusNotes, setStatusNotes] = useState("")
  const [updateDate, setUpdateDate] = useState(new Date().toISOString().split("T")[0])
  const [updateTime, setUpdateTime] = useState(new Date().toTimeString().slice(0, 5))
  const [notifyCustomer, setNotifyCustomer] = useState(true)
  const [notifyCarrier, setNotifyCarrier] = useState(false)

  // Additional fields based on status
  const [trackingNumber, setTrackingNumber] = useState("")
  const [currentLocation, setCurrentLocation] = useState("")
  const [estimatedArrival, setEstimatedArrival] = useState("")
  const [cancellationReason, setCancellationReason] = useState("")
  const [deliverySignature, setDeliverySignature] = useState("")

  const availableStatuses = statusOptions[orderType]
  const selectedStatusInfo = availableStatuses.find((s) => s.value === selectedStatus)

  const handleSave = () => {
    const statusData = {
      status: selectedStatus,
      notes: statusNotes,
      updateDate,
      updateTime,
      notifyCustomer,
      notifyCarrier,
      ...(selectedStatus === "in_transit" && {
        trackingNumber,
        currentLocation,
        estimatedArrival,
      }),
      ...(selectedStatus === "cancelled" && {
        cancellationReason,
      }),
      ...(selectedStatus === "delivered" && {
        deliverySignature,
      }),
    }

    onSave(selectedStatus, statusData)
  }

  const getStatusRequiredFields = (status: string) => {
    switch (status) {
      case "in_transit":
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="currentLocation">Current Location</Label>
              <Input
                id="currentLocation"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                placeholder="e.g., Winnipeg, MB"
              />
            </div>
            <div>
              <Label htmlFor="trackingNumber">Tracking Number (Optional)</Label>
              <Input
                id="trackingNumber"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Enter tracking number"
              />
            </div>
            <div>
              <Label htmlFor="estimatedArrival">Estimated Arrival</Label>
              <Input
                id="estimatedArrival"
                type="datetime-local"
                value={estimatedArrival}
                onChange={(e) => setEstimatedArrival(e.target.value)}
              />
            </div>
          </div>
        )
      case "cancelled":
        return (
          <div>
            <Label htmlFor="cancellationReason">Cancellation Reason</Label>
            <Textarea
              id="cancellationReason"
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              placeholder="Explain why the order was cancelled..."
              rows={3}
              required
            />
          </div>
        )
      case "delivered":
        return (
          <div>
            <Label htmlFor="deliverySignature">Delivered To / Signature</Label>
            <Input
              id="deliverySignature"
              value={deliverySignature}
              onChange={(e) => setDeliverySignature(e.target.value)}
              placeholder="Name of person who received delivery"
            />
          </div>
        )
      default:
        return null
    }
  }

  const isFormValid = () => {
    if (selectedStatus === "cancelled" && !cancellationReason.trim()) {
      return false
    }
    return true
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl w-[95vw]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">Update Status</DialogTitle>
              <p className="text-gray-600 mt-1">Change the current status and add update details</p>
            </div>
            <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Current Status */}
          <div className="bg-gray-50 border rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Current Status</h3>
            <Badge className="bg-gray-100 text-gray-800">{currentStatusLabel}</Badge>
          </div>

          {/* New Status Selection */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="newStatus">New Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableStatuses.map((status) => {
                    const Icon = status.icon
                    return (
                      <SelectItem key={status.value} value={status.value}>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          <span>{status.label}</span>
                        </div>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Status Preview */}
            {selectedStatusInfo && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <selectedStatusInfo.icon className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Preview:</span>
                </div>
                <Badge className={selectedStatusInfo.color}>{selectedStatusInfo.label}</Badge>
              </div>
            )}
          </div>

          {/* Status-specific Fields */}
          {getStatusRequiredFields(selectedStatus)}

          {/* Update Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="updateDate">Update Date</Label>
              <Input id="updateDate" type="date" value={updateDate} onChange={(e) => setUpdateDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="updateTime">Update Time</Label>
              <Input id="updateTime" type="time" value={updateTime} onChange={(e) => setUpdateTime(e.target.value)} />
            </div>
          </div>

          {/* Status Notes */}
          <div>
            <Label htmlFor="statusNotes">Update Notes</Label>
            <Textarea
              id="statusNotes"
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              placeholder="Add any relevant notes about this status change..."
              rows={4}
            />
          </div>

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
                  Send status update to customer
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="notifyCarrier"
                  checked={notifyCarrier}
                  onChange={(e) => setNotifyCarrier(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <Label htmlFor="notifyCarrier" className="text-sm font-normal">
                  Notify assigned carrier (if applicable)
                </Label>
              </div>
            </div>
          </div>

          {/* Status Change Impact */}
          {selectedStatus !== currentStatus && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-yellow-900">Status Change Impact</h4>
                  <p className="text-sm text-yellow-800 mt-1">
                    {selectedStatus === "cancelled" && "This will cancel the order and may trigger refund processes."}
                    {selectedStatus === "delivered" &&
                      "This will mark the order as complete and trigger final billing."}
                    {selectedStatus === "in_transit" && "This will update tracking information and notify all parties."}
                    {selectedStatus === "awaiting_pickup" && "This will notify the carrier to schedule pickup."}
                    {!["cancelled", "delivered", "in_transit", "awaiting_pickup"].includes(selectedStatus) &&
                      "This status change will update the order timeline and notify relevant parties."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!isFormValid()} className="bg-blue-600 hover:bg-blue-700">
              <Save className="h-4 w-4 mr-2" />
              Update Status
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
