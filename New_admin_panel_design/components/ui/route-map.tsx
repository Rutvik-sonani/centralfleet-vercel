"use client"

import { useState, useEffect } from "react"
import { Navigation } from "lucide-react"

interface RouteMapProps {
  pickup: {
    address: string
    city: string
  }
  delivery: {
    address: string
    city: string
  }
  className?: string
}

// Mock coordinates for Canadian cities (in a real app, you'd use geocoding)
const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  "Halifax, NS": { lat: 44.6488, lng: -63.5752 },
  "Toronto, ON": { lat: 43.6532, lng: -79.3832 },
  "Montreal, QC": { lat: 45.5017, lng: -73.5673 },
  "Vancouver, BC": { lat: 49.2827, lng: -123.1207 },
  "Calgary, AB": { lat: 51.0447, lng: -114.0719 },
  "Ottawa, ON": { lat: 45.4215, lng: -75.6972 },
  "Edmonton, AB": { lat: 53.5461, lng: -113.4938 },
  "Winnipeg, MB": { lat: 49.8951, lng: -97.1384 },
  "Quebec City, QC": { lat: 46.8139, lng: -71.208 },
  "Saskatoon, SK": { lat: 52.1332, lng: -106.67 },
}

function getCoordinatesFromAddress(address: string) {
  // Extract city from address or use the full address as fallback
  const cityMatch = address.match(/([\w\s]+),\s*([A-Z]{2})/i)
  if (cityMatch) {
    const cityKey = `${cityMatch[1].trim()}, ${cityMatch[2].toUpperCase()}`
    return cityCoordinates[cityKey] || cityCoordinates["Toronto, ON"] // fallback
  }
  return cityCoordinates["Toronto, ON"] // default fallback
}

export default function RouteMap({ pickup, delivery, className = "" }: RouteMapProps) {
  const [mapLoaded, setMapLoaded] = useState(false)

  const pickupCoords = getCoordinatesFromAddress(pickup.address)
  const deliveryCoords = getCoordinatesFromAddress(delivery.address)

  // Calculate map bounds and center
  const minLat = Math.min(pickupCoords.lat, deliveryCoords.lat)
  const maxLat = Math.max(pickupCoords.lat, deliveryCoords.lat)
  const minLng = Math.min(pickupCoords.lng, deliveryCoords.lng)
  const maxLng = Math.max(pickupCoords.lng, deliveryCoords.lng)

  const centerLat = (minLat + maxLat) / 2
  const centerLng = (minLng + maxLng) / 2

  // Calculate distance for zoom level estimation
  const distance = Math.sqrt(Math.pow(maxLat - minLat, 2) + Math.pow(maxLng - minLng, 2))

  useEffect(() => {
    // Simulate map loading
    const timer = setTimeout(() => setMapLoaded(true), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Convert coordinates to SVG positions (simplified projection)
  const svgWidth = 400
  const svgHeight = 300
  const padding = 40

  const latRange = maxLat - minLat || 1
  const lngRange = maxLng - minLng || 1

  const pickupX = padding + ((pickupCoords.lng - minLng) / lngRange) * (svgWidth - 2 * padding)
  const pickupY = padding + ((maxLat - pickupCoords.lat) / latRange) * (svgHeight - 2 * padding)
  const deliveryX = padding + ((deliveryCoords.lng - minLng) / lngRange) * (svgWidth - 2 * padding)
  const deliveryY = padding + ((maxLat - deliveryCoords.lat) / latRange) * (svgHeight - 2 * padding)

  if (!mapLoaded) {
    return (
      <div
        className={`bg-gray-100 rounded-lg flex items-center justify-center ${className}`}
        style={{ height: "300px" }}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">Loading map...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-gray-50 rounded-lg border overflow-hidden ${className}`}>
      <div className="relative">
        <svg
          width="100%"
          height="300"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="bg-gradient-to-br from-blue-50 to-green-50"
        >
          {/* Background grid */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e5e7eb" strokeWidth="0.5" opacity="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Route line */}
          <line
            x1={pickupX}
            y1={pickupY}
            x2={deliveryX}
            y2={deliveryY}
            stroke="#3b82f6"
            strokeWidth="3"
            strokeDasharray="5,5"
            opacity="0.7"
          />

          {/* Pickup marker */}
          <g>
            <circle cx={pickupX} cy={pickupY} r="12" fill="#10b981" stroke="white" strokeWidth="3" />
            <text x={pickupX} y={pickupY + 25} textAnchor="middle" className="text-xs font-medium fill-gray-700">
              Pickup
            </text>
          </g>

          {/* Delivery marker */}
          <g>
            <circle cx={deliveryX} cy={deliveryY} r="12" fill="#3b82f6" stroke="white" strokeWidth="3" />
            <text x={deliveryX} y={deliveryY + 25} textAnchor="middle" className="text-xs font-medium fill-gray-700">
              Delivery
            </text>
          </g>

          {/* Direction arrow */}
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
            </marker>
          </defs>
          <line
            x1={pickupX + (deliveryX - pickupX) * 0.4}
            y1={pickupY + (deliveryY - pickupY) * 0.4}
            x2={pickupX + (deliveryX - pickupX) * 0.6}
            y2={pickupY + (deliveryY - pickupY) * 0.6}
            stroke="#3b82f6"
            strokeWidth="2"
            markerEnd="url(#arrowhead)"
          />
        </svg>

        {/* Map controls overlay */}
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-sm border p-2">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Navigation className="h-3 w-3" />
            <span>Route Overview</span>
          </div>
        </div>
      </div>

      {/* Map legend */}
      <div className="bg-white border-t p-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-gray-600">Pickup: {pickup.city}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-gray-600">Delivery: {delivery.city}</span>
            </div>
          </div>
          <div className="text-gray-500">Est. Distance: {Math.round(distance * 100)}km</div>
        </div>
      </div>
    </div>
  )
}
