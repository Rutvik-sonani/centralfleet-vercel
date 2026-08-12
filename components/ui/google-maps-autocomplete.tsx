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

const GOOGLE_ERROR_PATTERN = /oops!?\s*something went wrong/i
const LOAD_TIMEOUT_MS = 8000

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
  const initializedRef = useRef(false)
  const [mode, setMode] = useState<"loading" | "autocomplete" | "manual">("loading")
  const [loadMessage, setLoadMessage] = useState<string | null>(null)

  const enableManualMode = (message?: string) => {
    if (autocompleteRef.current) {
      try {
        google.maps.event.clearInstanceListeners(autocompleteRef.current)
      } catch {
        // Google may already be unavailable
      }
      autocompleteRef.current = null
    }
    initializedRef.current = false
    setMode("manual")
    setLoadMessage(message || "Address autocomplete unavailable. You can type the address manually.")
  }

  useEffect(() => {
    let cancelled = false
    let timeoutId: ReturnType<typeof setTimeout> | null = null

    const initializeAutocomplete = async () => {
      timeoutId = setTimeout(() => {
        if (!cancelled && !initializedRef.current) {
          enableManualMode("Address autocomplete is taking too long. You can type the address manually.")
        }
      }, LOAD_TIMEOUT_MS)

      try {
        setMode("loading")
        await loadGoogleMaps()
        if (cancelled) return

        if (inputRef.current) {
          autocompleteRef.current = new google.maps.places.Autocomplete(
            inputRef.current,
            {
              componentRestrictions: { country: ["ca", "us"] },
              fields: [
                "address_components",
                "formatted_address",
                "geometry",
                "place_id",
                "name",
                "types",
                "business_status",
                "rating",
                "user_ratings_total",
                "price_level",
                "website",
                "formatted_phone_number",
                "vicinity"
              ],
              types: ["establishment", "geocode"]
            }
          )

          autocompleteRef.current.addListener("place_changed", () => {
            const place = autocompleteRef.current?.getPlace()

            if (place && place.formatted_address) {
              const isValidCountry = place.address_components?.some(component =>
                component.types.includes("country") &&
                (component.short_name === "CA" || component.short_name === "US")
              )

              if (isValidCountry) {
                let displayValue = place.formatted_address

                if (place.name && place.name !== place.formatted_address) {
                  const nameInAddress = place.formatted_address.includes(place.name)
                  if (!nameInAddress) {
                    displayValue = `${place.name}, ${place.formatted_address}`
                  }
                }

                if (inputRef.current) {
                  inputRef.current.value = displayValue
                }
                onChange(displayValue, place)
              } else {
                onChange("", undefined)
                if (inputRef.current) {
                  inputRef.current.value = ""
                }
                alert("Please select an address in Canada or the United States only.")
              }
            }
          })

          initializedRef.current = true
          if (timeoutId) clearTimeout(timeoutId)
          setMode("autocomplete")
          setLoadMessage(null)
        } else {
          enableManualMode("Address field unavailable. You can type the address manually.")
        }
      } catch (error) {
        console.error("Error loading Google Maps:", error)
        if (!cancelled) {
          enableManualMode("Google Maps failed to load. You can type the address manually.")
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId)
      }
    }

    initializeAutocomplete()

    return () => {
      cancelled = true
      if (timeoutId) clearTimeout(timeoutId)
      if (autocompleteRef.current) {
        try {
          google.maps.event.clearInstanceListeners(autocompleteRef.current)
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    if (GOOGLE_ERROR_PATTERN.test(newValue)) {
      enableManualMode("Google address lookup failed. You can type the address manually.")
      onChange("")
      return
    }
    onChange(newValue)
  }

  // If Google injects its error text into the controlled value, clear and fall back
  useEffect(() => {
    if (GOOGLE_ERROR_PATTERN.test(value || "")) {
      enableManualMode("Google address lookup failed. You can type the address manually.")
      onChange("")
    }
  }, [value])

  const isLoading = mode === "loading"
  const inputKey = mode === "manual" ? `${id}-manual` : `${id}-maps`
  const safeValue = GOOGLE_ERROR_PATTERN.test(value || "") ? "" : value

  return (
    <div>
      {label ? (
        <Label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label} {required && "*"}
        </Label>
      ) : null}
      <div className="relative">
        <Input
          key={inputKey}
          ref={inputRef}
          id={id}
          placeholder={
            isLoading
              ? "Loading Google Maps..."
              : mode === "manual"
                ? "Type full address manually"
                : placeholder
          }
          value={safeValue}
          onChange={handleInputChange}
          disabled={disabled}
          autoComplete="street-address"
          className={`mt-1 ${error ? "border-red-500" : ""} ${className}`}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      {mode === "manual" && loadMessage && (
        <p className="text-amber-600 text-xs mt-1">{loadMessage}</p>
      )}
    </div>
  )
}
