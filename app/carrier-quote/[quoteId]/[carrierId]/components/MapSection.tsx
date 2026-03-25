"use client"

import GoogleMapsRoute from "@/components/ui/google-maps-route"

type Props = {
  pickupAddress: string
  deliveryAddress: string
  onRouteInfo?: (info: { distance: string; duration: string; status: string }) => void
}

export default function MapSection({ pickupAddress, deliveryAddress, onRouteInfo }: Props) {
  return (
    <div className="map-wrap">
      <GoogleMapsRoute
        pickupAddress={pickupAddress}
        deliveryAddress={deliveryAddress}
        height="185px"
        compact
        onRouteInfo={onRouteInfo}
      />
      <div className="map-note">Driving route</div>
    </div>
  )
}

