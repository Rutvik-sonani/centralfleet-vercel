"use client"

import { useState } from "react"
import GoogleMapsRoute from "@/components/ui/google-maps-route"

export default function DebugQuotePage() {
  const [pickupAddress] = useState("123 William St, New York")
  const [deliveryAddress] = useState("233 Broadway, New York")

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Debug Quote Addresses</h1>
        
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h2 className="font-semibold mb-2">🔍 Address Debug Info:</h2>
          <div className="space-y-1 text-sm">
            <p><strong>Pickup Address:</strong> "{pickupAddress}"</p>
            <p><strong>Delivery Address:</strong> "{deliveryAddress}"</p>
            <p><strong>Pickup Type:</strong> {typeof pickupAddress}</p>
            <p><strong>Delivery Type:</strong> {typeof deliveryAddress}</p>
            <p><strong>Pickup Length:</strong> {pickupAddress.length}</p>
            <p><strong>Delivery Length:</strong> {deliveryAddress.length}</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h2 className="font-semibold mb-2">📍 Expected Enhancement:</h2>
          <div className="space-y-1 text-sm">
            <p><strong>Expected Pickup:</strong> "123 William St, New York, NY, USA"</p>
            <p><strong>Expected Delivery:</strong> "233 Broadway, New York, NY, USA"</p>
            <p className="text-blue-600 mt-2">Check browser console for enhancement logs</p>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Google Maps Route Test</h2>
          <GoogleMapsRoute
            pickupAddress={pickupAddress}
            deliveryAddress={deliveryAddress}
            height="500px"
            className="w-full"
          />
        </div>
      </div>
    </div>
  )
}