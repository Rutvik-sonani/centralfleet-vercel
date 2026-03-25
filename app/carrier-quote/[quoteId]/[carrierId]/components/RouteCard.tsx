"use client"

import MapSection from "./MapSection"

type Props = {
  quoteId: string
  pickup: { cityState: string; linesHtml: string }
  delivery: { cityState: string; linesHtml: string }
  distanceText: string
  driveTimeText: string
  pickupAddressForMap: string
  deliveryAddressForMap: string
  onRouteInfo?: (info: { distance: string; duration: string; status: string }) => void
}

export default function RouteCard({
  quoteId,
  pickup,
  delivery,
  distanceText,
  driveTimeText,
  pickupAddressForMap,
  deliveryAddressForMap,
  onRouteInfo,
}: Props) {
  return (
    <div className="card" id="route-card">
      <div className="rte-stats">
        <div className="rstat">
          <svg
            width="15"
            height="15"
            className="ic"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <circle cx="12" cy="9" r="3" />
          </svg>
          <div>
            <div className="rstat-v">{distanceText}</div>
            <div className="rstat-l">Distance</div>
          </div>
        </div>
        <div className="rsep" />
        <div className="rstat">
          <svg
            width="15"
            height="15"
            className="ic"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          <div>
            <div className="rstat-v">{driveTimeText}</div>
            <div className="rstat-l">Drive Time</div>
          </div>
        </div>
        <div className="rsep" />
        <div className="rstat">
          <svg
            width="15"
            height="15"
            className="ic"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div>
            <div className="rstat-v">{quoteId}</div>
            <div className="rstat-l">Quote ID</div>
          </div>
        </div>
      </div>

      <div className="rte-addrs">
        <div className="addr">
          <span className="addr-lbl">
            <span className="adot adot-g" />
            Pickup
          </span>
          <div className="addr-city">{pickup.cityState}</div>
          <div className="addr-st" dangerouslySetInnerHTML={{ __html: pickup.linesHtml }} />
        </div>
        <div className="rte-arr">
          <div className="arr-line" />
        </div>
        <div className="addr r">
          <span className="addr-lbl">
            Delivery<span className="adot adot-d" />
          </span>
          <div className="addr-city">{delivery.cityState}</div>
          <div className="addr-st" dangerouslySetInnerHTML={{ __html: delivery.linesHtml }} />
        </div>
      </div>

      <MapSection
        pickupAddress={pickupAddressForMap}
        deliveryAddress={deliveryAddressForMap}
        onRouteInfo={onRouteInfo}
      />
    </div>
  )
}

