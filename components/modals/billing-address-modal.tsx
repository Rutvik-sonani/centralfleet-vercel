"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, MapPin, AlertCircle } from "lucide-react"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"

interface BillingAddress {
  fullName: string
  address: string
  city: string
  province: string
  postalCode: string
  country: string
  placeDetails?: any
}

interface BillingAddressModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (address: BillingAddress) => Promise<void>
  onSuccess?: () => void
  initialAddress?: Partial<BillingAddress>
}

// No arrays needed - we'll use the same approach as the profile page

export default function BillingAddressModal({ 
  isOpen, 
  onClose, 
  onSave, 
  onSuccess,
  initialAddress = {} 
}: BillingAddressModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<BillingAddress>({
    fullName: initialAddress.fullName || "",
    address: initialAddress.address || "",
    city: initialAddress.city || "",
    province: initialAddress.province || "",
    postalCode: initialAddress.postalCode || "",
    country: initialAddress.country || "Canada",
    placeDetails: initialAddress.placeDetails || null
  })
  const [errors, setErrors] = useState<Partial<BillingAddress>>({})
  const [addressValue, setAddressValue] = useState(initialAddress.address || "")
  const [saveError, setSaveError] = useState("")

  // Fix Google Places dropdown z-index issue in modal
  useEffect(() => {
    if (isOpen) {
      // Set z-index for Google Places dropdown when modal is open
      const style = document.createElement('style')
      style.textContent = `
        .pac-container {
          z-index: 9999 !important;
          pointer-events: auto !important;
          position: absolute !important;
        }
        .pac-item {
          cursor: pointer !important;
          pointer-events: auto !important;
        }
        .pac-item:hover {
          background-color: #e5e7eb !important;
        }
        /* Ensure modal doesn't block clicks on Google Places dropdown */
        .pac-container * {
          pointer-events: auto !important;
        }
        /* Ensure clicks work on all Google Places elements */
        .pac-item-query {
          pointer-events: auto !important;
        }
        .pac-matched {
          pointer-events: auto !important;
        }
      `
      document.head.appendChild(style)
      
      return () => {
        // Clean up the style when modal closes
        document.head.removeChild(style)
      }
    }
  }, [isOpen])

  // Extract address components from Google Places data
  const extractAddressComponents = (placeDetails: any) => {
    if (!placeDetails || !placeDetails.address_components) {
      return {}
    }

    let city = ""
    let province = ""
    let postalCode = ""
    let country = ""

    placeDetails.address_components.forEach((component: any) => {
      const types = component.types

      // City extraction - try multiple types
      if (types.includes("locality")) {
        city = component.long_name
      } else if (types.includes("sublocality") && !city) {
        city = component.long_name
      } else if (types.includes("sublocality_level_1") && !city) {
        city = component.long_name
      } else if (types.includes("administrative_area_level_2") && !city) {
        city = component.long_name
      }

      // Province/State extraction
      if (types.includes("administrative_area_level_1")) {
        province = component.short_name
      }

      // Postal code extraction
      if (types.includes("postal_code")) {
        postalCode = component.long_name
      }

      // Country extraction
      if (types.includes("country")) {
        country = component.long_name
      }
    })

    console.log("Extracted address components:", { city, province, postalCode, country })
    return { city, province, postalCode, country }
  }

  // Handle Google Places address selection
  const handleAddressChange = (address: string, placeDetails?: any) => {
    setAddressValue(address)
    
    if (placeDetails) {
      const addressComponents = extractAddressComponents(placeDetails)
      
      setFormData(prev => ({
        ...prev,
        address,
        city: addressComponents.city || prev.city,
        province: addressComponents.province || prev.province,
        postalCode: addressComponents.postalCode || prev.postalCode,
        country: addressComponents.country || prev.country,
        placeDetails
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        address
      }))
    }
    
    // Clear address error when user selects/types
    if (errors.address) {
      setErrors(prev => ({ ...prev, address: undefined }))
    }
    // Clear save error when user makes changes
    if (saveError) {
      setSaveError("")
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<BillingAddress> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required"
    }
    if (!formData.address.trim()) {
      newErrors.address = "Address is required"
    }

    // Only validate city and postal code if they're not populated by Google Places
    // This allows for manual entry if Google Places doesn't provide these components
    if (!formData.city.trim() && !formData.placeDetails) {
      newErrors.city = "City is required"
    }
    if (!formData.postalCode.trim() && !formData.placeDetails) {
      newErrors.postalCode = "Postal code is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setSaveError("") // Clear any previous errors
    
    try {
      await onSave(formData)
      // If we reach here, save was successful
      onClose()
      // Call success callback after closing modal
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      console.error('Failed to save billing address:', error)
      setSaveError("Failed to save billing address. Please check your connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: keyof BillingAddress, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
    // Clear save error when user makes changes
    if (saveError) {
      setSaveError("")
    }
  }

  // Keep it simple like the profile page - just show Province and Postal Code
  // The profile page only shows Canadian provinces, so we'll match that

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" style={{ zIndex: 50 }}>
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Add Billing Address
          </DialogTitle>
        </DialogHeader>

        <div className="text-sm text-gray-600 mb-4">
          Please add your billing address to continue with quote acceptance.
        </div>

        {/* Save Error Display */}
        {saveError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-center">
              <AlertCircle className="h-4 w-4 text-red-600 mr-2 flex-shrink-0" />
              <div className="text-red-600 text-sm">
                {saveError}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="fullName">Full Name *</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => handleInputChange('fullName', e.target.value)}
              className={errors.fullName ? "border-red-500" : ""}
              placeholder="Enter your full name"
            />
            {errors.fullName && (
              <p className="text-sm text-red-600 mt-1">{errors.fullName}</p>
            )}
          </div>

          <div>
            <GoogleMapsAutocomplete
              id="billingAddress"
              label="Address *"
              placeholder="Start typing your address..."
              value={addressValue}
              onChange={handleAddressChange}
              error={errors.address}
              className={errors.address ? "border-red-500" : ""}
            />
            {errors.address && (
              <p className="text-sm text-red-600 mt-1">{errors.address}</p>
            )}
          </div>

          {/* Manual input fields for city and postal code */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                className={errors.city ? "border-red-500" : ""}
                placeholder="Enter city"
              />
              {errors.city && (
                <p className="text-sm text-red-600 mt-1">{errors.city}</p>
              )}
            </div>
            <div>
              <Label htmlFor="postalCode">Postal/ZIP Code *</Label>
              <Input
                id="postalCode"
                value={formData.postalCode}
                onChange={(e) => handleInputChange('postalCode', e.target.value)}
                className={errors.postalCode ? "border-red-500" : ""}
                placeholder="Enter postal code"
              />
              {errors.postalCode && (
                <p className="text-sm text-red-600 mt-1">{errors.postalCode}</p>
              )}
            </div>
          </div>

          {/* Display extracted address components (read-only) */}
          {(formData.province || formData.country) && (
            <div className="bg-gray-50 rounded-lg p-4 border">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Address Details</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {formData.province && (
                  <div>
                    <span className="text-gray-500">Province/State:</span>
                    <span className="ml-2 text-gray-900">{formData.province}</span>
                  </div>
                )}
                {formData.country && (
                  <div>
                    <span className="text-gray-500">Country:</span>
                    <span className="ml-2 text-gray-900">{formData.country}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save & Continue"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}