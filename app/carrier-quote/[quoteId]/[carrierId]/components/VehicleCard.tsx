"use client"

import { useMemo } from "react"

type Vehicle = {
  id: string
  year: string
  make: string
  model: string
  type?: string
  vin?: string
  condition: string
  transportType: string
}

type Props = {
  vehicles: Vehicle[]
  expanded: boolean
  onToggleExpanded: () => void
}

export default function VehicleCard({ vehicles, expanded, onToggleExpanded }: Props) {
  const first = vehicles[0]
  const count = vehicles.length

  const title = useMemo(() => {
    const plural = count !== 1
    return `Vehicle${plural ? "s" : ""} — ${count} Unit${plural ? "s" : ""}`
  }, [count])

  if (!first) return null

  const firstName = `${first.year} ${first.make} ${first.model}`.trim()
  const transportLabel = first.transportType ? `${first.transportType} Transport` : "Transport"

  return (
    <div className="card" id="vehicle-card">
      <div className="ch">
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
          <rect x="1" y="3" width="15" height="13" rx="1" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
        <h2>{title}</h2>
      </div>

      <div className="cb" id="vehicle-card-body">
        <div className="veh-row">
          <div className="veh-icon">
            <svg
              width="22"
              height="22"
              className="ic"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="1" y="3" width="15" height="13" rx="1" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
          </div>

          <div className="veh-meta">
            <div className="veh-name">{firstName}</div>
            <div className="veh-vin">VIN: {first.vin || "—"}</div>
            <div className="badge-row">
              <span className="badge bt">{first.type || "Vehicle"}</span>
              <span className="badge bc">{first.condition}</span>
              <span className="badge bx">{transportLabel}</span>
            </div>
          </div>
        </div>

        {count > 1 && (
          <div className="veh-extra">
            <button type="button" className="veh-more-btn" onClick={onToggleExpanded}>
              <svg
                width="13"
                height="13"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transform: expanded ? "rotate(180deg)" : undefined }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              {expanded ? "Hide additional vehicles" : `+${count - 1} more vehicle${count - 1 > 1 ? "s" : ""}`}
            </button>

            {expanded && (
              <div className="veh-list">
                {vehicles.slice(1).map((v) => {
                  const nm = `${v.year} ${v.make} ${v.model}`.trim()
                  const sub = `VIN: ${v.vin || "—"} \u00A0\u00B7\u00A0 ${v.type || "Vehicle"} \u00A0\u00B7\u00A0 ${v.transportType || ""}`.trim()
                  return (
                    <div key={v.id} className="veh-item">
                      <div className="veh-icon" style={{ width: 36, height: 36 }}>
                        <svg
                          width="18"
                          height="18"
                          className="ic"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="1" y="3" width="15" height="13" rx="1" />
                          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                          <circle cx="5.5" cy="18.5" r="2.5" />
                          <circle cx="18.5" cy="18.5" r="2.5" />
                        </svg>
                      </div>
                      <div className="veh-item-info">
                        <div className="veh-item-name">{nm}</div>
                        <div className="veh-item-vin">{sub}</div>
                      </div>
                      <div className="badge-row">
                        <span className="badge bt" style={{ fontSize: "9.5px" }}>
                          {v.type || "Vehicle"}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

