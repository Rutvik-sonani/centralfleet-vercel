"use client"

import { useEffect, useRef, useState } from "react"
import { loadGoogleMaps } from "@/lib/google-maps-loader"

export default function DebugMapsPage() {
  const mapRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState("Initializing...")
  const [error, setError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)

  useEffect(() => {
    const debugGoogleMaps = async () => {
      try {
        // Check API key
        const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        setApiKey(key || "NOT_FOUND")
        
        if (!key) {
          setError("Google Maps API key not found in environment variables")
          return
        }

        setStatus("Loading Google Maps...")
        console.log("🗺️ Starting Google Maps load with key:", key?.substring(0, 10) + "...")

        setStatus("Awaiting Google Maps API...")
        await loadGoogleMaps()
        console.log("✅ Google Maps API loaded successfully")

        setStatus("Creating map...")
        
        if (mapRef.current) {
          const map = new google.maps.Map(mapRef.current, {
            zoom: 10,
            center: { lat: 43.6532, lng: -79.3832 }, // Toronto
            mapTypeId: google.maps.MapTypeId.ROADMAP
          })

          // Add a simple marker to test
          const marker = new google.maps.Marker({
            position: { lat: 43.6532, lng: -79.3832 },
            map: map,
            title: "Test Marker - Toronto"
          })

          setStatus("✅ Map loaded successfully!")
          console.log("✅ Map created with marker")
        } else {
          setError("Map container not found")
        }

      } catch (error) {
        console.error("❌ Error loading Google Maps:", error)
        setError(`Failed to load Google Maps: ${error.message}`)
        setStatus("❌ Failed to load")
      }
    }

    debugGoogleMaps()
  }, [])

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Google Maps Debug Page</h1>
        
        {/* Debug Information */}
        <div className="bg-gray-100 p-4 rounded-lg mb-6">
          <h2 className="font-semibold mb-2">Debug Information:</h2>
          <div className="space-y-2 text-sm">
            <p><strong>Status:</strong> {status}</p>
            <p><strong>API Key:</strong> {apiKey ? `${apiKey.substring(0, 10)}...` : "❌ Not found"}</p>
            <p><strong>Environment:</strong> {process.env.NODE_ENV}</p>
            <p><strong>URL:</strong> {typeof window !== 'undefined' ? window.location.href : 'Server-side'}</p>
            {error && (
              <p className="text-red-600"><strong>Error:</strong> {error}</p>
            )}
          </div>
        </div>

        {/* Browser Console Instructions */}
        <div className="bg-blue-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-blue-800 mb-2">🔍 Check Browser Console</h3>
          <p className="text-blue-700 text-sm">
            Open browser developer tools (F12) and check the Console tab for any error messages.
            Look for messages starting with 🗺️, ✅, or ❌.
          </p>
        </div>

        {/* Map Container */}
        <div className="border-2 border-gray-300 rounded-lg overflow-hidden">
          <div className="bg-gray-50 p-2 text-sm text-gray-600">
            Map Container (500px height)
          </div>
          <div 
            ref={mapRef}
            style={{ height: "500px", width: "100%" }}
            className="bg-gray-200"
          />
        </div>

        {/* API Status Check */}
        <div className="mt-6 bg-yellow-50 p-4 rounded-lg">
          <h3 className="font-semibold text-yellow-800 mb-2">🔑 API Key Test</h3>
          
          {/* Geocoding API Test */}
          <div className="mb-4">
            <p className="text-yellow-700 text-sm mb-2">
              Test Geocoding API (required for address lookup):
            </p>
            <div className="bg-white p-2 rounded border text-xs break-all">
              {apiKey ? (
                <a 
                  href={`https://maps.googleapis.com/maps/api/geocode/json?address=Toronto&key=${apiKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Test Geocoding API →
                </a>
              ) : (
                "API key not available"
              )}
            </div>
          </div>

          {/* Maps JavaScript API Test */}
          <div className="mb-4">
            <p className="text-yellow-700 text-sm mb-2">
              Test Maps JavaScript API:
            </p>
            <div className="bg-white p-2 rounded border text-xs break-all">
              {apiKey ? (
                <a 
                  href={`https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Test Maps JavaScript API →
                </a>
              ) : (
                "API key not available"
              )}
            </div>
          </div>

          <p className="text-yellow-700 text-xs">
            ✅ If Geocoding shows JSON with coordinates, it's working<br/>
            ✅ If Maps JavaScript shows code, it's working<br/>
            ❌ If you see error messages, check Google Cloud Console
          </p>
        </div>

        {/* Common Issues */}
        <div className="mt-6 bg-red-50 p-4 rounded-lg">
          <h3 className="font-semibold text-red-800 mb-2">❗ Common Issues</h3>
          <ul className="text-red-700 text-sm space-y-1">
            <li>• API key not enabled for Maps JavaScript API</li>
            <li>• API key not enabled for Places API</li>
            <li>• API key not enabled for Geocoding API</li>
            <li>• Domain restrictions preventing localhost access</li>
            <li>• Billing not set up in Google Cloud Console</li>
            <li>• API quotas exceeded</li>
          </ul>
        </div>
      </div>
    </div>
  )
}