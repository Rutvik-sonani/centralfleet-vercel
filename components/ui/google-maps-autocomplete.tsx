"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loadGoogleMaps } from "@/lib/google-maps-loader"

interface GoogleMapsAutocompleteProps {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string, placeDetails?: google.maps.places.PlaceResult) => void
  error?: string
  disabled?: boolean
  className?: string
  required?: boolean
}

export default function GoogleMapsAutocomplete({
  id,
  label,
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  className = "",
  required = false
}: GoogleMapsAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initializeAutocomplete = async () => {
      try {
        setIsLoading(true)
        await loadGoogleMaps()
        setIsLoaded(true)
        setIsLoading(false)

        if (inputRef.current) {
          // Initialize autocomplete with restrictions for Canada and USA only
          // Note: Using legacy Autocomplete API - will migrate to PlaceAutocompleteElement when stable
          // The deprecation warning is expected and will be addressed in future updates
          autocompleteRef.current = new google.maps.places.Autocomplete(
            inputRef.current,
            {
              componentRestrictions: { country: ["ca", "us"] },
              fields: [
                "address_components",
                "formatted_address",
                "geometry",
                "place_id",
                "name",                    // ✅ business/company name
                "types",
                "business_status",        // ✅ business status
                "rating",                 // ✅ business rating
                "user_ratings_total",     // ✅ number of reviews
                "price_level",            // ✅ price level
                "website",                // ✅ website URL
                "formatted_phone_number", // ✅ phone number
                "vicinity"               // ✅ area/neighborhood
              ],
              types: ["establishment", "geocode"] // Include both businesses and addresses
            }
          )

          // Add place changed listener
          autocompleteRef.current.addListener("place_changed", () => {
            const place = autocompleteRef.current?.getPlace()
            
            if (place && place.formatted_address) {
              // Validate that the place is in Canada or USA
              const isValidCountry = place.address_components?.some(component =>
                component.types.includes("country") &&
                (component.short_name === "CA" || component.short_name === "US")
              )

              if (isValidCountry) {
                // Create a smart display value that avoids duplicate names
                let displayValue = place.formatted_address
                
                // Check if the business name is already included in the formatted address
                if (place.name && place.name !== place.formatted_address) {
                  // Check if the name is already part of the formatted address
                  const nameInAddress = place.formatted_address.includes(place.name)
                  
                  if (!nameInAddress) {
                    // Only add the name if it's not already in the address
                    displayValue = `${place.name}, ${place.formatted_address}`
                  }
                }
                
                // Update the input field
                if (inputRef.current) {
                  inputRef.current.value = displayValue
                }
                onChange(displayValue, place)
              } else {
                // Clear the input if not in Canada
                onChange("", undefined)
                if (inputRef.current) {
                  inputRef.current.value = ""
                }
                alert("Please select an address in Canada or the United States only.")
              }
            }
          })
        }
      } catch (error) {
        console.error("Error loading Google Maps:", error)
        setIsLoading(false)
      }
    }

    initializeAutocomplete()

    // Cleanup function
    return () => {
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current)
      }
    }
  }, []) // Removed onChange dependency to prevent re-initialization

  // Handle manual input changes (for typing)
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
  }

  return (
    <div>
      <Label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label} {required && "*"}
      </Label>
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          placeholder={isLoading ? "Loading Google Maps..." : placeholder}
          value={value}
          onChange={handleInputChange}
          disabled={disabled || isLoading}
          className={`mt-1 ${error ? "border-red-500" : ""} ${className}`}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      {!isLoaded && !isLoading && (
        <p className="text-amber-600 text-xs mt-1">
          Google Maps failed to load. Please check your internet connection.
        </p>
      )}
    </div>
  )
}