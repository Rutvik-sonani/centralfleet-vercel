"use client"

import "./carrier-quote.css"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Inter } from "next/font/google"

import CarrierQuoteHeader from "./components/CarrierQuoteHeader"
import QuoteSidebar from "./components/QuoteSidebar"
import RouteCard from "./components/RouteCard"
import VehicleCard from "./components/VehicleCard"
import QuoteModals from "./components/QuoteModals"
import QuoteFormSection from "./components/QuoteFormSection"

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] })

interface CarrierQuote {
  id: string
  pickupCity?: string
  deliveryCity?: string
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin: string
    type: string
    condition: string
    transportType: string
  }>
  coordinates?: {
    pickup: string
    delivery: string
  }
  route: {
    from: string
    to: string
    pickupCity: string
    deliveryCity: string
    pickupAddress: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryState: string
    deliveryZip: string
    distance?: string
  }
  requestDate: string
  validUntil?: string
  carrier: {
    id: string
    name: string
    email?: string
  }
}

type QuoteQueueItem = {
  id: string
  pickupCity?: string
  deliveryCity?: string
  validUntil?: string
  sentAt?: string
  responseReceivedAt?: string
  updatedAt?: string
  declineReason?: string
  vehicles: Array<{ year: string; make: string; model: string }>
  status?: "pending" | "completed" | "declined"
}

interface QuoteSubmission {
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

interface SubmittedSummary {
  baseRate: number
  fuelIncluded: boolean
  fuelSurcharge: number
  totalRate: number
  transitDays: string
  validUntil?: string
  notes?: string
  submittedAt: string
}

type MarketRate = {
  id: string
  type: string
  transport: string
  rate: number
  fuelPct: number
  fuelIncl: boolean
  src: string
  date: string
}

export default function CarrierQuotePage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const quoteId = params?.quoteId as string
  const carrierId = params?.carrierId as string

