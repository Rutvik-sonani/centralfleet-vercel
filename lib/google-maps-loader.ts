import { Loader } from "@googlemaps/js-api-loader"

let loaderPromise: Promise<void> | null = null
let isLoaded = false

/**
 * Shared Google Maps loader that ensures the Maps API is only loaded once
 * with all required libraries across the entire application
 */
export async function loadGoogleMaps(): Promise<void> {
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
  return isLoaded && typeof google !== 'undefined' && typeof google.maps !== 'undefined'
}

/**
 * Reset the loader state (useful for testing or if you need to reload)
 */
export function resetGoogleMapsLoader(): void {
  loaderPromise = null
  isLoaded = false
}