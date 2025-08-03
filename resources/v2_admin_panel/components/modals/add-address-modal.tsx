"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { X, MapPin, Loader2 } from "lucide-react"

// Declare global types for Google Maps
declare global {
  interface Window {
    google: any
    initGoogleMaps: () => void
  }
}

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
}

interface AddAddressModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (address: SavedAddress) => void
  existingAddresses: SavedAddress[]
  editingAddress?: SavedAddress | null
}

export default function AddAddressModal({
  isOpen,
  onClose,
  onSave,
  existingAddresses,
  editingAddress,
}: AddAddressModalProps) {
  const [addressName, setAddressName] = useState("")
  const [addressValue, setAddressValue] = useState("")
  const [isMainLocation, setIsMainLocation] = useState(false)
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  const addressInputRef = useRef<HTMLInputElement>(null)
  const autocompleteRef = useRef<any>(null)

  // Load Google Maps API
  useEffect(() => {
    if (isOpen && !window.google) {
      const script = document.createElement("script")
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places&callback=initGoogleMaps`
      script.async = true
      script.defer = true

      window.initGoogleMaps = () => {
        setGoogleMapsLoaded(true)
      }

      document.head.appendChild(script)
    } else if (window.google) {
      setGoogleMapsLoaded(true)
    }
  }, [isOpen])

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (googleMapsLoaded && addressInputRef.current && isOpen && window.google) {
      try {
        autocompleteRef.current = new window.google.maps.places.Autocomplete(addressInputRef.current, {
          types: ["address"],
          componentRestrictions: { country: "us" },
          fields: ["formatted_address", "address_components", "geometry"],
        })

        autocompleteRef.current.addListener("place_changed", () => {
          const place = autocompleteRef.current.getPlace()
          if (place.formatted_address) {
            setAddressValue(place.formatted_address)
            setErrors((prev) => ({ ...prev, address: "" }))
          }
        })
      } catch (error) {
        console.warn("Google Maps Autocomplete failed to initialize:", error)
      }
    }

    return () => {
      if (autocompleteRef.current && window.google) {
        try {
          window.google.maps.event.clearInstanceListeners(autocompleteRef.current)
        } catch (error) {
          console.warn("Failed to clear Google Maps listeners:", error)
        }
      }
    }
  }, [googleMapsLoaded, isOpen, addressName])

  // Populate form when editing
  useEffect(() => {
    if (editingAddress) {
      setAddressName(editingAddress.label)
      setAddressValue(editingAddress.address)
      setIsMainLocation(editingAddress.isMain || false)
    } else {
      setAddressName("")
      setAddressValue("")
      setIsMainLocation(false)
    }
    setErrors({})
  }, [editingAddress, isOpen])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}

    if (!addressName.trim()) {
      newErrors.name = "Address name is required"
    } else if (addressName.length < 2) {
      newErrors.name = "Address name must be at least 2 characters"
    } else if (addressName.length > 50) {
      newErrors.name = "Address name must be less than 50 characters"
    }

    // Check for duplicate names (excluding current address when editing)
    const duplicateName = existingAddresses.find(
      (addr) => addr.label.toLowerCase() === addressName.toLowerCase() && addr.id !== editingAddress?.id,
    )
    if (duplicateName) {
      newErrors.name = "An address with this name already exists"
    }

    if (!addressValue.trim()) {
      newErrors.address = "Address is required"
    } else if (addressValue.length < 10) {
      newErrors.address = "Please enter a complete address"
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

      const newAddress: SavedAddress = {
        id: editingAddress?.id || `addr_${Date.now()}`,
        label: addressName.trim(),
        address: addressValue.trim(),
        isMain: isMainLocation,
      }

      onSave(newAddress)
      handleClose()
    } catch (error) {
      console.error("Failed to save address:", error)
      setErrors({ general: "Failed to save address. Please try again." })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setAddressName("")
    setAddressValue("")
    setIsMainLocation(false)
    setErrors({})
    onClose()
  }

  const handleAddressInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddressValue(e.target.value)
    if (errors.address) {
      setErrors((prev) => ({ ...prev, address: "" }))
    }
  }

  const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddressName(e.target.value)
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: "" }))
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">{editingAddress ? "Edit Address" : "Add New Address"}</h2>
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={isLoading}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-4">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          <div>
            <Label htmlFor="addressName" className="text-sm font-medium text-gray-700">
              Address Name *
            </Label>
            <Input
              id="addressName"
              type="text"
              value={addressName}
              onChange={handleNameInputChange}
              placeholder="e.g., Main Location, North Branch, Service Center"
              className={`mt-1 ${errors.name ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""}`}
              disabled={isLoading}
            />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
          </div>

          <div>
            <Label htmlFor="addressValue" className="text-sm font-medium text-gray-700">
              Address *
            </Label>
            <div className="relative mt-1">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                ref={addressInputRef}
                id="addressValue"
                type="text"
                value={addressValue}
                onChange={handleAddressInputChange}
                placeholder="Start typing an address..."
                className={`pl-10 ${errors.address ? "border-red-300 focus:border-red-500 focus:ring-red-500" : ""}`}
                disabled={isLoading}
              />
            </div>
            {!googleMapsLoaded && <p className="mt-1 text-xs text-gray-500">Loading address suggestions...</p>}
            {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address}</p>}
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isMainLocation"
              checked={isMainLocation}
              onCheckedChange={(checked) => setIsMainLocation(checked as boolean)}
              disabled={isLoading}
            />
            <Label htmlFor="isMainLocation" className="text-sm text-gray-700">
              Set as main location
            </Label>
          </div>

          {isMainLocation && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <p className="text-sm text-blue-700">
                This will become your primary address and will be used as the default for new orders.
              </p>
            </div>
          )}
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
              <>{editingAddress ? "Update Address" : "Add Address"}</>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
