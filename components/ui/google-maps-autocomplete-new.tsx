"use client"

import { useEffect, useRef, useState } from "react"
import { Loader } from "@googlemaps/js-api-loader"
import { Label } from "@/components/ui/label"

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
  const containerRef = useRef<HTMLDivElement>(null)
  const autocompleteElementRef = useRef<HTMLElement | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initializeAutocomplete = async () => {
      try {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        
        if (!apiKey) {
          throw new Error("Google Maps API key not configured")
        }

        const loader = new Loader({
          apiKey,
          version: "weekly",
          libraries: ["places", "marker"]
        })

        await loader.load()
        setIsLoaded(true)
        setIsLoading(false)

        if (containerRef.current && !autocompleteElementRef.current) {
          // Create the new PlaceAutocompleteElement
          const autocompleteElement = document.createElement('gmp-place-autocomplete')
          
          // Set attributes for country restriction and field types
          autocompleteElement.setAttribute('countries', 'ca,us')
          autocompleteElement.setAttribute('fields', 'address_components,formatted_address,geometry,place_id')
          autocompleteElement.setAttribute('type', 'address')
          
          // Style the autocomplete element
          autocompleteElement.style.width = '100%'
          autocompleteElement.style.marginTop = '4px'
          
          // Set placeholder if provided
          if (placeholder) {
            autocompleteElement.setAttribute('placeholder', placeholder)
          }

          // Set initial value if provided
          if (value) {
            autocompleteElement.setAttribute('value', value)
          }

          // Add event listener for place selection
          autocompleteElement.addEventListener('gmp-placeselect', (event: any) => {
            const place = event.detail.place
            
            if (place && place.formattedAddress) {
              // Validate that the place is in Canada or USA
              const isValidCountry = place.addressComponents?.some((component: any) =>
                component.types.includes("country") &&
                (component.shortText === "CA" || component.shortText === "US")
              )

              if (isValidCountry) {
                onChange(place.formattedAddress, place)
              } else {
                // Clear the input if not in allowed countries
                onChange("", undefined)
                autocompleteElement.setAttribute('value', '')
                alert("Please select an address in Canada or the United States only.")
              }
            }
          })

          // Add input event listener for manual typing
          autocompleteElement.addEventListener('input', (event: any) => {
            onChange(event.target.value)
          })

          // Disable if needed
          if (disabled) {
            autocompleteElement.setAttribute('disabled', 'true')
          }

          containerRef.current.appendChild(autocompleteElement)
          autocompleteElementRef.current = autocompleteElement
        }
      } catch (error) {
        console.error("Error loading Google Maps:", error)
        setIsLoading(false)
      }
    }

    initializeAutocomplete()

    // Cleanup function
    return () => {
      if (autocompleteElementRef.current && containerRef.current) {
        containerRef.current.removeChild(autocompleteElementRef.current)
        autocompleteElementRef.current = null
      }
    }
  }, [onChange, placeholder, disabled])

  // Update value when prop changes
  useEffect(() => {
    if (autocompleteElementRef.current && value !== undefined) {
      autocompleteElementRef.current.setAttribute('value', value)
    }
  }, [value])

  // Update disabled state when prop changes
  useEffect(() => {
    if (autocompleteElementRef.current) {
      if (disabled) {
        autocompleteElementRef.current.setAttribute('disabled', 'true')
      } else {
        autocompleteElementRef.current.removeAttribute('disabled')
      }
    }
  }, [disabled])

  return (
    <div className={className}>
      <Label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label} {required && "*"}
      </Label>
      <div className="relative">
        {isLoading && (
          <div className="flex items-center mt-1 p-3 border border-gray-300 rounded-md bg-gray-50">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            <span className="text-sm text-gray-500">Loading autocomplete...</span>
          </div>
        )}
        <div 
          ref={containerRef}
          className={`${isLoading ? 'hidden' : ''}`}
          style={{ minHeight: isLoading ? '0' : '40px' }}
        />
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