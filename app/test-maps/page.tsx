"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import GoogleMapsAutocomplete from "@/components/ui/google-maps-autocomplete-new"
import GoogleMapsRoute from "@/components/ui/google-maps-route"

export default function TestMapsPage() {
  const [pickupAddress, setPickupAddress] = useState("123 William St, New York")
  const [deliveryAddress, setDeliveryAddress] = useState("233 Broadway, New York")
  const [showRoute, setShowRoute] = useState(true)

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Google Maps API Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Test Autocomplete */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GoogleMapsAutocomplete
                id="test-pickup"
                label="Test Pickup Address"
                placeholder="Enter pickup address..."
                value={pickupAddress}
                onChange={(value) => setPickupAddress(value)}
                required={true}
              />
              
              <GoogleMapsAutocomplete
                id="test-delivery"
                label="Test Delivery Address"
                placeholder="Enter delivery address..."
                value={deliveryAddress}
                onChange={(value) => setDeliveryAddress(value)}
                required={true}
              />
            </div>

            <div className="flex items-center space-x-4">
              <Button 
                onClick={() => setShowRoute(!showRoute)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {showRoute ? 'Hide Route' : 'Show Route'}
              </Button>
              
              <Button 
                onClick={() => {
                  setPickupAddress("123 Main St, Toronto, ON, Canada")
                  setDeliveryAddress("456 Oak Ave, Vancouver, BC, Canada")
                  setShowRoute(true)
                }}
                variant="outline"
              >
                Test Complete Addresses
              </Button>
              
              <Button 
                onClick={() => {
                  setPickupAddress("123 William St, New York")
                  setDeliveryAddress("233 Broadway, New York")
                  setShowRoute(true)
                }}
                variant="outline"
                className="bg-red-50 text-red-700 hover:bg-red-100"
              >
                Test Problematic Addresses
              </Button>
            </div>

            {/* Address Enhancement Preview */}
            {pickupAddress && deliveryAddress && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium mb-2">📍 Address Enhancement Test:</h4>
                <div className="space-y-2 text-sm">
                  <p><strong>Original Pickup:</strong> "{pickupAddress}"</p>
                  <p><strong>Original Delivery:</strong> "{deliveryAddress}"</p>
                  <p className="text-blue-600">
                    ℹ️ Check browser console for enhancement logs (lines starting with 📍)
                  </p>
                </div>
              </div>
            )}

            {/* Test Route */}
            {showRoute && pickupAddress && deliveryAddress && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-4">Route Visualization Test</h3>
                <GoogleMapsRoute
                  pickupAddress={pickupAddress}
                  deliveryAddress={deliveryAddress}
                  height="500px"
                  className="w-full"
                />
              </div>
            )}

            {/* API Key Check */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium mb-2">API Configuration Status:</h4>
              <p className="text-sm text-gray-600">
                API Key: {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? '✅ Configured' : '❌ Missing'}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Required APIs: Places API, Maps JavaScript API, Geocoding API
              </p>
              <p className="text-sm text-gray-500 mt-1">
                ℹ️ Using straight-line distance calculation (no Directions API required)
              </p>
              <p className="text-sm text-blue-600 mt-1">
                ✅ Using shared Google Maps loader to prevent conflicts
              </p>
              <p className="text-sm text-green-600 mt-1">
                🔧 Enhanced address geocoding for incomplete addresses
              </p>
              <p className="text-sm text-orange-600 mt-1">
                🧪 Testing with problematic addresses: "123 William St, New York" & "233 Broadway, New York"
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}