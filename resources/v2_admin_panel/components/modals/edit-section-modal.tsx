"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { X, Plus, Trash2, Loader2 } from "lucide-react"

interface EditSectionModalProps {
  isOpen: boolean
  onClose: () => void
  section: string
  data: any
  onSave: (updatedData: any) => void
}

export default function EditSectionModal({ isOpen, onClose, section, data, onSave }: EditSectionModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  useEffect(() => {
    if (isOpen && data) {
      setFormData({ ...data })
      setErrors({})
    }
  }, [isOpen, data, section])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}

    if (section === "company") {
      if (!formData.mcNumber?.trim()) {
        newErrors.mcNumber = "MC Number is required"
      }
      if (!formData.dotNumber?.trim()) {
        newErrors.dotNumber = "DOT Number is required"
      }
      if (!formData.paymentTerms?.trim()) {
        newErrors.paymentTerms = "Payment terms are required"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm()) return

    setIsLoading(true)
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))
      onSave(formData)
    } catch (error) {
      console.error("Failed to save:", error)
      setErrors({ general: "Failed to save changes. Please try again." })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setFormData({})
    setErrors({})
    onClose()
  }

  const addItem = (field: string, prompt: string) => {
    const newItem = window.prompt(prompt)
    if (newItem && newItem.trim()) {
      const updatedItems = [...(formData[field] || []), newItem.trim()]
      setFormData({ ...formData, [field]: updatedItems })
    }
  }

  const removeItem = (field: string, itemToRemove: string) => {
    const updatedItems = formData[field]?.filter((item: string) => item !== itemToRemove) || []
    setFormData({ ...formData, [field]: updatedItems })
  }

  if (!isOpen) return null

  const getModalTitle = () => {
    switch (section) {
      case "company":
        return "Edit Company Details"
      case "coverage":
        return "Edit Coverage Areas & Equipment"
      case "performance":
        return "Edit Performance Notes"
      default:
        return "Edit Section"
    }
  }

  const renderCompanyForm = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="mcNumber">MC Number *</Label>
        <Input
          id="mcNumber"
          value={formData.mcNumber || ""}
          onChange={(e) => setFormData({ ...formData, mcNumber: e.target.value })}
          placeholder="MC-123456"
          className={errors.mcNumber ? "border-red-300" : ""}
        />
        {errors.mcNumber && <p className="text-sm text-red-600 mt-1">{errors.mcNumber}</p>}
      </div>

      <div>
        <Label htmlFor="dotNumber">DOT Number *</Label>
        <Input
          id="dotNumber"
          value={formData.dotNumber || ""}
          onChange={(e) => setFormData({ ...formData, dotNumber: e.target.value })}
          placeholder="DOT-789012"
          className={errors.dotNumber ? "border-red-300" : ""}
        />
        {errors.dotNumber && <p className="text-sm text-red-600 mt-1">{errors.dotNumber}</p>}
      </div>

      <div>
        <Label htmlFor="insuranceAmount">Insurance Amount</Label>
        <Input
          id="insuranceAmount"
          type="number"
          value={formData.insuranceAmount || ""}
          onChange={(e) => setFormData({ ...formData, insuranceAmount: Number.parseInt(e.target.value) || 0 })}
          placeholder="1000000"
        />
      </div>

      <div>
        <Label htmlFor="bondAmount">Bond Amount</Label>
        <Input
          id="bondAmount"
          type="number"
          value={formData.bondAmount || ""}
          onChange={(e) => setFormData({ ...formData, bondAmount: Number.parseInt(e.target.value) || 0 })}
          placeholder="75000"
        />
      </div>

      <div>
        <Label htmlFor="paymentTerms">Payment Terms *</Label>
        <Select
          value={formData.paymentTerms || ""}
          onValueChange={(value) => setFormData({ ...formData, paymentTerms: value })}
        >
          <SelectTrigger className={errors.paymentTerms ? "border-red-300" : ""}>
            <SelectValue placeholder="Select payment terms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Net 15">Net 15</SelectItem>
            <SelectItem value="Net 30">Net 30</SelectItem>
            <SelectItem value="Net 45">Net 45</SelectItem>
            <SelectItem value="COD">COD</SelectItem>
          </SelectContent>
        </Select>
        {errors.paymentTerms && <p className="text-sm text-red-600 mt-1">{errors.paymentTerms}</p>}
      </div>

      <div>
        <Label htmlFor="preferredPayment">Preferred Payment Method</Label>
        <Select
          value={formData.preferredPayment || ""}
          onValueChange={(value) => setFormData({ ...formData, preferredPayment: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select payment method" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ACH">ACH</SelectItem>
            <SelectItem value="Check">Check</SelectItem>
            <SelectItem value="Wire Transfer">Wire Transfer</SelectItem>
            <SelectItem value="Credit Card">Credit Card</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  const renderCoverageForm = () => (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-3">
          <Label>Coverage Areas</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addItem("coverageAreas", "Enter state abbreviation (e.g., TX):")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Area
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {formData.coverageAreas?.map((area: string, index: number) => (
            <Badge key={index} variant="secondary" className="flex items-center gap-2">
              {area}
              <button
                type="button"
                onClick={() => removeItem("coverageAreas", area)}
                className="text-gray-500 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </Badge>
          )) || <p className="text-sm text-gray-500">No coverage areas specified</p>}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <Label>Equipment Types</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addItem("equipmentTypes", "Enter equipment type:")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Equipment
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {formData.equipmentTypes?.map((equipment: string, index: number) => (
            <Badge key={index} variant="outline" className="flex items-center gap-2">
              {equipment}
              <button
                type="button"
                onClick={() => removeItem("equipmentTypes", equipment)}
                className="text-gray-500 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </Badge>
          )) || <p className="text-sm text-gray-500">No equipment types specified</p>}
        </div>
      </div>
    </div>
  )

  const renderPerformanceForm = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="rating">Rating</Label>
        <Select
          value={formData.rating?.toString() || ""}
          onValueChange={(value) => setFormData({ ...formData, rating: Number.parseFloat(value) })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5.0">5.0 - Excellent</SelectItem>
            <SelectItem value="4.9">4.9 - Outstanding</SelectItem>
            <SelectItem value="4.8">4.8 - Very Good</SelectItem>
            <SelectItem value="4.7">4.7 - Very Good</SelectItem>
            <SelectItem value="4.6">4.6 - Good</SelectItem>
            <SelectItem value="4.5">4.5 - Good</SelectItem>
            <SelectItem value="4.0">4.0 - Average</SelectItem>
            <SelectItem value="3.5">3.5 - Below Average</SelectItem>
            <SelectItem value="3.0">3.0 - Poor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="responseTime">Response Time</Label>
        <Input
          id="responseTime"
          value={formData.responseTime || ""}
          onChange={(e) => setFormData({ ...formData, responseTime: e.target.value })}
          placeholder="e.g., 2 hours, 30 minutes"
        />
      </div>

      <div>
        <Label htmlFor="notes">Performance Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Enter performance notes, special instructions, or observations..."
          rows={4}
        />
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">{getModalTitle()}</h2>
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={isLoading}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          {section === "company" && renderCompanyForm()}
          {section === "coverage" && renderCoverageForm()}
          {section === "performance" && renderPerformanceForm()}
        </div>

        <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 text-white">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
