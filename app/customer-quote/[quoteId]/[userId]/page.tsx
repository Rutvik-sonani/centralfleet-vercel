"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { CheckCircle, Loader2, MapPin, Truck, XCircle } from "lucide-react"

type PublicQuote = {
  id: string
  status: string
  customerName: string
  vehicles: Array<{ year: string; make: string; model: string }>
  route: {
    from: string
    to: string
    pickupAddress: string
    deliveryAddress: string
  }
  pricing: {
    totalPrice: number
    validUntil: string | null
  } | null
  transitDays: string | null
  canRespond: boolean
}

export default function CustomerQuotePublicPage() {
  const params = useParams()
  const quoteId = params?.quoteId as string
  const userId = params?.userId as string

  const [quote, setQuote] = useState<PublicQuote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  const loadQuote = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/customer-quote/${quoteId}/${userId}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || "Quote not found")
        setQuote(null)
        return
      }
      setQuote(data.quote)
    } catch {
      setError("Failed to load quote. Please try again later.")
      setQuote(null)
    } finally {
      setIsLoading(false)
    }
  }, [quoteId, userId])

  useEffect(() => {
    if (quoteId && userId) {
      void loadQuote()
    }
  }, [quoteId, userId, loadQuote])

  const handleAction = async (action: "accept" | "reject") => {
    if (!quote?.canRespond) return
    const confirmed = window.confirm(
      action === "accept"
        ? "Accept this transport quote? Orders will be created for each vehicle."
        : "Decline this quote?"
    )
    if (!confirmed) return

    setIsSubmitting(true)
    setActionMessage(null)
    try {
      const res = await fetch(`/api/customer-quote/${quoteId}/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || "Failed to update quote")
        return
      }
      setQuote(data.quote)
      setActionMessage(data.message)
      setError(null)
    } catch {
      setError("Failed to submit your response. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Central Fleet</p>
            <h1 className="text-lg font-semibold">Transport Quote</h1>
          </div>
          {quote && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {quote.id}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-16 text-gray-600">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading quote…
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
        )}

        {!isLoading && quote && (
          <div className="space-y-6">
            {actionMessage && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                {actionMessage}
              </div>
            )}

            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-600">Hello {quote.customerName},</p>
              <h2 className="mt-1 text-xl font-semibold">Your transport quote is ready</h2>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Truck className="mt-0.5 h-5 w-5 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Vehicle(s)</p>
                    <ul className="mt-1 text-sm text-gray-600">
                      {quote.vehicles.map((v, i) => (
                        <li key={i}>
                          {v.year} {v.make} {v.model}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-gray-500" />
                  <div className="text-sm text-gray-600">
                    <p>
                      <span className="font-medium text-gray-900">Pickup:</span> {quote.route.pickupAddress}
                      {quote.route.from ? ` — ${quote.route.from}` : ""}
                    </p>
                    <p className="mt-2">
                      <span className="font-medium text-gray-900">Delivery:</span> {quote.route.deliveryAddress}
                      {quote.route.to ? ` — ${quote.route.to}` : ""}
                    </p>
                  </div>
                </div>

                {quote.pricing && (
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="text-2xl font-bold text-gray-900">
                      ${quote.pricing.totalPrice.toLocaleString()}
                    </p>
                    {quote.pricing.validUntil && (
                      <p className="mt-1 text-sm text-gray-600">Valid until {quote.pricing.validUntil}</p>
                    )}
                    {quote.transitDays && (
                      <p className="mt-1 text-sm text-gray-600">Estimated transit: {quote.transitDays}</p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {quote.canRespond ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleAction("accept")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                  Review and Confirm
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleAction("reject")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  Decline Quote
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700">
                {quote.status === "accepted" && (
                  <p className="font-medium text-green-700">This quote has been accepted. Thank you!</p>
                )}
                {quote.status === "rejected" && <p>This quote was declined.</p>}
                {!["accepted", "rejected", "sent"].includes(quote.status) && (
                  <p>This quote is no longer available for review ({quote.status}).</p>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
