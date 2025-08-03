"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { X, Save, Plus, Trash2, Loader2 } from "lucide-react"

interface CustomerEditSectionModalProps {
  isOpen: boolean
  onClose: () => void
  section: string
  data: any
  onSave: (updatedData: any) => void
}

export default function CustomerEditSectionModal({
  isOpen,
  onClose,
  section,
  data,
  onSave,
}: CustomerEditSectionModalProps) {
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
      if (!formData.name?.trim()) {
        newErrors.name = "Company name is required"
      }
      if (!formData.email?.trim()) {
        newErrors.email = "Email is required"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm()) return

    setIsLoading(true)
    try {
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
        return "Edit Company Information"
      case "billing":
        return "Edit Billing Information"
      case "contacts":
        return "Edit Contact Information"
      case "preferences":
        return "Edit Preferences"
      default:
        return "Edit Section"
    }
  }

  const renderCompanyForm = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Company Name *</Label>
        <Input
          id="name"
          value={formData.name || ""}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Enter company name"
          className={errors.name ? "border-red-300" : ""}
        />
        {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
      </div>

      <div>
        <Label htmlFor="email">Email *</Label>
        <Input
          id="email"
          type="email"
          value={formData.email || ""}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="Enter email address"
          className={errors.email ? "border-red-300" : ""}
        />
        {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email}</p>}
      </div>

      <div>
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          value={formData.phone || ""}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          placeholder="Enter phone number"
        />
      </div>

      <div>
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={formData.website || ""}
          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
          placeholder="Enter website URL"
        />
      </div>
    </div>
  )

  const renderBillingForm = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="billingAddress">Billing Address</Label>
        <Textarea
          id="billingAddress"
          value={formData.billingAddress || ""}
          onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
          placeholder="Enter billing address"
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="paymentTerms">Payment Terms</Label>
        <Select
          value={formData.paymentTerms || ""}
          onValueChange={(value) => setFormData({ ...formData, paymentTerms: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select payment terms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Net 15">Net 15</SelectItem>
            <SelectItem value="Net 30">Net 30</SelectItem>
            <SelectItem value="Net 45">Net 45</SelectItem>
            <SelectItem value="COD">COD</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="creditLimit">Credit Limit</Label>
        <Input
          id="creditLimit"
          type="number"
          value={formData.creditLimit || ""}
          onChange={(e) => setFormData({ ...formData, creditLimit: Number.parseInt(e.target.value) || 0 })}
          placeholder="Enter credit limit"
        />
      </div>
    </div>
  )

  const renderContactsForm = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="primaryContact">Primary Contact</Label>
        <Input
          id="primaryContact"
          value={formData.primaryContact || ""}
          onChange={(e) => setFormData({ ...formData, primaryContact: e.target.value })}
          placeholder="Enter primary contact name"
        />
      </div>

      <div>
        <Label htmlFor="primaryEmail">Primary Email</Label>
        <Input
          id="primaryEmail"
          type="email"
          value={formData.primaryEmail || ""}
          onChange={(e) => setFormData({ ...formData, primaryEmail: e.target.value })}
          placeholder="Enter primary email"
        />
      </div>

      <div>
        <Label htmlFor="primaryPhone">Primary Phone</Label>
        <Input
          id="primaryPhone"
          value={formData.primaryPhone || ""}
          onChange={(e) => setFormData({ ...formData, primaryPhone: e.target.value })}
          placeholder="Enter primary phone"
        />
      </div>
    </div>
  )

  const renderPreferencesForm = () => (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-3">
          <Label>Preferred Carriers</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addItem("preferredCarriers", "Enter carrier name:")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Carrier
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {formData.preferredCarriers?.map((carrier: string, index: number) => (
            <Badge key={index} variant="secondary" className="flex items-center gap-2">
              {carrier}
              <button
                type="button"
                onClick={() => removeItem("preferredCarriers", carrier)}
                className="text-gray-500 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </Badge>
          )) || <p className="text-sm text-gray-500">No preferred carriers specified</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes || ""}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Enter customer notes..."
          rows={4}
        />
      </div>
    </div>
  )

  return (
    <div className="bg-blue-50 border-t border-blue-200 mt-4">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">{getModalTitle()}</h3>
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={isLoading}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
            <p className="text-sm text-red-600">{errors.general}</p>
          </div>
        )}

        <div className="bg-white rounded-lg p-4 mb-4">
          {section === "company" && renderCompanyForm()}
          {section === "billing" && renderBillingForm()}
          {section === "contacts" && renderContactsForm()}
          {section === "preferences" && renderPreferencesForm()}
        </div>

        <div className="flex justify-end space-x-3">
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
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