  const [activeQuoteId, setActiveQuoteId] = useState<string>(quoteId)
  const [quote, setQuote] = useState<CarrierQuote | null>(null)
  const [quotesQueue, setQuotesQueue] = useState<QuoteQueueItem[]>([])
  const [marketRates, setMarketRates] = useState<MarketRate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const hasLoadedOnceRef = useRef(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [showDeclineModal, setShowDeclineModal] = useState(false)
  const [showResendModal, setShowResendModal] = useState(false)
  const [vehiclesExpanded, setVehiclesExpanded] = useState(false)

  const [routeDistanceText, setRouteDistanceText] = useState<string>("…")
  const [routeDriveTimeText, setRouteDriveTimeText] = useState<string>("…")

  const handleRouteInfo = useCallback((info: { distance: string; duration: string; status: string }) => {
    setRouteDistanceText(info.distance)
    setRouteDriveTimeText(info.duration)
  }, [])

  const handleDecline = useCallback(
    async (reason: string | null) => {
      setIsLoading(true)
      setError(null)

      try {
        const declineRes = await fetch(`/api/carrier-quote/${activeQuoteId}/${carrierId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "decline", declineReason: reason }),
        })

        if (!declineRes.ok) {
          const data = await declineRes.json().catch(() => null)
          setError(data?.error || "Failed to decline quote request")
          return
        }

        // Refresh sidebar + main quote details.
        const refreshRes = await fetch(`/api/carrier-quote/${activeQuoteId}/${carrierId}`)
        if (!refreshRes.ok) {
          setError("Declined, but failed to refresh quote list")
          return
        }

        const data = await refreshRes.json()
        setQuote(data.quote)
        setQuotesQueue(Array.isArray(data.carrierRequests) ? data.carrierRequests : [data.quote])
        setMarketRates(Array.isArray(data.marketRates) ? data.marketRates : [])
        setIsSubmitted(data.alreadySubmitted || false)
        hasLoadedOnceRef.current = true
      } catch (err) {
        console.error("Decline quote request error:", err)
        setError("Failed to decline quote request")
      } finally {
        setIsLoading(false)
      }
    },
    [activeQuoteId, carrierId],
  )

  const handleReopen = useCallback(
    async () => {
      setIsLoading(true)
      setError(null)

      try {
        const reopenRes = await fetch(`/api/carrier-quote/${activeQuoteId}/${carrierId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reopen" }),
        })

        if (!reopenRes.ok) {
          const data = await reopenRes.json().catch(() => null)
          setError(data?.error || "Failed to reopen quote request")
          return
        }

        const refreshRes = await fetch(`/api/carrier-quote/${activeQuoteId}/${carrierId}`)
        if (!refreshRes.ok) {
          setError("Reopened, but failed to refresh quote list")
          return
        }

        const data = await refreshRes.json()
        setQuote(data.quote)
        setQuotesQueue(Array.isArray(data.carrierRequests) ? data.carrierRequests : [data.quote])
        setMarketRates(Array.isArray(data.marketRates) ? data.marketRates : [])
        setIsSubmitted(data.alreadySubmitted || false)
        hasLoadedOnceRef.current = true
      } catch (err) {
        console.error("Reopen quote request error:", err)
        setError("Failed to reopen quote request")
      } finally {
        setIsLoading(false)
      }
    },
    [activeQuoteId, carrierId],
  )

  const handleOpenQuote = useCallback(
    (nextQuoteId: string) => {
      setActiveQuoteId(nextQuoteId)
      router.replace(`/carrier-quote/${nextQuoteId}/${carrierId}`)
    },
    [carrierId, router],
  )

  const [submission, setSubmission] = useState<QuoteSubmission>({
    quoteAmount: "",
    includeFuelSurcharge: false,
    fuelSurchargePercent: "",
    validUntil: "",
    transitTime: "",
    notes: "",
  })

  const validateTransitTime = (value: string) => {
    const pattern = /^$|^\d*$|^\d*-$|^\d+-\d*$/
    return pattern.test(value)
  }

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(!hasLoadedOnceRef.current)
      try {
        const response = await fetch(`/api/carrier-quote/${activeQuoteId}/${carrierId}`)
        if (response.ok) {
          const data = await response.json()
          setQuote(data.quote)
          setQuotesQueue(Array.isArray(data.carrierRequests) ? data.carrierRequests : [data.quote])
          setMarketRates(Array.isArray(data.marketRates) ? data.marketRates : [])
          setIsSubmitted(data.alreadySubmitted || false)
          hasLoadedOnceRef.current = true
        } else if (response.status === 404) {
          setError("Quote not found or link has expired")
        } else {
          setError("Failed to load quote details")
        }
      } catch (err) {
        console.error("Failed to fetch quote:", err)
        setError("Failed to load quote details")
      } finally {
        setIsLoading(false)
      }
    }

