"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import GoogleMapsCityAutocomplete from "@/components/ui/google-maps-city-autocomplete"
import { Upload, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AddRateModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved?: () => void
}

const carriers = [
  "Reliable Transport Co.",
  "Express Logistics",
  "Coast to Coast Transport",
  "Swift Transport Solutions",
  "Northern Freight Lines",
  "Prairie Express",
]

const vehicleTypes = ["SUV", "Sedan", "Pick-up"]

export function AddRateModal({ isOpen, onClose, onSaved }: AddRateModalProps) {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    carrier: "",
    originCity: "",
    destinationCity: "",
    vehicleType: "",
    equipment: "open",
    baseRate: "",
    fuelSurcharge: "",
    totalRate: "",
    validUntil: "",
    notes: "",
  })
  const [attachments, setAttachments] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))

    // Auto-calculate total from base rate + fuel surcharge (%): total = base * (1 + fuel% / 100)
    if (field === "baseRate" || field === "fuelSurcharge") {
      const base = field === "baseRate" ? Number.parseFloat(value) || 0 : Number.parseFloat(formData.baseRate) || 0
      const fuelPct = field === "fuelSurcharge" ? Number.parseFloat(value) || 0 : Number.parseFloat(formData.fuelSurcharge) || 0
      const total = base * (1 + fuelPct / 100)
      setFormData((prev) => ({ ...prev, totalRate: total > 0 ? total.toFixed(2) : "" }))
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setAttachments((prev) => [...prev, ...files])
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const resetForm = () => {
    setFormData({
      carrier: "",
      originCity: "",
      destinationCity: "",
      vehicleType: "",
      equipment: "open",
      baseRate: "",
      fuelSurcharge: "",
      totalRate: "",
      validUntil: "",
      notes: "",
    })
    setAttachments([])
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const res = await fetch("/api/admin/rates/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carrierName: formData.carrier,
          originCity: formData.originCity,
          destinationCity: formData.destinationCity,
          vehicleType: formData.vehicleType,
          equipment: formData.equipment,
          baseRate: formData.baseRate ? Number(formData.baseRate) : undefined,
          fuelSurcharge: formData.baseRate && formData.totalRate
            ? Number((Number(formData.totalRate) - Number(formData.baseRate)).toFixed(2))
            : undefined,
          totalRate: formData.totalRate ? Number(formData.totalRate) : undefined,
          validUntil: formData.validUntil || undefined,
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to add rate")
      }

      toast({
        title: "Rate added",
        description: "Manual rate has been saved successfully.",
      })
      resetForm()
      onSaved?.()
      onClose()
    } catch (e) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Failed to add rate",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const isFormValid =
    formData.carrier &&
    formData.originCity &&
    formData.destinationCity &&
    formData.vehicleType &&
    formData.totalRate &&
    formData.validUntil

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Manual Rate</DialogTitle>
          <DialogDescription>Enter rate information manually from carrier communication.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Carrier */}
          <div>
            <Label htmlFor="carrier">Carrier *</Label>
            <Select value={formData.carrier} onValueChange={(value) => handleInputChange("carrier", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select carrier" />
              </SelectTrigger>
              <SelectContent>
                {carriers.map((carrier) => (
                  <SelectItem key={carrier} value={carrier}>
                    {carrier}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Route Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Route Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GoogleMapsCityAutocomplete
                id="origin"
                label="Origin City"
                placeholder="e.g. Toronto, ON"
                value={formData.originCity}
                onChange={(value) => handleInputChange("originCity", value)}
                required
              />
              <GoogleMapsCityAutocomplete
                id="destination"
                label="Destination City"
                placeholder="e.g. Montreal, QC"
                value={formData.destinationCity}
                onChange={(value) => handleInputChange("destinationCity", value)}
                required
              />
            </div>
          </div>

          {/* Vehicle & Equipment */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Vehicle & Equipment</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="vehicleType">Vehicle Type *</Label>
                <Select value={formData.vehicleType} onValueChange={(value) => handleInputChange("vehicleType", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle type" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicleTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="equipment">Equipment Type</Label>
                <Select value={formData.equipment} onValueChange={(value) => handleInputChange("equipment", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="enclosed">Enclosed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Price Breakdown</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="baseRate">Base Rate ($)</Label>
                <Input
                  id="baseRate"
                  type="number"
                  placeholder="0.00"
                  value={formData.baseRate}
                  onChange={(e) => handleInputChange("baseRate", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="fuelSurcharge">Fuel Surcharge (%)</Label>
                <Input
                  id="fuelSurcharge"
                  type="number"
                  min={0}
                  step={0.1}
                  placeholder="0"
                  value={formData.fuelSurcharge}
                  onChange={(e) => handleInputChange("fuelSurcharge", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="totalRate">Total Rate ($) *</Label>
                <Input
                  id="totalRate"
                  type="number"
                  placeholder="0.00"
                  value={formData.totalRate}
                  readOnly
                  className="font-medium bg-gray-50"
                />
              </div>
            </div>
          </div>

          {/* Validity Period */}
          <div>
            <Label htmlFor="validUntil">Valid Until *</Label>
            <Input
              id="validUntil"
              type="date"
              value={formData.validUntil}
              onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
              className="w-full mt-1"
            />
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes about this rate..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>

          {/* File Attachments */}
          <div className="space-y-3">
            <Label>Attachments</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
              <div className="text-center">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">Upload rate sheets, emails, or other documents</p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <Button variant="outline" size="sm" onClick={() => document.getElementById("file-upload")?.click()}>
                  Choose Files
                </Button>
              </div>
            </div>
            {attachments.length > 0 && (
              <div className="space-y-2">
                {attachments.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                    <span className="text-sm text-gray-700">{file.name}</span>
                    <Button variant="ghost" size="sm" onClick={() => removeAttachment(index)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isFormValid || isSubmitting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isSubmitting ? "Saving..." : "Save Rate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
