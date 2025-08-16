"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./dialog"
import { Button } from "./button"
import { Input } from "./input"
import { Label } from "./label"
import { Switch } from "./switch"
import GoogleMapsAutocomplete from "./google-maps-autocomplete-new"
import { MapPin, Save, X } from "lucide-react"

export interface Address {
  id: string
  name: string
  address: string
  isMain: boolean
  contactPerson?: string
  contactPhone?: string
  placeDetails?: google.maps.places.PlaceResult
}

interface AddressModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (address: Omit<Address, 'id'>) => void
  editingAddress?: Address | null
  title: string
}

export default function AddressModal({ 
  isOpen, 
  onClose, 
  onSave, 
  editingAddress,
  title 
}: AddressModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    isMain: false,
    contactPerson: "",
    contactPhone: ""
  })
  const [placeDetails, setPlaceDetails] = useState<google.maps.places.PlaceResult | undefined>()
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  const [isSaving, setIsSaving] = useState(false)

  // Reset form when modal opens/closes or editing address changes
  useEffect(() => {
    if (isOpen) {
      if (editingAddress) {
        setFormData({
          name: editingAddress.name,
          address: editingAddress.address,
          isMain: editingAddress.isMain,
          contactPerson: editingAddress.contactPerson || "",
          contactPhone: editingAddress.contactPhone || ""
        })
        setPlaceDetails(editingAddress.placeDetails)
      } else {
        setFormData({
          name: "",
          address: "",
          isMain: false,
          contactPerson: "",
          contactPhone: ""
        })
        setPlaceDetails(undefined)
      }
      setErrors({})
    }
  }, [isOpen, editingAddress])

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const handleAddressChange = (value: string, details?: google.maps.places.PlaceResult) => {
    setFormData(prev => ({ ...prev, address: value }))
    setPlaceDetails(details)
    // Clear address error when user selects an address
    if (errors.address) {
      setErrors(prev => ({ ...prev, address: '' }))
    }
  }

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {}

    if (!formData.name.trim()) {
      newErrors.name = "Address name is required"
    }

    if (!formData.address || !formData.address.trim()) {
      newErrors.address = "Address is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    // Try to get address from the HTML input element if React state is empty
    let addressValue = formData.address
    if (!addressValue || !addressValue.trim()) {
      const inputElement = document.querySelector('input[id="address"]') as HTMLInputElement
      if (inputElement && inputElement.value) {
        addressValue = inputElement.value.trim()
        // Update the React state
        setFormData(prev => ({ ...prev, address: addressValue }))
      }
    }

    // Update form data with the address value for validation
    const updatedFormData = { ...formData, address: addressValue || '' }
    
    // Validate with updated data
    const newErrors: {[key: string]: string} = {}
    if (!updatedFormData.name.trim()) {
      newErrors.name = "Address name is required"
    }
    if (!updatedFormData.address.trim()) {
      newErrors.address = "Address is required"
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsSaving(true)
    try {
      const addressData = {
        name: updatedFormData.name.trim(),
        address: updatedFormData.address.trim(),
        isMain: updatedFormData.isMain,
        contactPerson: updatedFormData.contactPerson?.trim() || undefined,
        contactPhone: updatedFormData.contactPhone?.trim() || undefined,
        placeDetails
      }
      
      await onSave(addressData)
      onClose()
    } catch (error) {
      console.error('Error saving address:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    if (!isSaving) {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Address Name */}
          <div className="space-y-2">
            <Label htmlFor="addressName">
              Address Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="addressName"
              placeholder="e.g., Home, Office, Warehouse"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              className={errors.name ? "border-red-300" : ""}
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Address Field with Google Maps */}
          <div className="space-y-2">
            <GoogleMapsAutocomplete
              id="address"
              label="Address"
              placeholder="Start typing an address..."
              value={formData.address}
              onChange={handleAddressChange}
              error={errors.address}
              required
            />
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                placeholder="Contact name"
                value={formData.contactPerson}
                onChange={(e) => handleInputChange("contactPerson", e.target.value)}
                className={errors.contactPerson ? "border-red-300" : ""}
              />
              {errors.contactPerson && (
                <p className="text-sm text-red-600">{errors.contactPerson}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPhone">Contact Phone</Label>
              <Input
                id="contactPhone"
                placeholder="(xxx) xxx-xxxx"
                value={formData.contactPhone}
                onChange={(e) => handleInputChange("contactPhone", e.target.value)}
                className={errors.contactPhone ? "border-red-300" : ""}
              />
              {errors.contactPhone && (
                <p className="text-sm text-red-600">{errors.contactPhone}</p>
              )}
            </div>
          </div>

          {/* Main Address Toggle */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <Label htmlFor="isMain" className="text-sm font-medium">
                Set as Main Address
              </Label>
              <p className="text-xs text-gray-500 mt-1">
                This address will be used as your primary business address
              </p>
            </div>
            <Switch
              id="isMain"
              checked={formData.isMain}
              onCheckedChange={(checked) => handleInputChange("isMain", checked)}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={isSaving}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isSaving ? (
              <>
                <div className="h-4 w-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Address
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}