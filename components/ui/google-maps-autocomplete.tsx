"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  GOOGLE_MAPS_ERROR_PATTERN,
  isGoogleAutocompleteBroken,
  isGoogleMapsAuthFailed,
  loadGoogleMaps,
  onGoogleMapsAuthFailure,
} from "@/lib/google-maps-loader"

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

const LOAD_TIMEOUT_MS = 8000
const MANUAL_MESSAGE = "Address lookup is unavailable. You can type the address manually."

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
  const initializedRef = useRef(false)
  const onChangeRef = useRef(onChange)
  const [mode, setMode] = useState<"loading" | "autocomplete" | "manual">("loading")
  const [loadMessage, setLoadMessage] = useState<string | null>(null)
  const modeRef = useRef(mode)

  onChangeRef.current = onChange
  modeRef.current = mode

  const enableManualMode = (message?: string) => {
    if (modeRef.current === "manual") return
    modeRef.current = "manual"

    if (autocompleteRef.current) {
      try {
        google.maps.event.clearInstanceListeners(autocompleteRef.current)
      } catch {
        // Google may already be unavailable
      }
      autocompleteRef.current = null
    }
    if (observerRef.current) {
      observerRef.current.disconnect()
      observerRef.current = null
    }
    initializedRef.current = false

    const currentValue = inputRef.current?.value || value || ""
    if (GOOGLE_MAPS_ERROR_PATTERN.test(currentValue)) {
      onChangeRef.current("")
    }

    setMode("manual")
    setLoadMessage(message || MANUAL_MESSAGE)
  }

  const enableManualModeRef = useRef(enableManualMode)
  enableManualModeRef.current = enableManualMode

  useEffect(() => {
    return onGoogleMapsAuthFailure(() => {
      enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
    })
  }, [])

  useEffect(() => {
    if (isGoogleMapsAuthFailed()) {
      enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    const errorCheckTimers: ReturnType<typeof setTimeout>[] = []

    const watchForGoogleError = (input: HTMLInputElement) => {
      const check = () => {
        if (cancelled) return
        if (isGoogleAutocompleteBroken(input) || isGoogleMapsAuthFailed()) {
          enableManualModeRef.current("Google address lookup failed. You can type the address manually.")
        }
      }

      const observer = new MutationObserver(check)
      observer.observe(input, { attributes: true, attributeFilter: ["class", "placeholder", "value"] })
      observer.observe(document.body, { childList: true, subtree: true })
      observerRef.current = observer

      errorCheckTimers.push(setTimeout(check, 200))
      errorCheckTimers.push(setTimeout(check, 800))
      errorCheckTimers.push(setTimeout(check, 2000))
    }

    const initializeAutocomplete = async () => {
      if (isGoogleMapsAuthFailed()) {
        enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
        return
      }

      timeoutId = setTimeout(() => {
        if (!cancelled && !initializedRef.current) {
          enableManualModeRef.current("Address autocomplete is taking too long. You can type the address manually.")
        }
      }, LOAD_TIMEOUT_MS)

      try {
        setMode("loading")
        await loadGoogleMaps()
        if (cancelled) return
        if (isGoogleMapsAuthFailed()) {
          enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
          return
        }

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
                onChangeRef.current(displayValue, place)
              } else {
                onChangeRef.current("", undefined)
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
          watchForGoogleError(inputRef.current)
        } else {
          enableManualModeRef.current("Address field unavailable. You can type the address manually.")
        }
      } catch (error) {
        console.error("Error loading Google Maps:", error)
        if (!cancelled) {
          enableManualModeRef.current("Google Maps failed to load. You can type the address manually.")
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId)
      }
    }

    initializeAutocomplete()

    return () => {
      cancelled = true
      if (timeoutId) clearTimeout(timeoutId)
      errorCheckTimers.forEach(clearTimeout)
      if (autocompleteRef.current) {
        try {
          google.maps.event.clearInstanceListeners(autocompleteRef.current)
        } catch {
          // ignore
        }
      }
      if (observerRef.current) {
        observerRef.current.disconnect()
        observerRef.current = null
      }
    }
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    if (GOOGLE_MAPS_ERROR_PATTERN.test(newValue) || isGoogleAutocompleteBroken(e.target)) {
      enableManualModeRef.current("Google address lookup failed. You can type the address manually.")
      if (GOOGLE_MAPS_ERROR_PATTERN.test(newValue)) {
        onChangeRef.current("")
      }
      return
    }
    onChange(newValue)
  }

  useEffect(() => {
    if (GOOGLE_MAPS_ERROR_PATTERN.test(value || "") || isGoogleAutocompleteBroken(inputRef.current)) {
      enableManualModeRef.current("Google address lookup failed. You can type the address manually.")
      if (GOOGLE_MAPS_ERROR_PATTERN.test(value || "")) {
        onChangeRef.current("")
      }
    }
  }, [value])

  const isLoading = mode === "loading"
  const inputKey = mode === "manual" ? `${id}-manual` : `${id}-maps`
  const safeValue = GOOGLE_MAPS_ERROR_PATTERN.test(value || "") ? "" : value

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
              ? "Loading address lookup..."
              : mode === "manual"
                ? "Type full address manually"
                : placeholder
          }
          value={safeValue}
          onChange={handleInputChange}
          disabled={disabled}
          readOnly={false}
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
