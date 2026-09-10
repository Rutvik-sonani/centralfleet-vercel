"use client"

import { useEffect, useRef, useState } from "react"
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
  /** Marketing quote panel: plain label + `.inp` field (no nested card) */
  variant?: "default" | "cf"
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
  required = false,
  variant = "default",
}: GoogleMapsAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
  const observerRef = useRef<MutationObserver | null>(null)
  const isInitializedRef = useRef(false)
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
    isInitializedRef.current = false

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

      const observer = new MutationObserver(() => {
        const containers = document.querySelectorAll(".pac-container")
        containers.forEach(container => {
          const htmlContainer = container as HTMLElement
          htmlContainer.style.zIndex = "9999"
          htmlContainer.style.pointerEvents = "auto"

          const items = htmlContainer.querySelectorAll(".pac-item")
          items.forEach(item => {
            const htmlItem = item as HTMLElement
            htmlItem.style.pointerEvents = "auto"
            htmlItem.style.cursor = "pointer"
          })
        })
        check()
      })

      observer.observe(input, { attributes: true, attributeFilter: ["class", "placeholder", "value"] })
      observer.observe(document.body, { childList: true, subtree: true })
      observerRef.current = observer

      errorCheckTimers.push(setTimeout(check, 200))
      errorCheckTimers.push(setTimeout(check, 800))
      errorCheckTimers.push(setTimeout(check, 2000))
    }

    const initializeAutocomplete = async () => {
      if (isInitializedRef.current || !inputRef.current) return
      if (isGoogleMapsAuthFailed()) {
        enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
        return
      }

      timeoutId = setTimeout(() => {
        if (!cancelled && !isInitializedRef.current) {
          console.warn("Google Maps autocomplete timed out; falling back to manual input")
          enableManualModeRef.current("Address autocomplete is taking too long. You can type the address manually.")
        }
      }, LOAD_TIMEOUT_MS)

      try {
        await loadGoogleMaps()
        if (cancelled) return
        if (isGoogleMapsAuthFailed()) {
          enableManualModeRef.current("Google Maps failed to authenticate. You can type the address manually.")
          return
        }

        await new Promise(resolve => setTimeout(resolve, 200))
        if (cancelled) return

        let retries = 0
        const maxRetries = 10

        const tryCreateAutocomplete = () => {
          if (cancelled || !inputRef.current || autocompleteRef.current) return
          if (modeRef.current === "manual") return

          const input = inputRef.current
          const rect = input.getBoundingClientRect()

          if (rect.width === 0 || rect.height === 0) {
            if (retries < maxRetries) {
              retries++
              setTimeout(tryCreateAutocomplete, 200)
              return
            }
          }

          try {
            const autocomplete = new google.maps.places.Autocomplete(input, {
              types: ["establishment", "geocode"],
              componentRestrictions: { country: ["ca", "us"] },
              fields: [
                "place_id",
                "name",
                "types",
                "formatted_address",
                "address_components",
                "geometry",
                "rating",
                "opening_hours",
                "website",
                "formatted_phone_number",
                "business_status",
                "user_ratings_total",
                "price_level",
                "vicinity"
              ]
            })

            autocomplete.addListener("place_changed", () => {
              const place = autocomplete.getPlace()

              if (place && place.formatted_address) {
                const isValidCountry = place.address_components?.some(
                  (component: google.maps.GeocoderAddressComponent) =>
                    component.types.includes("country") &&
                    (component.short_name === "CA" || component.short_name === "US")
                )

                if (isValidCountry) {
                  const displayValue = place.formatted_address
                  input.value = displayValue
                  onChangeRef.current(displayValue, place)
                } else {
                  onChangeRef.current("", undefined)
                  input.value = ""
                  alert("Please select an address in Canada or the United States only.")
                }
              }
            })

            autocompleteRef.current = autocomplete
            isInitializedRef.current = true
            if (timeoutId) clearTimeout(timeoutId)
            setMode("autocomplete")
            setLoadMessage(null)
            watchForGoogleError(input)
          } catch (createError) {
            console.error("Error creating Google Places Autocomplete:", createError)
            enableManualModeRef.current("Google address lookup failed. You can type the address manually.")
          }
        }

        tryCreateAutocomplete()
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
        autocompleteRef.current = null
      }
      if (observerRef.current) {
        observerRef.current.disconnect()
        observerRef.current = null
      }
      isInitializedRef.current = false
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
    if (inputRef.current && value !== undefined) {
      if (GOOGLE_MAPS_ERROR_PATTERN.test(value) || isGoogleAutocompleteBroken(inputRef.current)) {
        enableManualModeRef.current("Google address lookup failed. You can type the address manually.")
        if (GOOGLE_MAPS_ERROR_PATTERN.test(value)) {
          onChangeRef.current("")
        }
        return
      }
      if (inputRef.current.value !== value) {
        inputRef.current.value = value
      }
    }
  }, [value])

  const isLoading = mode === "loading"
  // Remount input when switching to manual so Google's broken widget state is cleared
  const inputKey = mode === "manual" ? `${id}-manual` : `${id}-maps`

  const placeholderText = isLoading
    ? "Loading address lookup..."
    : mode === "manual"
      ? "Type full address manually"
      : placeholder

  if (variant === "cf") {
    return (
      <div className={`fg ${className}`.trim()}>
        {label ? (
          <label htmlFor={id}>
            {label}
            {required ? "" : null}
          </label>
        ) : null}
        <div className="relative">
          <input
            key={inputKey}
            ref={inputRef}
            id={id}
            type="text"
            placeholder={placeholderText}
            value={GOOGLE_MAPS_ERROR_PATTERN.test(value) ? "" : value}
            onChange={handleInputChange}
            disabled={disabled}
            autoComplete="street-address"
            className={`inp${error ? " bad" : ""}`}
          />
          {isLoading && (
            <span className="vinstate">
              <span className="spin" />
            </span>
          )}
        </div>
        {error && <div className="help err">{error}</div>}
        {mode === "manual" && loadMessage && <div className="help">{loadMessage}</div>}
      </div>
    )
  }

  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </Label>
      ) : null}
      <div className="relative">
        <input
          key={inputKey}
          ref={inputRef}
          id={id}
          type="text"
          placeholder={placeholderText}
          value={GOOGLE_MAPS_ERROR_PATTERN.test(value) ? "" : value}
          onChange={handleInputChange}
          disabled={disabled}
          readOnly={false}
          autoComplete="street-address"
          className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm ${
            error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : ""
          }`}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 pointer-events-none">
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