    fetchQuote()
  }, [activeQuoteId, carrierId])

  useEffect(() => {
    if (!searchParams) return

    const mode = searchParams.get("mode") || ""
    const prefillAmount = searchParams.get("prefillAmount") || ""

    if (prefillAmount) {
      setSubmission((prev) => ({
        ...prev,
        quoteAmount: prev.quoteAmount ? prev.quoteAmount : prefillAmount,
        notes:
          mode === "confirm"
            ? prev.notes
              ? prev.notes
              : `Confirming availability at proposed rate of $${prefillAmount}.`
            : prev.notes,
      }))
    }

    if (mode === "update") {
      setSubmission((prev) => ({
        ...prev,
        quoteAmount: prev.quoteAmount && prefillAmount ? prev.quoteAmount : "",
      }))
    }
  }, [searchParams])

  useEffect(() => {
    setSubmission({
      quoteAmount: "",
      includeFuelSurcharge: false,
      fuelSurchargePercent: "",
      validUntil: "",
      transitTime: "",
      notes: "",
    })
    setVehiclesExpanded(false)
    setError(null)
    setMarketRates([])
    setSubmittedSummary(null)
  }, [activeQuoteId])

    const handleSubmit = async (payload: QuoteSubmission) => {
    if (!payload.quoteAmount || !payload.transitTime) {
      setError("Please fill in all required fields")
      return
    }

    if (isNaN(Number(payload.quoteAmount)) || Number(payload.quoteAmount) <= 0) {
      setError("Please enter a valid quote amount")
      return
    }

    if (!payload.includeFuelSurcharge) {
      const fuelValue = Number(payload.fuelSurchargePercent)
      if (payload.fuelSurchargePercent === "" || Number.isNaN(fuelValue) || fuelValue < 0) {
        setError("Please enter a valid fuel surcharge (%)")
        return
      }
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const baseRate = Number(payload.quoteAmount)
      const fuelSurchargePercent = payload.includeFuelSurcharge ? 0 : Number(payload.fuelSurchargePercent || 0)
      const totalRate = payload.includeFuelSurcharge
        ? Math.round(baseRate * 100) / 100
        : Math.round(baseRate * (1 + fuelSurchargePercent / 100) * 100) / 100

      const response = await fetch(`/api/carrier-quote/${quoteId}/${carrierId}`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          carrierAmount: totalRate,
          baseRate,
          totalRate,
          includeFuelSurcharge: payload.includeFuelSurcharge,
          fuelSurchargePercent,
          validUntil: payload.validUntil || null,
          transitTime: payload.transitTime,
          notes: payload.notes,
          multiRates: payload.multiRates,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        const submittedAt = new Date().toLocaleString("en-CA", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
        setSubmittedSummary({
          baseRate,
          fuelIncluded: payload.includeFuelSurcharge,
          fuelSurcharge: fuelSurchargePercent,
          totalRate,
          transitDays: payload.transitTime,
          validUntil: payload.validUntil || undefined,
          notes: payload.notes || undefined,
          submittedAt,
        })
        setIsSubmitted(true)
        setError(null)
      } else {
        setError(data.error || "Failed to submit quote")
      }
    } catch (err) {
      console.error("Error submitting quote:", err)
      setError("Failed to submit quote. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Main panel needs the full quote object (route addresses, coordinates, carrier, etc.).
  // The sidebar queue items are intentionally minimal.
  const activeQuote = quote

  const activeRequest = useMemo(
    () => quotesQueue.find((q) => q.id === activeQuoteId) ?? null,
    [quotesQueue, activeQuoteId],
  )

  const activeRequestStatus = activeRequest?.status ?? "pending"

  const formatEventTime = (iso?: string) => {
    if (!iso) return "—"
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return "—"
    return d.toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
  }

  const respondedCount = quotesQueue.filter((q) => q.status === "completed" || q.status === "declined").length
  const totalCount = Math.max(quotesQueue.length, 1)
  const pendingQuotes = useMemo(() => quotesQueue.filter((q) => q.status === "pending"), [quotesQueue])

  const pickupCityState = useMemo(() => {
    if (!activeQuote) return ""
    return `${activeQuote.route.pickupCity || activeQuote.pickupCity || ""}, ${activeQuote.route.pickupState || ""}`
      .replace(/^,\s*|,\s*$/g, "")
      .trim()
  }, [activeQuote])

  const deliveryCityState = useMemo(() => {
    if (!activeQuote) return ""
    return `${activeQuote.route.deliveryCity || activeQuote.deliveryCity || ""}, ${activeQuote.route.deliveryState || ""}`
      .replace(/^,\s*|,\s*$/g, "")
      .trim()
  }, [activeQuote])

  const pickupLinesHtml = useMemo(() => {
    if (!activeQuote) return ""
    const line1 = activeQuote.route.pickupAddress || ""
    const line2 = `${activeQuote.route.pickupCity || ""}, ${activeQuote.route.pickupState || ""}${
      activeQuote.route.pickupZip ? ` ${activeQuote.route.pickupZip}` : ""
    }`.trim()
    return `${line1}<br>${line2}`.trim()
  }, [activeQuote])

  const deliveryLinesHtml = useMemo(() => {
    if (!activeQuote) return ""
    const line1 = activeQuote.route.deliveryAddress || ""
    const line2 = `${activeQuote.route.deliveryCity || ""}, ${activeQuote.route.deliveryState || ""}${
      activeQuote.route.deliveryZip ? ` ${activeQuote.route.deliveryZip}` : ""
    }`.trim()
    return `${line1}<br>${line2}`.trim()
  }, [activeQuote])

  const pickupAddressForMap = useMemo(() => {
    if (!activeQuote) return ""
    return `${activeQuote.coordinates?.pickup || activeQuote.route.pickupAddress || ""}, ${activeQuote.route.pickupCity || ""}, ${
      activeQuote.route.pickupState || ""
    } ${activeQuote.route.pickupZip || ""}`
      .replace(/,\s*,/g, ",")
      .trim()
  }, [activeQuote])

  const deliveryAddressForMap = useMemo(() => {
    if (!activeQuote) return ""
    return `${activeQuote.coordinates?.delivery || activeQuote.route.deliveryAddress || ""}, ${activeQuote.route.deliveryCity || ""}, ${
      activeQuote.route.deliveryState || ""
    } ${activeQuote.route.deliveryZip || ""}`
      .replace(/,\s*,/g, ",")
      .trim()
  }, [activeQuote])

  if (!activeQuote) return null

  return (
    <div className={`${inter.className} cf-body`}>
      <CarrierQuoteHeader carrierName={activeQuote.carrier?.name || "Carrier"} responded={respondedCount} total={totalCount} />

      <div className="layout">
        <main className={`main ${isLoading ? "fading" : ""}`} id="main-col">
          {activeRequestStatus === "declined" ? (
            <>
              <div className="card">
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
                    <circle cx="12" cy="12" r="10" />
                    <path d="M15 9l-6 6M9 9l6 6" />
                  </svg>
                  <h2>Declined Request</h2>
                  <div className="ch-right">
                    <span className="badge bx" style={{ background: "var(--r50)", color: "var(--r700)" }}>
                      Declined
                    </span>
                  </div>
                </div>

                <div className="cb">
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--n700)", marginBottom: 12 }}>
                    {activeQuote.route.pickupCity} → {activeQuote.route.deliveryCity}
                  </div>

                  {activeRequest?.declineReason ? (
                    <div
                      style={{
                        background: "var(--r50)",
                        border: "1.5px solid var(--r200)",
                        borderRadius: "var(--r)",
                        padding: "10px 12px",
                        color: "var(--r700)",
                        fontSize: 13,
                        fontWeight: 600,
                        marginBottom: 14,
                      }}
                    >
                      Reason: {activeRequest.declineReason}
                    </div>
                  ) : null}

                  <p style={{ fontSize: 13, color: "var(--n600)", marginBottom: 16 }}>
                    Changed your mind? You can reopen this request and submit a quote.
                  </p>

                  <div className="form-actions">
                    <button type="button" className="btn-reopen" onClick={handleReopen}>
                      Reopen &amp; Submit Quote
                    </button>
                  </div>
                </div>
              </div>

              {/* Activity removed (matches current UI request). */}
            </>
          ) : (
            <>
              <RouteCard
                quoteId={activeQuote.id}
                pickup={{ cityState: pickupCityState, linesHtml: pickupLinesHtml }}
                delivery={{ cityState: deliveryCityState, linesHtml: deliveryLinesHtml }}
                distanceText={routeDistanceText}
                driveTimeText={routeDriveTimeText}
                pickupAddressForMap={pickupAddressForMap}
                deliveryAddressForMap={deliveryAddressForMap}
                onRouteInfo={handleRouteInfo}
              />

              <VehicleCard
                vehicles={activeQuote.vehicles}
                expanded={vehiclesExpanded}
                onToggleExpanded={() => setVehiclesExpanded((v) => !v)}
              />

              {!isSubmitted ? (
                <QuoteFormSection
                  deadlineText={activeQuote.validUntil}
                  submission={submission}
                  setSubmission={setSubmission}
                  validateTransitTime={validateTransitTime}
                  isSubmitting={isSubmitting}
                  onSubmit={handleSubmit}
                  onDecline={() => setShowDeclineModal(true)}
                  routeLabel={`${activeQuote.route.pickupCity} → ${activeQuote.route.deliveryCity}`}
                  marketRates={marketRates}
                  primaryVehicleType={activeQuote.vehicles?.[0]?.type}
                />
              ) : submittedSummary ? (
                <div className="card">
                  <div className="cb">
                    <div className="scs-banner">
                      <div className="scs-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </div>
                      <div>
                        <div className="scs-title">Quote submitted successfully</div>
                        <div className="scs-sub">Your response was sent to Central Fleet.</div>
                      </div>
                    </div>

                    <div className="scs-summary">
                      <div className="scs-summary-title">Submission Summary</div>
                      <div className="scs-row">
                        <span className="scs-row-l">Base Rate</span>
                        <span className="scs-row-v">${submittedSummary.baseRate.toLocaleString()}</span>
                      </div>
                      <div className="scs-row">
                        <span className="scs-row-l">Fuel</span>
                        <span className="scs-row-v">{submittedSummary.fuelIncluded ? "Included in rate" : `${submittedSummary.fuelSurcharge}%`}</span>
                      </div>
                      <div className="scs-row">
                        <span className="scs-row-l">Total (est.)</span>
                        <span className="scs-row-v">${submittedSummary.totalRate.toLocaleString()}</span>
                      </div>
                      <div className="scs-row">
                        <span className="scs-row-l">Transit Time</span>
                        <span className="scs-row-v">{submittedSummary.transitDays} days</span>
                      </div>
                      {submittedSummary.validUntil && (
                        <div className="scs-row">
                          <span className="scs-row-l">Valid Until</span>
                          <span className="scs-row-v">{submittedSummary.validUntil}</span>
                        </div>
                      )}
                      {submittedSummary.notes && (
                        <div className="scs-row">
                          <span className="scs-row-l">Notes</span>
                          <span className="scs-row-v">{submittedSummary.notes}</span>
                        </div>
                      )}
                      <div className="scs-ts">Submitted {submittedSummary.submittedAt}</div>
                    </div>

                    <div className="scs-actions">
                      <button className="btn-outline" onClick={() => setIsSubmitted(false)}>
                        View Quote
                      </button>
                      <button
                        className="btn-outline"
                        onClick={() => {
                          const nextPending = pendingQuotes.find((q) => q.id !== activeQuoteId) || pendingQuotes[0]
                          if (nextPending) handleOpenQuote(nextPending.id)
                        }}
                      >
                        All Pending Quotes
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {error && <div style={{ fontSize: 12.5, color: "var(--r700)" }}>{error}</div>}
            </>
          )}
        </main>

        <QuoteSidebar
          carrierName={activeQuote.carrier?.name || "Carrier"}
          quotes={quotesQueue}
          activeQuoteId={activeQuoteId}
          onOpenQuote={handleOpenQuote}
        />
      </div>

      <footer className="footer">
        <p>
          Central Fleet Transportation Services &nbsp;·&nbsp;{" "}
          <a href="mailto:orders@centralfleet.ca">orders@centralfleet.ca</a>
        </p>
      </footer>

      <QuoteModals
        openDecline={showDeclineModal}
        onCloseDecline={() => setShowDeclineModal(false)}
        onConfirmDecline={handleDecline}
        openResend={showResendModal}
        onCloseResend={() => setShowResendModal(false)}
        onConfirmResend={() => {}}
        carrierEmailDefault={activeQuote.carrier?.email}
      />
    </div>
  )
}