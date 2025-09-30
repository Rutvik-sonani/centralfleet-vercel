"use client"

import { useEffect, useRef, useState } from "react"
import { Loader } from "@googlemaps/js-api-loader"
import { Label } from "@/components/ui/label"
import { MapPin } from "lucide-react"

// Popular destinations data - Canada only
const POPULAR_DESTINATIONS = [
  { name: "Toronto", fullAddress: "Toronto, ON, Canada", country: "CA" },
  { name: "Vancouver", fullAddress: "Vancouver, BC, Canada", country: "CA" },
  { name: "Montreal", fullAddress: "Montreal, QC, Canada", country: "CA" },
  { name: "Calgary", fullAddress: "Calgary, AB, Canada", country: "CA" },
  { name: "Ottawa", fullAddress: "Ottawa, ON, Canada", country: "CA" },
  { name: "Edmonton", fullAddress: "Edmonton, AB, Canada", country: "CA" },
  { name: "Winnipeg", fullAddress: "Winnipeg, MB, Canada", country: "CA" },
  { name: "Quebec City", fullAddress: "Quebec City, QC, Canada", country: "CA" },
  { name: "Hamilton", fullAddress: "Hamilton, ON, Canada", country: "CA" },
  { name: "Kitchener", fullAddress: "Kitchener, ON, Canada", country: "CA" },
  { name: "London", fullAddress: "London, ON, Canada", country: "CA" },
  { name: "Victoria", fullAddress: "Victoria, BC, Canada", country: "CA" },
  { name: "Halifax", fullAddress: "Halifax, NS, Canada", country: "CA" },
  { name: "Saskatoon", fullAddress: "Saskatoon, SK, Canada", country: "CA" },
  { name: "Regina", fullAddress: "Regina, SK, Canada", country: "CA" }
]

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
  const observerRef = useRef<MutationObserver | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [showPopularDestinations, setShowPopularDestinations] = useState(false)
  
  
  const isInitializedRef = useRef(false)

  useEffect(() => {
    const initializeAutocomplete = async () => {
      // Prevent re-initialization if already done
      if (isInitializedRef.current || !inputRef.current) return
      
      try {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        
        if (!apiKey) {
          throw new Error("Google Maps API key not configured")
        }

        const loader = new Loader({
          apiKey,
          version: "weekly",
          libraries: ["places"]
        })

        await loader.load()
        
        // Add a small delay to ensure DOM is ready, especially in modals
        await new Promise(resolve => setTimeout(resolve, 200))
        
        setIsLoaded(true)
        setIsLoading(false)

        // Wait for input to be available and ensure it's visible
        let retries = 0
        const maxRetries = 10
        
        const tryCreateAutocomplete = () => {
          if (!inputRef.current || autocompleteRef.current) return
          
          // Check if input is visible (important for modal contexts)
          const input = inputRef.current
          const rect = input.getBoundingClientRect()
          
          if (rect.width === 0 || rect.height === 0) {
            if (retries < maxRetries) {
              retries++
              setTimeout(tryCreateAutocomplete, 200)
              return
            }
          }

          // Create the traditional Google Places Autocomplete
          const autocomplete = new google.maps.places.Autocomplete(input, {
            types: ['establishment', 'geocode'], // Include both businesses and addresses
            componentRestrictions: { country: ['ca','us'] }, // Canada only
            fields: [
              'place_id',
              'name',                    // ✅ business/company name
              'types',
              'formatted_address',       // ✅ full address
              'address_components',      // ✅ structured address
              'geometry',
              'rating',
              'opening_hours',
              'website',
              'formatted_phone_number',
              'business_status',        // ✅ business status
              'user_ratings_total',      // ✅ number of reviews
              'price_level',             // ✅ price level
              'vicinity'                // ✅ area/neighborhood
            ]
          })

          // Ensure the dropdown container is properly configured for modal usage
          setTimeout(() => {
            const containers = document.querySelectorAll('.pac-container')
            containers.forEach(container => {
              const htmlContainer = container as HTMLElement
              htmlContainer.style.zIndex = '9999'
              htmlContainer.style.pointerEvents = 'auto'
              htmlContainer.style.position = 'absolute'
              
              // Make all child elements clickable
              const items = htmlContainer.querySelectorAll('.pac-item')
              items.forEach(item => {
                const htmlItem = item as HTMLElement
                htmlItem.style.pointerEvents = 'auto'
                htmlItem.style.cursor = 'pointer'
              })
            })
          }, 100)

          // Add a mutation observer to handle dynamically added suggestions
          const observer = new MutationObserver(() => {
            const containers = document.querySelectorAll('.pac-container')
            containers.forEach(container => {
              const htmlContainer = container as HTMLElement
              htmlContainer.style.zIndex = '9999'
              htmlContainer.style.pointerEvents = 'auto'
              
              const items = htmlContainer.querySelectorAll('.pac-item')
              items.forEach(item => {
                const htmlItem = item as HTMLElement
                htmlItem.style.pointerEvents = 'auto'
                htmlItem.style.cursor = 'pointer'
              })
            })
          })

          observer.observe(document.body, { childList: true, subtree: true })
          observerRef.current = observer

          // Handle place selection
          autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace()
            
            if (place && place.formatted_address) {
              // Validate that the place is in Canada or USA
              const isValidCountry = place.address_components?.some((component: google.maps.GeocoderAddressComponent) =>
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
                input.value = displayValue
                onChange(displayValue, place)
              } else {
                // Clear the input if not in allowed countries
                onChange("", undefined)
                input.value = ''
                alert("Please select an address in Canada or the United States only.")
              }
            }
          })

          autocompleteRef.current = autocomplete
          isInitializedRef.current = true
          
          console.log('Google Places Autocomplete initialized successfully')
        }
        
        tryCreateAutocomplete()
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
        autocompleteRef.current = null
      }
      if (observerRef.current) {
        observerRef.current.disconnect()
        observerRef.current = null
      }
      isInitializedRef.current = false
    }
  }, []) // Empty dependency array to prevent recreation

  // Handle manual input changes (typing)
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    onChange(newValue)
    // Show popular destinations when input is cleared, hide when typing
    if (newValue.length === 0) {
      // Small delay to ensure smooth transition
      setTimeout(() => {
        setShowPopularDestinations(true)
      }, 50)
    } else {
      setShowPopularDestinations(false)
    }
  }

  // Handle input focus
  const handleInputFocus = () => {
    if (inputRef.current && inputRef.current.value.length === 0) {
      setShowPopularDestinations(true)
    }
  }

  // Handle input blur
  const handleInputBlur = () => {
    // Delay hiding to allow clicks on popular destinations
    setTimeout(() => {
      setShowPopularDestinations(false)
    }, 300)
  }

  // Hide popular destinations when Google autocomplete is active
  // Temporarily disabled to test popular destinations
  // useEffect(() => {
  //   const checkForGoogleSuggestions = () => {
  //     const pacContainers = document.querySelectorAll('.pac-container')
  //     if (pacContainers.length > 0) {
  //       setShowPopularDestinations(false)
  //     }
  //   }

  //   // Only start checking after Google Maps is loaded
  //   if (isLoaded) {
  //     const interval = setInterval(checkForGoogleSuggestions, 100)
  //     return () => clearInterval(interval)
  //   }
  // }, [isLoaded])

  // Handle popular destination selection
  const handlePopularDestinationClick = (destination: typeof POPULAR_DESTINATIONS[0]) => {
    // Prevent the blur event from interfering
    setShowPopularDestinations(false)
    
    // Update the input field first
    if (inputRef.current) {
      inputRef.current.value = destination.fullAddress
      // Trigger input event to ensure the field is properly updated
      // inputRef.current.dispatchEvent(new Event('input', { bubbles: true }))
      // Also trigger change event
      // inputRef.current.dispatchEvent(new Event('change', { bubbles: true }))
    }
    // Then call onChange to update the parent component
    onChange(destination.fullAddress)
  }

  // Update input value when prop changes
  useEffect(() => {
    if (inputRef.current && value !== undefined) {
      const currentValue = inputRef.current.value
      if (currentValue !== value) {
        inputRef.current.value = value
      }
    }
  }, [value])

  return (
    <div className={className}>
      <Label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      <div className="relative">
        {isLoading && (
          <div className="flex items-center mt-1 p-3 border border-gray-300 rounded-md bg-gray-50">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            <span className="text-sm text-gray-500">Loading autocomplete...</span>
          </div>
        )}
        <input
          ref={inputRef}
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled || isLoading}
          className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm ${
            error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''
          } ${isLoading ? 'hidden' : ''}`}
        />
        
        {/* Popular Destinations Dropdown */}
        {showPopularDestinations && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg" style={{zIndex: 9999}}>
            <div className="max-h-60 overflow-y-auto">
              {POPULAR_DESTINATIONS.map((destination, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handlePopularDestinationClick(destination)}
                  className="w-full px-3 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none border-b border-gray-200 last:border-b-0"
                  style={{
                    fontSize: '14px',
                    lineHeight: '1.4',
                    padding: '8px 12px',
                    borderBottom: index < POPULAR_DESTINATIONS.length - 1 ? '1px solid #e5e7eb' : 'none'
                  }}
                >
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-gray-500 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-gray-900" style={{fontWeight: '500'}}>
                        {destination.name}
                      </div>
                      <div className="text-xs text-gray-600" style={{fontSize: '12px', color: '#6b7280'}}>
                        {destination.fullAddress}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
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