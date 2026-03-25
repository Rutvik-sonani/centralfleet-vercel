"use client"

import GoogleMapsRoute from "@/components/ui/google-maps-route"

type Props = {
  pickupAddress: string
  deliveryAddress: string
}

export default function MapSection({ pickupAddress, deliveryAddress }: Props) {
  return (
    <div className="map-wrap">
      <GoogleMapsRoute pickupAddress={pickupAddress} deliveryAddress={deliveryAddress} height="185px" />
      <div className="map-note">Driving route</div>
    </div>
  )
}

