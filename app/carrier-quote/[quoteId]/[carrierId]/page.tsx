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
  vehicles: Array<{ year: string; make: string; model: string }>
  status?: "pending" | "completed" | "declined"
}

interface QuoteSubmission {
  quoteAmount: string
  includeFuelSurcharge: boolean
  fuelSurchargePercent: string
  transitTime: string
  notes: string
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
      transitTime: "",
      notes: "",
    })
    setVehiclesExpanded(false)
    setError(null)
    setMarketRates([])
  }, [activeQuoteId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!submission.quoteAmount || !submission.transitTime) {
      setError("Please fill in all required fields")
      return
    }

    if (isNaN(Number(submission.quoteAmount)) || Number(submission.quoteAmount) <= 0) {
      setError("Please enter a valid quote amount")
      return
    }

    if (!submission.includeFuelSurcharge) {
      const fuelValue = Number(submission.fuelSurchargePercent)
      if (submission.fuelSurchargePercent === "" || Number.isNaN(fuelValue) || fuelValue < 0) {
        setError("Please enter a valid fuel surcharge (%)")
        return
      }
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const baseRate = Number(submission.quoteAmount)
      const fuelSurchargePercent = submission.includeFuelSurcharge ? 0 : Number(submission.fuelSurchargePercent || 0)
      const totalRate = submission.includeFuelSurcharge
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
          includeFuelSurcharge: submission.includeFuelSurcharge,
          fuelSurchargePercent,
          transitTime: submission.transitTime,
          notes: submission.notes,
        }),
      })

      const data = await response.json()

      if (response.ok) {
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

  const respondedCount = quotesQueue.filter((q) => q.status === "completed" || q.status === "declined").length
  const totalCount = Math.max(quotesQueue.length, 1)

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
          />

          {error && <div style={{ fontSize: 12.5, color: "var(--r700)" }}>{error}</div>}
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
        onConfirmDecline={() => {}}
        openResend={showResendModal}
        onCloseResend={() => setShowResendModal(false)}
        onConfirmResend={() => {}}
        carrierEmailDefault={activeQuote.carrier?.email}
      />
    </div>
  )
}