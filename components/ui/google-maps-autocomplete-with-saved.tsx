"use client"

import { useState } from "react"
import { BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete"
import SavedAddressesModal from "@/components/ui/saved-addresses-modal"

interface GoogleMapsAutocompleteWithSavedProps {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string, placeDetails?: google.maps.places.PlaceResult) => void
  onContactInfoChange?: (contactInfo: { contactPerson?: string | null, contactPhone?: string | null }) => void
  error?: string
  disabled?: boolean
  className?: string
  required?: boolean
}

export default function GoogleMapsAutocompleteWithSaved({
  id,
  label,
  placeholder,
  value,
  onChange,
  onContactInfoChange,
  error,
  disabled = false,
  className = "",
  required = false
}: GoogleMapsAutocompleteWithSavedProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleAddressSelect = (address: string, placeDetails: google.maps.places.PlaceResult, contactInfo?: { contactPerson?: string | null, contactPhone?: string | null }) => {
    // When a saved address is selected, trigger the same onChange callback
    // as Google Maps autocomplete to maintain data format compatibility
    onChange(address, placeDetails)
    
    // Also trigger the contact info callback if provided
    if (onContactInfoChange && contactInfo) {
      onContactInfoChange(contactInfo)
    }
    
    setIsModalOpen(false)
  }

  const handleNewAddressSaved = (address: string, placeDetails: google.maps.places.PlaceResult) => {
    // When a new address is saved via the modal, also auto-fill the current field
    onChange(address, placeDetails)
    setIsModalOpen(false)
  }

  return (
    <div className={className}>
      <div className="relative">
        <GoogleMapsAutocomplete
          id={id}
          label={label}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          error={error}
          disabled={disabled}
          required={required}
          className="pr-10" // Add right padding to prevent overlap
        />
        
        {/* Address Book Icon Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-1 top-[calc(50%+0.75rem)] transform -translate-y-1/2 h-7 w-7 p-0 hover:bg-gray-100 z-10"
          onClick={() => setIsModalOpen(true)}
          disabled={disabled}
          title="Select from saved addresses"
        >
          <BookOpen className="h-4 w-4 text-gray-500" />
        </Button>
      </div>

      <SavedAddressesModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddressSelect={handleAddressSelect}
        onNewAddressSaved={handleNewAddressSaved}
      />
    </div>
  )
}