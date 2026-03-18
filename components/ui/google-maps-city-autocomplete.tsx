"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MapPin } from "lucide-react"
import { loadGoogleMaps } from "@/lib/google-maps-loader"

const POPULAR_CITIES: string[] = [
  "Toronto, ON",
  "Montreal, QC",
  "Vancouver, BC",
  "Calgary, AB",
  "Ottawa, ON",
  "Halifax, NS",
]

/** Format place as "City, State" (e.g. Toronto, ON) from address_components */
function formatCityState(place: google.maps.places.PlaceResult): string {
  const components = place.address_components
  if (!components || components.length === 0) return place.formatted_address || ""

  let city = ""
  let state = ""

  for (const c of components) {
    if (c.types.includes("locality")) city = c.long_name
    if (c.types.includes("administrative_area_level_1")) state = c.short_name
  }

  if (city && state) return `${city}, ${state}`
  return place.formatted_address || ""
}

interface GoogleMapsCityAutocompleteProps {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
  required?: boolean
}

export default function GoogleMapsCityAutocomplete({
  id,
  label,
  placeholder,
  value,
  onChange,
  disabled = false,
  className = "",
  required = false,
}: GoogleMapsCityAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
  const pacObserverRef = useRef<MutationObserver | null>(null)
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showPopularDropdown, setShowPopularDropdown] = useState(false)

  const setPacContainersActive = useCallback((active: boolean) => {
    if (typeof document === "undefined") return
    document.querySelectorAll(".pac-container").forEach((container) => {
      const el = container as HTMLElement
      // Keep zIndex high so it shows over dialogs when active, but disable it when not focused
      el.style.zIndex = "9999"
      el.style.visibility = active ? "" : "hidden"
      el.style.pointerEvents = active ? "auto" : "none"
    })
  }, [])

  useEffect(() => {
    const initializeAutocomplete = async () => {
      try {
        setIsLoading(true)
        await loadGoogleMaps()
        if (!inputRef.current) {
          setIsLoading(false)
          return
        }
        autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: ["ca", "us"] },
          fields: ["address_components", "formatted_address"],
          types: ["(cities)"],
        })

        autocompleteRef.current.addListener("place_changed", () => {
          const place = autocompleteRef.current?.getPlace()
          if (place?.address_components) {
            const isValidCountry = place.address_components.some(
              (c: google.maps.GeocoderAddressComponent) =>
                c.types.includes("country") &&
                (c.short_name === "CA" || c.short_name === "US")
            )
            if (isValidCountry) {
              const cityState = formatCityState(place)
              if (inputRef.current) inputRef.current.value = cityState
              onChange(cityState)
            } else {
              if (inputRef.current) inputRef.current.value = ""
              onChange("")
            }
          }
        })

        // Ensure Google's .pac-container has correct z-index when it appears. Do NOT set
        // visibility/pointerEvents here — those are controlled by focus/blur so the dropdown
        // shows when the city input is focused and hides when another field is focused.
        const stylePacContainer = () => {
          document.querySelectorAll(".pac-container").forEach((container) => {
            (container as HTMLElement).style.zIndex = "9999"
          })
        }
        setTimeout(() => {
          stylePacContainer()
          setPacContainersActive(false)
        }, 100)
        const observer = new MutationObserver(stylePacContainer)
        observer.observe(document.body, { childList: true, subtree: true })
        pacObserverRef.current = observer
      } catch (err) {
        console.error("Google Maps city autocomplete:", err)
      } finally {
        setIsLoading(false)
      }
    }

    initializeAutocomplete()
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current)
        blurTimeoutRef.current = null
      }
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current)
      }
      pacObserverRef.current?.disconnect()
      pacObserverRef.current = null
    }
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    onChange(newValue)
    if (newValue.length > 0) setShowPopularDropdown(false)
    // Keep Google's dropdown visible while typing (in case it was hidden by another control)
    if (inputRef.current && document.activeElement === inputRef.current) {
      setPacContainersActive(true)
    }
  }

  const handleInputFocus = () => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current)
      blurTimeoutRef.current = null
    }
    setPacContainersActive(true)
    // Google creates .pac-container asynchronously; show it again after a short delay so suggestions appear
    setTimeout(() => setPacContainersActive(true), 150)
    if (!value || value.length === 0) setShowPopularDropdown(true)
  }

  const handleInputBlur = () => {
    setTimeout(() => setShowPopularDropdown(false), 200)
    // Short delay so clicking a suggestion still works; then hide Google panel so it doesn't block Vehicle Type etc.
    blurTimeoutRef.current = setTimeout(() => {
      setPacContainersActive(false)
    }, 120)
  }

  const handlePopularClick = (cityState: string) => {
    setShowPopularDropdown(false)
    onChange(cityState)
    if (inputRef.current) inputRef.current.value = cityState
  }

  return (
    <div className={className} data-city-autocomplete>
      <Label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label} {required && "*"}
      </Label>
      <div className="relative mt-1">
        <Input
          ref={inputRef}
          id={id}
          placeholder={isLoading ? "Loading..." : placeholder}
          value={value}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          disabled={disabled || isLoading}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
          </div>
        )}
        {/* Popular cities dropdown (same pattern as other Google autocomplete) */}
        {showPopularDropdown && !isLoading && (
          <div
            className="absolute z-[9999] w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg overflow-hidden"
          >
            <div className="max-h-60 overflow-y-auto py-1">
              {POPULAR_CITIES.map((cityState) => (
                <button
                  key={cityState}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handlePopularClick(cityState)}
                  className="w-full px-3 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none flex items-center gap-2 text-sm"
                >
                  <MapPin className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  <span className="font-medium text-gray-900">{cityState}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
