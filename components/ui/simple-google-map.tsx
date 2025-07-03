"use client"

import { useEffect, useRef, useState } from "react"

interface SimpleGoogleMapProps {
  pickupAddress: string
  deliveryAddress: string
  height?: string
  className?: string
}

export default function SimpleGoogleMap({
  pickupAddress,
  deliveryAddress,
  height = "400px",
  className = ""
}: SimpleGoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadMap = () => {
      try {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
        
        if (!apiKey) {
          setError("Google Maps API key not configured")
          setIsLoading(false)
          return
        }

        // Create script tag to load Google Maps
        const script = document.createElement('script')
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&callback=initMap`
        script.async = true
        script.defer = true

        // Global callback function
        (window as any).initMap = () => {
          try {
            if (mapRef.current) {
              const map = new google.maps.Map(mapRef.current, {
                zoom: 5,
                center: { lat: 39.8283, lng: -98.5795 }, // Center of USA
                mapTypeId: google.maps.MapTypeId.ROADMAP,
              })

              const geocoder = new google.maps.Geocoder()

              // Geocode pickup address
              geocoder.geocode({ address: pickupAddress }, (results, status) => {
                if (status === 'OK' && results?.[0]) {
                  const pickupPos = results[0].geometry.location

                  // Add pickup marker
                  const pickupMarker = new google.maps.Marker({
                    position: pickupPos,
                    map: map,
                    title: 'Pickup Location',
                    icon: {
                      path: google.maps.SymbolPath.CIRCLE,
                      scale: 8,
                      fillColor: '#10b981',
                      fillOpacity: 1,
                      strokeColor: '#ffffff',
                      strokeWeight: 2
                    }
                  })

                  // Geocode delivery address
                  geocoder.geocode({ address: deliveryAddress }, (results, status) => {
                    if (status === 'OK' && results?.[0]) {
                      const deliveryPos = results[0].geometry.location

                      // Add delivery marker
                      const deliveryMarker = new google.maps.Marker({
                        position: deliveryPos,
                        map: map,
                        title: 'Delivery Location',
                        icon: {
                          path: google.maps.SymbolPath.CIRCLE,
                          scale: 8,
                          fillColor: '#3b82f6',
                          fillOpacity: 1,
                          strokeColor: '#ffffff',
                          strokeWeight: 2
                        }
                      })

                      // Draw line between points
                      const routeLine = new google.maps.Polyline({
                        path: [pickupPos, deliveryPos],
                        geodesic: true,
                        strokeColor: '#2563eb',
                        strokeOpacity: 0.8,
                        strokeWeight: 3
                      })
                      routeLine.setMap(map)

                      // Fit map to show both markers
                      const bounds = new google.maps.LatLngBounds()
                      bounds.extend(pickupPos)
                      bounds.extend(deliveryPos)
                      map.fitBounds(bounds)

                      setIsLoading(false)
                    } else {
                      setError('Could not locate delivery address')
                      setIsLoading(false)
                    }
                  })
                } else {
                  setError('Could not locate pickup address')
                  setIsLoading(false)
                }
              })
            }
          } catch (err) {
            console.error('Map initialization error:', err)
            setError('Failed to initialize map')
            setIsLoading(false)
          }
        }

        // Handle script loading errors
        script.onerror = () => {
          setError('Failed to load Google Maps script')
          setIsLoading(false)
        }

        document.head.appendChild(script)

        // Cleanup
        return () => {
          document.head.removeChild(script)
          delete (window as any).initMap
        }

      } catch (error) {
        console.error('Error setting up Google Maps:', error)
        setError('Failed to setup Google Maps')
        setIsLoading(false)
      }
    }

    loadMap()
  }, [pickupAddress, deliveryAddress])

  if (isLoading) {
    return (
      <div 
        className={`flex items-center justify-center bg-gray-50 border border-gray-200 rounded-lg ${className}`}
        style={{ height }}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Loading map...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div 
        className={`flex items-center justify-center bg-red-50 border border-red-200 rounded-lg ${className}`}
        style={{ height }}
      >
        <div className="text-center">
          <div className="text-red-500 mb-2">⚠️</div>
          <p className="text-sm text-red-600">{error}</p>
          <p className="text-xs text-red-500 mt-2">Check browser console for details</p>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <div 
        ref={mapRef}
        style={{ height }}
        className="w-full rounded-lg border border-gray-200"
      />
      <div className="mt-2 text-center">
        <p className="text-xs text-gray-500">
          🟢 Pickup Location • 🔵 Delivery Location
        </p>
      </div>
    </div>
  )
}