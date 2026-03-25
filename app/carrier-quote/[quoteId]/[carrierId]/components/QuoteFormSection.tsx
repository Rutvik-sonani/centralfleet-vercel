"use client"

import { useEffect, useMemo, useState } from "react"

type QuoteSubmission = {
  quoteAmount: string
  includeFuelSurcharge: boolean
  fuelSurchargePercent: string
  transitTime: string
  notes: string
  multiRates?: Array<{
    vehicleType: string
    baseRate: string
    fuelIncl: boolean
    fuelPct: string
  }>
}

type Props = {
  deadlineText?: string
  submission: QuoteSubmission
  setSubmission: React.Dispatch<React.SetStateAction<QuoteSubmission>>
  validateTransitTime: (value: string) => boolean
  isSubmitting: boolean
  onSubmit: (payload: QuoteSubmission) => void
  onDecline: () => void
  routeLabel: string
  primaryVehicleType?: string
  marketRates?: Array<{
    id: string
    type: string
    transport: string
    rate: number
    fuelPct: number
    fuelIncl: boolean
    src: string
    date: string
  }>
}

function fmtLong(dateStr?: string) {
  if (!dateStr) return ""
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString("en-CA", { month: "long", day: "numeric", year: "numeric" })
}

export default function QuoteFormSection({
  deadlineText,
  submission,
  setSubmission,
  validateTransitTime,
  isSubmitting,
  onSubmit,
  onDecline,
  routeLabel,
  primaryVehicleType,
  marketRates = [],
}: Props) {
  const [tab, setTab] = useState<"quote" | "rates">("quote")
  const [rateMode, setRateMode] = useState<"single" | "multi">("single")
  const [localRates, setLocalRates] = useState(marketRates)

  type VehicleTypeKey = "Sedan" | "SUV" | "Pickup"
  const vehicleTypeKeys: VehicleTypeKey[] = ["Sedan", "SUV", "Pickup"]

  const normalizeVehicleType = (raw?: string | null): VehicleTypeKey => {
    const v = (raw || "").toLowerCase()
    if (v.includes("sedan")) return "Sedan"
    if (v.includes("suv")) return "SUV"
    if (v.includes("pick")) return "Pickup"
    return "Sedan"
  }

  type MultiRow = { baseRate: string; fuelIncl: boolean; fuelPct: string }
  const [multiRows, setMultiRows] = useState<Record<VehicleTypeKey, MultiRow>>({
    Sedan: { baseRate: "", fuelIncl: false, fuelPct: "" },
    SUV: { baseRate: "", fuelIncl: false, fuelPct: "" },
    Pickup: { baseRate: "", fuelIncl: false, fuelPct: "" },
  })

  // Prefill multi-row pricing from marketRates when available.
  useEffect(() => {
    if (!marketRates || marketRates.length === 0) return
    setMultiRows((prev) => {
      const next = { ...prev }
      for (const key of vehicleTypeKeys) {
        const m = marketRates.find((x) => x.type === key)
        if (!m) continue
        next[key] = {
          baseRate: String(m.rate ?? ""),
          fuelIncl: Boolean(m.fuelIncl),
          fuelPct: String(m.fuelPct ?? ""),
        }
      }
      return next
    })
  }, [marketRates])

  useEffect(() => {
    setLocalRates(marketRates)
  }, [marketRates])

  const deadlineLong = fmtLong(deadlineText)
  const bannerText = useMemo(() => {
    if (!deadlineLong) return null
    return (
      <span className="dl-txt">
        Response required by <strong>{deadlineLong}</strong>
      </span>
    )
  }, [deadlineLong])

  return (
    <div className="card">
      <div className="form-tabs">
        <button type="button" className={`ftab ${tab === "quote" ? "active" : ""}`} onClick={() => setTab("quote")}>
          Submit Quote
        </button>
        <button type="button" className={`ftab ${tab === "rates" ? "active" : ""}`} onClick={() => setTab("rates")}>
          Market Rates
        </button>
      </div>

      {/* TAB: Quote Form */}
      <div className={`fpanel ${tab === "quote" ? "active" : ""}`} id="tab-quote">
        <div className="cb">
          {bannerText && (
            <div className="dl-banner">
              <svg width="14" height="14" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              {bannerText}
            </div>
          )}

          <p className="slbl">Pricing Structure</p>
          <div className="rtoggle">
            <button
              type="button"
              className={`rtbtn ${rateMode === "single" ? "active" : ""}`}
              id="rt-single"
              onClick={() => setRateMode("single")}
            >
              Single Rate
            </button>
            <button
              type="button"
              className={`rtbtn ${rateMode === "multi" ? "active" : ""}`}
              id="rt-multi"
              onClick={() => setRateMode("multi")}
            >
              By Vehicle Type
            </button>
          </div>

          {/* Single rate */}
          <div className={`panel ${rateMode === "single" ? "active" : ""}`} id="p-single">
            <div className="two-col" style={{ alignItems: "end" as any }}>
              <div className="igrp">
                <label className="ilbl" htmlFor="base-rate">
                  Base Rate <span className="rdot" />
                </label>
                <div className="iwrap">
                  <span className="ipre">$</span>
                  <input
                    type="number"
                    id="base-rate"
                    className="pl"
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    value={submission.quoteAmount}
                    onChange={(e) => setSubmission({ ...submission, quoteAmount: e.target.value })}
                  />
                </div>
              </div>

              <div className={`igrp fuel-fld ${submission.includeFuelSurcharge ? "hide" : ""}`} id="fuel-fld">
                <label className="ilbl" htmlFor="fuel-s">
                  Fuel Surcharge
                </label>
                <div className="iwrap">
                  <input
                    type="number"
                    id="fuel-s"
                    className="pr"
                    placeholder="0"
                    step="0.1"
                    min="0"
                    max="100"
                    value={submission.fuelSurchargePercent}
                    onChange={(e) => setSubmission({ ...submission, fuelSurchargePercent: e.target.value })}
                  />
                  <span className="isuf">%</span>
                </div>
              </div>
            </div>

            <label className="fuel-row" htmlFor="fuel-incl">
              <input
                type="checkbox"
                id="fuel-incl"
                checked={submission.includeFuelSurcharge}
                onChange={(e) =>
                  setSubmission({
                    ...submission,
                    includeFuelSurcharge: e.target.checked,
                    fuelSurchargePercent: e.target.checked ? "" : submission.fuelSurchargePercent,
                  })
                }
              />
              <span>Fuel included — no separate surcharge</span>
            </label>
          </div>

          {/* Multi rate */}
          <div className={`panel ${rateMode === "multi" ? "active" : ""}`} id="p-multi">
            <div className="rtable-wrap">
              <table className="rtable">
                <thead>
                  <tr>
                    <th>Vehicle Type</th>
                    <th>Base Rate</th>
                    <th className="ctr">Fuel Incl.</th>
                    <th>Fuel %</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicleTypeKeys.map((t) => (
                    <tr key={t}>
                      <td>
                        <div className="vtc">
                          <svg width="14" height="14" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="1" y="3" width="15" height="13" rx="1" />
                            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                            <circle cx="5.5" cy="18.5" r="2.5" />
                            <circle cx="18.5" cy="18.5" r="2.5" />
                          </svg>
                          <span className="vtn">{t}</span>
                        </div>
                      </td>
                      <td>
                        <div className="tw">
                          <span className="tp">$</span>
                          <input
                            type="number"
                            className="tr"
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            value={multiRows[t].baseRate}
                            onChange={(e) =>
                              setMultiRows((prev) => ({
                                ...prev,
                                [t]: { ...prev[t], baseRate: e.target.value },
                              }))
                            }
                          />
                        </div>
                      </td>
                      <td className="chk-ctr">
                        <input
                          type="checkbox"
                          checked={multiRows[t].fuelIncl}
                          onChange={(e) =>
                            setMultiRows((prev) => ({
                              ...prev,
                              [t]: { ...prev[t], fuelIncl: e.target.checked },
                            }))
                          }
                        />
                      </td>
                      <td className="pct">
                        <div className="tw">
                          <input
                            type="number"
                            className="tf"
                            placeholder="0"
                            step="0.1"
                            min="0"
                            max="100"
                            value={multiRows[t].fuelPct}
                            disabled={multiRows[t].fuelIncl}
                            onChange={(e) =>
                              setMultiRows((prev) => ({
                                ...prev,
                                [t]: { ...prev[t], fuelPct: e.target.value },
                              }))
                            }
                          />
                          <span className="ts">%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="div" />

          <div className="igrp">
            <label className="ilbl" htmlFor="transit">
              Transit Time <span className="rdot" />
            </label>
            <div className="iwrap" style={{ maxWidth: 160 }}>
              <input
                type="text"
                id="transit"
                className="pr"
                placeholder="e.g., 2-3"
                value={submission.transitTime}
                onChange={(e) => {
                  const v = e.target.value
                  if (validateTransitTime(v)) setSubmission({ ...submission, transitTime: v })
                }}
              />
              <span className="isuf" style={{ right: 10 }}>
                days
              </span>
            </div>
            <span className="ihint">Business days to complete delivery</span>
          </div>

          <div className="igrp" style={{ marginTop: 15 }}>
            <label className="ilbl" htmlFor="notes">
              Notes{" "}
              <span style={{ fontWeight: 400, color: "var(--n400)", fontSize: 11 }}>(optional)</span>
            </label>
            <textarea
              id="notes"
              placeholder="Special conditions, equipment, or terms…"
              value={submission.notes}
              onChange={(e) => setSubmission({ ...submission, notes: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-submit"
              onClick={() => {
                if (rateMode === "single") {
                  onSubmit(submission)
                  return
                }

                const selectedType = normalizeVehicleType(primaryVehicleType)
                const row = multiRows[selectedType]

                const multiRates = vehicleTypeKeys.map((t) => ({
                  vehicleType: t,
                  baseRate: multiRows[t].baseRate,
                  fuelIncl: multiRows[t].fuelIncl,
                  fuelPct: multiRows[t].fuelPct,
                }))

                const payload: QuoteSubmission = {
                  ...submission,
                  quoteAmount: row.baseRate,
                  includeFuelSurcharge: row.fuelIncl,
                  fuelSurchargePercent: row.fuelIncl ? "" : row.fuelPct,
                  multiRates,
                }

                onSubmit(payload)
              }}
              disabled={isSubmitting}
            >
              <svg width="17" height="17" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Submit Quote
            </button>
            <button type="button" className="btn-decline-link" onClick={onDecline}>
              <svg width="13" height="13" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M15 9l-6 6M9 9l6 6" />
              </svg>
              Can't fulfill this request? Decline
            </button>
          </div>
        </div>
      </div>

      {/* TAB: Market Rates */}
      <div className={`fpanel ${tab === "rates" ? "active" : ""}`} id="tab-rates">
        <div className="cb">
          <div className="mr-header">
            <div className="mr-header-l">
              Reference rates for <strong>{routeLabel}</strong>
            </div>
          </div>
          <div className="mr-list">
            {localRates.length === 0 ? (
              <div className="mr-empty">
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
                  <line x1="8" y1="6" x2="21" y2="6" />
                  <line x1="8" y1="12" x2="21" y2="12" />
                  <line x1="8" y1="18" x2="21" y2="18" />
                  <circle cx="3" cy="6" r=".5" fill="currentColor" />
                  <circle cx="3" cy="12" r=".5" fill="currentColor" />
                  <circle cx="3" cy="18" r=".5" fill="currentColor" />
                </svg>
                <br />
                No rate references
              </div>
            ) : (
              localRates.map((r) => (
                <div className="mr-card" key={r.id}>
                  <div className="mr-info">
                    <div className="mr-route">{routeLabel}</div>
                    <div className="mr-meta">
                      {r.type} · {r.transport} · {r.src} · {r.date}
                    </div>
                  </div>

                  <div className="mr-price">
                    ${Math.round(r.rate)}
                    {r.fuelIncl ? (
                      <span style={{ fontSize: 10, fontWeight: 500, color: "#6b7280" }}> incl. fuel</span>
                    ) : (
                      <span style={{ fontSize: 10, fontWeight: 500, color: "#6b7280" }}> +{Math.round(r.fuelPct)}% fuel</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="mr-del"
                    title="Remove rate"
                    onClick={() => setLocalRates((prev) => prev.filter((x) => x.id !== r.id))}
                  >
                    <svg
                      width="13"
                      height="13"
                      className="ic"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

