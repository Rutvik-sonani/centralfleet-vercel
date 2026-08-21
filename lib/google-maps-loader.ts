import { Loader } from "@googlemaps/js-api-loader"

let loaderPromise: Promise<void> | null = null
let isLoaded = false
let authFailed = false
const authFailureListeners = new Set<() => void>()

const GOOGLE_ERROR_PATTERN = /oops!?\s*something went wrong/i

function notifyGoogleMapsAuthFailure() {
  if (authFailed) return
  authFailed = true
  authFailureListeners.forEach((listener) => {
    try {
      listener()
    } catch (error) {
      console.error("Google Maps auth failure listener error:", error)
    }
  })
}

/**
 * Google calls window.gm_authFailure when the Maps/Places key is invalid,
 * billing is missing, or the request is blocked. Register this before load.
 */
export function installGoogleMapsAuthFailureHook() {
  if (typeof window === "undefined") return
  const previous = (window as Window & { gm_authFailure?: () => void }).gm_authFailure
  if ((previous as { __cfInstalled?: boolean } | undefined)?.__cfInstalled) return

  const hook = () => {
    console.warn("Google Maps authentication failed; falling back to manual address entry")
    notifyGoogleMapsAuthFailure()
    if (typeof previous === "function" && previous !== hook) {
      previous()
    }
  }
  ;(hook as { __cfInstalled?: boolean }).__cfInstalled = true
  ;(window as Window & { gm_authFailure?: () => void }).gm_authFailure = hook
}

export function isGoogleMapsAuthFailed(): boolean {
  return authFailed
}

export function onGoogleMapsAuthFailure(listener: () => void): () => void {
  installGoogleMapsAuthFailureHook()
  if (authFailed) {
    try {
      listener()
    } catch (error) {
      console.error("Google Maps auth failure listener error:", error)
    }
  }
  authFailureListeners.add(listener)
  return () => {
    authFailureListeners.delete(listener)
  }
}

export function isGoogleAutocompleteBroken(element: HTMLElement | null): boolean {
  if (!element) return false
  if (element.classList.contains("gm-err-autocomplete")) return true
  const input = element as HTMLInputElement
  if (GOOGLE_ERROR_PATTERN.test(input.value || "")) return true
  if (GOOGLE_ERROR_PATTERN.test(element.getAttribute("placeholder") || "")) return true
  if (element.querySelector(".gm-err-autocomplete, .gm-err-icon, .gm-err-container")) return true
  return Array.from(document.querySelectorAll(".pac-container")).some((container) =>
    GOOGLE_ERROR_PATTERN.test(container.textContent || "")
  )
}

export const GOOGLE_MAPS_ERROR_PATTERN = GOOGLE_ERROR_PATTERN

/**
 * Shared Google Maps loader that ensures the Maps API is only loaded once
 * with all required libraries across the entire application
 */
export async function loadGoogleMaps(): Promise<void> {
  installGoogleMapsAuthFailureHook()

  // If already loaded, return immediately
  if (isLoaded) {
    return Promise.resolve()
  }

  // If loading is in progress, return the existing promise
  if (loaderPromise) {
    return loaderPromise
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

  if (!apiKey) {
    throw new Error("Google Maps API key not configured")
  }

  // Create a single loader instance with all required libraries
  const loader = new Loader({
    apiKey,
    version: "weekly",
    libraries: ["places", "geometry", "marker"], // All libraries needed by any component
  })

  // Store the promise to prevent multiple concurrent loads
  loaderPromise = loader.load().then(() => {
    isLoaded = true
    console.log("✅ Google Maps API loaded successfully (shared loader)")
  })

  return loaderPromise
}

/**
 * Check if Google Maps is already loaded
 */
export function isGoogleMapsLoaded(): boolean {
  return isLoaded && typeof google !== "undefined" && typeof google.maps !== "undefined"
}

/**
 * Reset the loader state (useful for testing or if you need to reload)
 */
export function resetGoogleMapsLoader(): void {
  loaderPromise = null
  isLoaded = false
  authFailed = false
}
