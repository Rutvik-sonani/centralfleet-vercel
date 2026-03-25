"use client"

import { useEffect, useRef, useState } from "react"
import { MapPin, Navigation, Clock } from "lucide-react"
import { loadGoogleMaps } from "@/lib/google-maps-loader"

interface GoogleMapsRouteProps {
  pickupAddress: string
  deliveryAddress: string
  height?: string
  className?: string
  compact?: boolean
  onRouteInfo?: (info: { distance: string; duration: string; status: string }) => void
}

interface RouteInfo {
  distance: string
  duration: string
  status: string
}

export default function GoogleMapsRoute({
  pickupAddress,
  deliveryAddress,
  height = "400px",
  className = "",
  compact = false,
  onRouteInfo
}: GoogleMapsRouteProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const initializationRef = useRef<boolean>(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Haversine formula to calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 3959 // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  // Estimate driving time based on distance (rough approximation)
  const estimateDrivingTime = (distanceMiles: number): string => {
    // Average highway speed of 60 mph for long distances
    const avgSpeed = distanceMiles > 100 ? 60 : 45
    const hours = distanceMiles / avgSpeed
    
    if (hours < 1) {
      return `${Math.round(hours * 60)} mins`
    } else if (hours < 24) {
      const h = Math.floor(hours)
      const m = Math.round((hours - h) * 60)
      return `${h}h ${m}m`
    } else {
      const days = Math.floor(hours / 24)
      const remainingHours = Math.round(hours % 24)
      return `${days}d ${remainingHours}h`
    }
  }

  // Enhance partial addresses with location context
  const enhanceAddress = (address: string): string => {
    if (!address) return address

    let enhanced = address.trim()
    
    // Common patterns for incomplete addresses
    const patterns = [
      // New York addresses
      { 
        regex: /^(.+),\s*New York$/i, 
        replacement: '$1, New York, NY, USA' 
      },
      { 
        regex: /^(.+),\s*NYC$/i, 
        replacement: '$1, New York, NY, USA' 
      },
      { 
        regex: /^(.+),\s*Manhattan$/i, 
        replacement: '$1, Manhattan, New York, NY, USA' 
      },
      // Toronto addresses
      { 
        regex: /^(.+),\s*Toronto$/i, 
        replacement: '$1, Toronto, ON, Canada' 
      },
      // Vancouver addresses
      { 
        regex: /^(.+),\s*Vancouver$/i, 
        replacement: '$1, Vancouver, BC, Canada' 
      },
      // General city patterns - add country if missing
      { 
        regex: /^(.+),\s*([A-Z]{2})\s*$/i, 
        replacement: '$1, $2, USA' 
      }
    ]

    for (const pattern of patterns) {
      if (pattern.regex.test(enhanced)) {
        enhanced = enhanced.replace(pattern.regex, pattern.replacement)
        break
      }
    }

    if (enhanced !== address) {
      console.log(`📍 Address enhanced: "${address}" → "${enhanced}"`)
    }
    return enhanced
  }

  useEffect(() => {
    const initializeMap = async () => {
      // Prevent multiple simultaneous initializations
      if (initializationRef.current) {
        console.log("⏸️ GoogleMapsRoute: Already initializing, skipping...")
        return
      }

      initializationRef.current = true
      
      // Create abort controller for this initialization
      abortControllerRef.current = new AbortController()
      
      try {
        console.log("🗺️ GoogleMapsRoute: Starting initialization")
        console.log("📍 Pickup Address:", pickupAddress)
        console.log("📍 Delivery Address:", deliveryAddress)
        console.log("🔍 Address types:", typeof pickupAddress, typeof deliveryAddress)
        
        if (!pickupAddress || !deliveryAddress) {
          console.error("❌ Missing addresses:", { pickupAddress, deliveryAddress })
          setError("Pickup and delivery addresses are required")
          setIsLoading(false)
          return
        }

        // Check if addresses are just empty strings
        if (pickupAddress.trim() === "" || deliveryAddress.trim() === "") {
          console.error("❌ Empty addresses:", { pickupAddress, deliveryAddress })
          setError("Pickup and delivery addresses cannot be empty")
          setIsLoading(false)
          return
        }

        setIsLoading(true)
        await loadGoogleMaps()
        
        // Check if component was unmounted during async operation
        if (abortControllerRef.current?.signal.aborted) {
          console.log("🛑 GoogleMapsRoute: Initialization aborted")
          return
        }
        
        console.log("✅ GoogleMapsRoute: Google Maps loaded")
        setIsLoaded(true)
        setIsLoading(false)

        console.log("🔍 Checking mapRef.current:", !!mapRef.current)
        
        // Small delay to ensure DOM is ready
        await new Promise(resolve => setTimeout(resolve, 100))
        
        // Check abort again after delay
        if (abortControllerRef.current?.signal.aborted) {
          console.log("🛑 GoogleMapsRoute: Initialization aborted after delay")
          return
        }
        
        console.log("🔍 After delay, checking mapRef.current again:", !!mapRef.current)
        
        if (mapRef.current) {
          console.log("✅ mapRef.current exists, proceeding with map initialization")
          // Initialize map centered on North America
          const mapInstance = new google.maps.Map(mapRef.current, {
            zoom: 4,
            center: { lat: 39.8283, lng: -98.5795 }, // Center of USA
            mapTypeId: google.maps.MapTypeId.ROADMAP,
            mapId: "DEMO_MAP_ID", // Required for Advanced Markers
            // Note: styles are controlled via Google Cloud Console when mapId is present
          })

          console.log("✅ Map instance created successfully")
          setMap(mapInstance)

          // Initialize geocoder
          const geocoder = new google.maps.Geocoder()

          // Enhance addresses for better geocoding
          const enhancedPickupAddress = enhanceAddress(pickupAddress)
          const enhancedDeliveryAddress = enhanceAddress(deliveryAddress)

          // Geocode addresses and show route
          try {
            const [pickupResult, deliveryResult] = await Promise.all([
              geocodeAddress(geocoder, enhancedPickupAddress),
              geocodeAddress(geocoder, enhancedDeliveryAddress)
            ])

            if (pickupResult && deliveryResult) {
              console.log("✅ Both addresses geocoded successfully")
              const pickupPos = pickupResult.geometry.location
              const deliveryPos = deliveryResult.geometry.location

              // Create custom markers using AdvancedMarkerElement
              const createMarkerElement = (color: string, label: string, text: string) => {
                const container = document.createElement('div')
                container.style.display = 'flex'
                container.style.flexDirection = 'column'
                container.style.alignItems = 'center'
                container.style.cursor = 'pointer'
                
                // Marker circle
                const markerElement = document.createElement('div')
                markerElement.style.width = '28px'
                markerElement.style.height = '28px'
                markerElement.style.borderRadius = '50%'
                markerElement.style.backgroundColor = color
                markerElement.style.border = '3px solid white'
                markerElement.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)'
                markerElement.style.display = 'flex'
                markerElement.style.alignItems = 'center'
                markerElement.style.justifyContent = 'center'
                markerElement.style.fontSize = '12px'
                markerElement.style.fontWeight = 'bold'
                markerElement.style.color = 'white'
                markerElement.textContent = text === 'pickup' ? 'P' : 'D'
                
                // Label text
                const labelElement = document.createElement('div')
                labelElement.style.backgroundColor = 'rgba(255,255,255,0.95)'
                labelElement.style.padding = '2px 6px'
                labelElement.style.borderRadius = '4px'
                labelElement.style.fontSize = '11px'
                labelElement.style.fontWeight = '500'
                labelElement.style.color = '#374151'
                labelElement.style.marginTop = '4px'
                labelElement.style.border = '1px solid #e5e7eb'
                labelElement.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)'
                labelElement.style.maxWidth = '120px'
                labelElement.style.textAlign = 'center'
                labelElement.style.lineHeight = '1.2'
                labelElement.textContent = text === 'pickup' ? 'Pickup' : 'Delivery'
                
                container.appendChild(markerElement)
                container.appendChild(labelElement)
                container.title = label
                return container
              }

              let pickupMarker: any
              let deliveryMarker: any

              try {
                pickupMarker = new google.maps.marker.AdvancedMarkerElement({
                  position: pickupPos,
                  map: mapInstance,
                  title: "Pickup Location",
                  content: createMarkerElement("#10b981", "Pickup Location", "pickup"),
                })

                deliveryMarker = new google.maps.marker.AdvancedMarkerElement({
                  position: deliveryPos,
                  map: mapInstance,
                  title: "Delivery Location",
                  content: createMarkerElement("#3b82f6", "Delivery Location", "delivery"),
                })
              } catch (markerErr) {
                // Fallback to legacy markers if AdvancedMarkerElement isn't available.
                console.warn("Advanced markers failed, using fallback markers:", markerErr)

                pickupMarker = new google.maps.Marker({
                  position: pickupPos,
                  map: mapInstance,
                  title: "Pickup Location",
                  icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    fillColor: "#10b981",
                    fillOpacity: 1,
                    strokeColor: "#ffffff",
                    strokeWeight: 3,
                    scale: 8,
                  },
                  label: {
                    text: "Pickup",
                    color: "#374151",
                    fontSize: "11px",
                    fontWeight: "500",
                  } as any,
                })

                deliveryMarker = new google.maps.Marker({
                  position: deliveryPos,
                  map: mapInstance,
                  title: "Delivery Location",
                  icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    fillColor: "#3b82f6",
                    fillOpacity: 1,
                    strokeColor: "#ffffff",
                    strokeWeight: 3,
                    scale: 8,
                  },
                  label: {
                    text: "Delivery",
                    color: "#374151",
                    fontSize: "11px",
                    fontWeight: "500",
                  } as any,
                })
              }

              // Try to render a real driving route (roads) and use its distance/time.
              // If Directions fails (quota/permissions), fall back to straight-line estimates.
              try {
                const directionsService = new google.maps.DirectionsService()
                const directionsRenderer = new google.maps.DirectionsRenderer({
                  suppressMarkers: true, // We render custom pickup/delivery markers already.
                  polylineOptions: {
                    strokeColor: "#10b981",
                    strokeOpacity: 0.8,
                    strokeWeight: 3,
                  },
                })

                directionsRenderer.setMap(mapInstance)

                const directionsResult = await new Promise<google.maps.DirectionsResult>((resolve, reject) => {
                  directionsService.route(
                    {
                      origin: pickupPos,
                      destination: deliveryPos,
                      travelMode: google.maps.TravelMode.DRIVING,
                    },
                    (result, status) => {
                      if (status === google.maps.DirectionsStatus.OK && result) resolve(result)
                      else reject(new Error(`Directions failed: ${status}`))
                    },
                  )
                })

                const leg = directionsResult.routes?.[0]?.legs?.[0]
                const distanceText = leg?.distance?.text || "Driving distance"
                const durationText = leg?.duration?.text || "Driving time"

                const info = { distance: distanceText, duration: durationText, status: "driving" }
                setRouteInfo(info)
                onRouteInfo?.(info)

                if (directionsResult.routes?.[0]?.bounds) {
                  mapInstance.fitBounds(directionsResult.routes[0].bounds)
                }
              } catch (dirErr) {
                console.warn("Directions route render failed; using straight-line fallback:", dirErr)

                // Create straight line between pickup and delivery (fallback).
                const routeLine = new google.maps.Polyline({
                  path: [pickupPos, deliveryPos],
                  geodesic: true,
                  strokeColor: "#10b981",
                  strokeOpacity: 0.8,
                  strokeWeight: 3,
                  icons: [
                    {
                      icon: {
                        path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                        scale: 3,
                        strokeColor: "#10b981",
                      },
                      offset: "50%",
                    },
                  ],
                })

                routeLine.setMap(mapInstance)

                // Calculate distance using Haversine formula (fallback).
                const distance = calculateDistance(
                  pickupPos.lat(),
                  pickupPos.lng(),
                  deliveryPos.lat(),
                  deliveryPos.lng(),
                )

                const estimatedTime = estimateDrivingTime(distance)

                const distanceText = `${Math.round(distance)} miles (straight-line)`
                const durationText = `~${estimatedTime} (estimated)`

                const info = { distance: distanceText, duration: durationText, status: "fallback" }
                setRouteInfo(info)
                onRouteInfo?.(info)
              }

              // Create info windows
              const pickupInfoWindow = new google.maps.InfoWindow({
                content: `
                  <div style="padding: 8px; max-width: 250px;">
                    <div style="font-weight: bold; color: #10b981; margin-bottom: 4px;">
                      📍 Pickup Location
                    </div>
                    <div style="color: #374151; font-size: 14px;">
                      ${pickupAddress}
                    </div>
                  </div>
                `
              })

              const deliveryInfoWindow = new google.maps.InfoWindow({
                content: `
                  <div style="padding: 8px; max-width: 250px;">
                    <div style="font-weight: bold; color: #3b82f6; margin-bottom: 4px;">
                      🎯 Delivery Location
                    </div>
                    <div style="color: #374151; font-size: 14px;">
                      ${deliveryAddress}
                    </div>
                  </div>
                `
              })

              // Add click listeners for markers
              pickupMarker.addListener("click", () => {
                deliveryInfoWindow.close()
                pickupInfoWindow.open({
                  map: mapInstance,
                  anchor: pickupMarker
                })
              })

              deliveryMarker.addListener("click", () => {
                pickupInfoWindow.close()
                deliveryInfoWindow.open({
                  map: mapInstance,
                  anchor: deliveryMarker
                })
              })

              // Fit map to show both locations
              const bounds = new google.maps.LatLngBounds()
              bounds.extend(pickupPos)
              bounds.extend(deliveryPos)
              mapInstance.fitBounds(bounds)

              // Add some padding
              mapInstance.panBy(0, -50)

              // Auto-open pickup info window (delivery marker now has permanent label)
              setTimeout(() => {
                pickupInfoWindow.open({
                  map: mapInstance,
                  anchor: pickupMarker
                })
              }, 1000)
            } else {
              console.error("❌ Geocoding failed:")
              console.error("  Pickup result:", pickupResult)
              console.error("  Delivery result:", deliveryResult)
              
              if (!pickupResult && !deliveryResult) {
                setError(`Could not locate both addresses on the map. Please check that the addresses are complete with city, state/province, and country.`)
              } else if (!pickupResult) {
                setError(`Could not locate pickup address: "${enhancedPickupAddress}". Please verify the address is complete.`)
              } else if (!deliveryResult) {
                setError(`Could not locate delivery address: "${enhancedDeliveryAddress}". Please verify the address is complete.`)
              } else {
                setError("Could not locate addresses on the map")
              }
            }
          } catch (err) {
            console.error("❌ Geocoding error:", err)
            setError("Could not locate one or both addresses on the map")
          }
        } else {
          console.error("❌ mapRef.current is null! Cannot initialize map")
          setError("Map container not found - please refresh the page")
        }
      } catch (error) {
        if (!abortControllerRef.current?.signal.aborted) {
          console.error("Error loading Google Maps:", error)
          setError("Failed to load Google Maps")
          setIsLoading(false)
        }
      } finally {
        initializationRef.current = false
      }
    }

    // Only initialize if we have both addresses
    if (pickupAddress && deliveryAddress) {
      initializeMap()
    } else {
      console.log("⏳ Waiting for addresses:", { pickupAddress, deliveryAddress })
      setIsLoading(false)
      initializationRef.current = false
    }

    // Cleanup function
    return () => {
      console.log("🧹 GoogleMapsRoute: Cleaning up...")
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      initializationRef.current = false
    }
  }, [pickupAddress, deliveryAddress])

  const geocodeAddress = (
    geocoder: google.maps.Geocoder,
    address: string
  ): Promise<google.maps.GeocoderResult | null> => {
    return new Promise((resolve) => {
      geocoder.geocode({ address }, (results, status) => {
        if (status === google.maps.GeocoderStatus.OK && results?.[0]) {
          console.log(`✅ Geocoded: "${address}"`)
          resolve(results[0])
        } else {
          console.error(`❌ Geocoding failed for "${address}": ${getGeocodingStatusText(status)}`)
          resolve(null)
        }
      })
    })
  }

  // Helper to get human-readable geocoding status
  const getGeocodingStatusText = (status: google.maps.GeocoderStatus): string => {
    switch (status) {
      case google.maps.GeocoderStatus.ERROR:
        return "A geocoding request error occurred"
      case google.maps.GeocoderStatus.INVALID_REQUEST:
        return "Invalid geocoding request"
      case google.maps.GeocoderStatus.OVER_QUERY_LIMIT:
        return "Geocoding quota exceeded"
      case google.maps.GeocoderStatus.REQUEST_DENIED:
        return "Geocoding request denied"
      case google.maps.GeocoderStatus.UNKNOWN_ERROR:
        return "Unknown geocoding error"
      case google.maps.GeocoderStatus.ZERO_RESULTS:
        return "No results found for this address"
      default:
        return `Unknown status: ${status}`
    }
  }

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
          <MapPin className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      {/* Route Information Bar */}
      {routeInfo && !compact && (
        <div className="bg-gray-50 border border-gray-200 rounded-t-lg p-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center text-sm text-gray-600">
              <Navigation className="h-4 w-4 mr-1 text-blue-600" />
              <span className="font-medium">{routeInfo.distance}</span>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Clock className="h-4 w-4 mr-1 text-green-600" />
              <span className="font-medium">{routeInfo.duration}</span>
            </div>
          </div>
          <div className="text-xs text-gray-500">
            {routeInfo.status === "fallback" ? "Straight-line distance" : "Driving distance"}
          </div>
        </div>
      )}
      
      {/* Map Container */}
      <div 
        ref={mapRef} 
        style={{ height: compact ? height : routeInfo ? `calc(${height} - 60px)` : height }}
        className={`w-full ${routeInfo ? 'rounded-b-lg' : 'rounded-lg'} overflow-hidden border border-gray-200`}
      />
      
      {/* Legend */}
      {!compact && (
      <div className="mt-2 flex items-center justify-center space-x-6 text-xs text-gray-600">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-green-500 rounded-full mr-2 border-2 border-white"></div>
          Pickup Location
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-blue-500 rounded-full mr-2 border-2 border-white"></div>
          Delivery Location
        </div>
        <div className="flex items-center">
          <div className="w-4 h-0.5 bg-blue-600 mr-2"></div>
          Straight-line Route
        </div>
      </div>
      )}

      {/* Disclaimer */}
      {!compact && (
      <div className="mt-2 text-center">
        <p className="text-xs text-gray-500">
          * Distance and time are estimates based on straight-line calculation. Actual driving route may vary.
        </p>
      </div>
      )}
    </div>
  )
}