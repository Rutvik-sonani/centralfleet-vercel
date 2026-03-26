"use client"

import { useEffect, useMemo, useState } from "react"

type QuoteSubmission = {
  quoteAmount: string
  includeFuelSurcharge: boolean
  fuelSurchargePercent: string
  validUntil?: string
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
  const [rateMode, setRateMode] = useState<"single" | "multi">("single")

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
      <div className="fpanel active" id="tab-quote">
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

            {!submission.includeFuelSurcharge && (
              <div className="igrp" style={{ marginTop: 12 }}>
                <label className="ilbl" htmlFor="fuel-s-row">
                  Fuel Surcharge
                </label>
                <div className="iwrap">
                  <input
                    type="number"
                    id="fuel-s-row"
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
            )}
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

          <div className="two-col" style={{ alignItems: "start" as any, marginTop: 15 }}>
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
            <div className="igrp">
              <label className="ilbl" htmlFor="valid-until">
                Valid Until
              </label>
              <div className="iwrap" style={{ maxWidth: 220 }}>
                <input
                  type="date"
                  id="valid-until"
                  className="pr"
                  value={submission.validUntil || ""}
                  onChange={(e) => setSubmission({ ...submission, validUntil: e.target.value })}
                />
              </div>
            </div>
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

          <div className="form-actions" style={{ flexDirection: 'row' }}>
            <button
              type="button"
              className="btn-submit"
              style={{ flex: 1 }}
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
              {isSubmitting ? (
                <>
                  <svg width="17" height="17" className="ic spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" opacity="0.35" />
                    <path d="M21 12a9 9 0 0 1-9 9" />
                  </svg>
                  Submitting...
                </>
              ) : (
                <>
                  <svg width="17" height="17" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Submit Quote
                </>
              )}
            </button>
            <button type="button" className="btn-danger" style={{ flex: 1, justifyContent: 'center' }} onClick={onDecline}>
              <svg width="13" height="13" className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M15 9l-6 6M9 9l6 6" />
              </svg>
              Can't fulfill this request? Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

