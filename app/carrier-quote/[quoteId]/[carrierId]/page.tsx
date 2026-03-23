"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  MapPin,
  Map,
  Package,
  DollarSign,
  Clock,
  FileText,
  CheckCircle,
  ArrowLeft,
  Truck,
  AlertCircle,
} from "lucide-react"
import GoogleMapsRoute from "@/components/ui/google-maps-route"

interface CarrierQuote {
  id: string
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

interface QuoteSubmission {
  quoteAmount: string
  includeFuelSurcharge: boolean
  fuelSurchargePercent: string
  transitTime: string
  notes: string
}

export default function CarrierQuotePage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const quoteId = params?.quoteId as string
  const carrierId = params?.carrierId as string
  
  const [quote, setQuote] = useState<CarrierQuote | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Map is always visible now; keeping state for potential future toggle
  const [showMap, setShowMap] = useState(true)
  
  const [submission, setSubmission] = useState<QuoteSubmission>({
    quoteAmount: "",
    includeFuelSurcharge: false,
    fuelSurchargePercent: "",
    transitTime: "",
    notes: ""
  })

  // Transit time validation function
  const validateTransitTime = (value: string) => {
    // Allow empty, single numbers, or number-number format, plus intermediate states while typing
    const pattern = /^$|^\d*$|^\d*-$|^\d+-\d*$/;
    return pattern.test(value);
  };

  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoading(true)
      try {
        const response = await fetch(`/api/carrier-quote/${quoteId}/${carrierId}`)
        if (response.ok) {
          const data = await response.json()
          setQuote(data.quote)
          setIsSubmitted(data.alreadySubmitted || false)
        } else if (response.status === 404) {
          setError("Quote not found or link has expired")
        } else {
          setError("Failed to load quote details")
        }
      } catch (error) {
        console.error('Failed to fetch quote:', error)
        setError("Failed to load quote details")
      } finally {
        setIsLoading(false)
      }
    }

    fetchQuote()
  }, [quoteId, carrierId])

  // If admin includes a prefill link (from availability email), apply it here.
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
      // Keep amount empty so carrier can enter an updated price.
      setSubmission((prev) => ({
        ...prev,
        quoteAmount: prev.quoteAmount && prefillAmount ? prev.quoteAmount : "",
      }))
    }
  }, [searchParams])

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
          'Content-Type': 'application/json',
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
        setError(data.error || 'Failed to submit quote')
      }
    } catch (error) {
      console.error('Error submitting quote:', error)
      setError('Failed to submit quote. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto py-8 px-4">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
            <div className="h-32 bg-gray-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-48 bg-gray-200 rounded"></div>
              <div className="h-48 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error && !quote) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Quote</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto py-8 px-4">
          {/* Header */}
          <div className="bg-white rounded-lg border p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Truck className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Central Fleet</h1>
                <p className="text-gray-600">Quote Submission Portal</p>
              </div>
            </div>
          </div>

          {/* Success Message */}
          <div className="bg-white rounded-lg border p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Quote Submitted Successfully!</h2>
            <p className="text-gray-600 mb-6">
              Thank you for your quote submission. We will review it and get back to you soon.
            </p>
            <div className="bg-gray-50 rounded-lg p-4 text-left max-w-md mx-auto">
              <h3 className="font-semibold text-gray-900 mb-2">Submission Details:</h3>
              <div className="space-y-1 text-sm text-gray-600">
                <p><strong>Quote ID:</strong> {quoteId}</p>
                <p><strong>Carrier:</strong> {quote?.carrier?.name}</p>
                <p><strong>Submitted:</strong> {new Date().toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!quote) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="bg-white rounded-lg border p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Truck className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Central Fleet</h1>
                <p className="text-gray-600">Quote Submission Portal</p>
              </div>
            </div>
            <Badge variant="outline" className="text-sm px-3 py-1">
              {quote.carrier.name}
            </Badge>
          </div>
        </div>

        {/* Quote Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Quote Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <FileText className="h-5 w-5 mr-2" />
                Quote Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Quote ID</p>
                <p className="text-lg font-semibold text-gray-900">{quote.id}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Request Date</p>
                <p className="text-sm text-gray-900">{quote.requestDate}</p>
              </div>
              {quote.validUntil && (
                <div>
                  <p className="text-sm font-medium text-gray-500">Response Deadline</p>
                  <p className="text-sm text-gray-900">{quote.validUntil}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-500">Number of Vehicles</p>
                <p className="text-sm text-gray-900">{quote.vehicles.length}</p>
              </div>
            </CardContent>
          </Card>

          {/* Route Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <MapPin className="h-5 w-5 mr-2" />
                Route Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">

              <div className="border-l-4 border-green-500 pl-4">
                <p className="text-sm font-medium text-gray-900 mb-1">Pickup Location</p>
                <p className="text-sm text-gray-600 mb-2">
                  {quote.route.pickupAddress && quote.route.pickupCity ? (
                    `${quote.route.pickupAddress}, ${quote.route.pickupCity}, ${quote.route.pickupState} ${quote.route.pickupZip}`
                  ) : (
                    `${quote.route.pickupCity}, ${quote.route.pickupState}`
                  )}
                </p>
              </div>

              <div className="border-l-4 border-blue-500 pl-4">
                <p className="text-sm font-medium text-gray-900 mb-1">Delivery Location</p>
                <p className="text-sm text-gray-600 mb-2">
                  {quote.route.deliveryAddress && quote.route.deliveryCity ? (
                    `${quote.route.deliveryAddress}, ${quote.route.deliveryCity}, ${quote.route.deliveryState} ${quote.route.deliveryZip}`
                  ) : (
                    `${quote.route.deliveryCity}, ${quote.route.deliveryState}`
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Map Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Map className="h-5 w-5 mr-2" />
              Route Map
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoogleMapsRoute
              pickupAddress={`${quote.route.pickupAddress || ''}, ${quote.route.pickupCity || ''}, ${quote.route.pickupState || ''} ${quote.route.pickupZip || ''}`.replace(/,\s*,/g, ',').trim()}
              deliveryAddress={`${quote.route.deliveryAddress || ''}, ${quote.route.deliveryCity || ''}, ${quote.route.deliveryState || ''} ${quote.route.deliveryZip || ''}`.replace(/,\s*,/g, ',').trim()}
              height="400px"
            />
          </CardContent>
        </Card>

        {/* Vehicle Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <Package className="h-5 w-5 mr-2" />
              Vehicle Information ({quote.vehicles.length} vehicle{quote.vehicles.length !== 1 ? "s" : ""})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {quote.vehicles.map((vehicle, index) => (
                <div key={vehicle.id} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                    </h4>
                    <Badge variant="outline" className="text-xs">
                      Vehicle #{index + 1}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="font-medium text-gray-500">VIN</p>
                      <p className="text-gray-900 font-mono">{vehicle.vin || "—"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-gray-500">Vehicle Type</p>
                      <p className="text-gray-900">{vehicle.type || "—"}</p>
                    </div>
                    <div>
                      <p className="font-medium text-gray-500">Condition</p>
                      <p className="text-gray-900 capitalize">{vehicle.condition}</p>
                    </div>
                    <div>
                      <p className="font-medium text-gray-500">Transport Type</p>
                      <p className="text-gray-900 capitalize">{vehicle.transportType}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quote Submission Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-lg">
              <DollarSign className="h-5 w-5 mr-2" />
              Submit Your Quote
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="quoteAmount" className="text-sm font-medium">
                    Base Quote Amount ($) *
                  </Label>
                  <Input
                    id="quoteAmount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Enter your quote amount"
                    value={submission.quoteAmount}
                    onChange={(e) => setSubmission({ ...submission, quoteAmount: e.target.value })}
                    required
                    className="text-lg"
                  />
                  <p className="text-xs text-gray-500">Enter base amount for all vehicles</p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      id="includeFuelSurcharge"
                      type="checkbox"
                      checked={submission.includeFuelSurcharge}
                      onChange={(e) =>
                        setSubmission({
                          ...submission,
                          includeFuelSurcharge: e.target.checked,
                          fuelSurchargePercent: e.target.checked ? "" : submission.fuelSurchargePercent,
                        })
                      }
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Label htmlFor="includeFuelSurcharge" className="text-xs text-gray-600">
                      Include fuel in amount (no separate fuel %)
                    </Label>
                  </div>
                </div>

                {!submission.includeFuelSurcharge && (
                  <div className="space-y-2">
                    <Label htmlFor="fuelSurchargePercent" className="text-sm font-medium">
                      Fuel Surcharge (%) *
                    </Label>
                    <Input
                      id="fuelSurchargePercent"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Enter fuel surcharge %"
                      value={submission.fuelSurchargePercent}
                      onChange={(e) => setSubmission({ ...submission, fuelSurchargePercent: e.target.value })}
                      required={!submission.includeFuelSurcharge}
                    />
                    <p className="text-xs text-gray-500">
                      Total: $
                      {(() => {
                        const base = Number(submission.quoteAmount || 0)
                        const fuel = Number(submission.fuelSurchargePercent || 0)
                        const total = Math.round(base * (1 + fuel / 100) * 100) / 100
                        return Number.isFinite(total) ? total.toLocaleString() : "0"
                      })()}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="transitTime" className="text-sm font-medium">
                    Transit Time *
                  </Label>
                  <div className="relative">
                    <Input
                      id="transitTime"
                      type="text"
                      placeholder="e.g., 3 or 2-3"
                      value={submission.transitTime}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (validateTransitTime(value)) {
                          setSubmission({ ...submission, transitTime: value });
                        }
                      }}
                      required
                      className="pr-12 h-11"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <span className="text-gray-500 text-sm">days</span>
                    </div>
                  </div>
                  {submission.transitTime && !validateTransitTime(submission.transitTime) && (
                    <p className="text-red-500 text-sm">
                      Please enter a valid format (e.g., 3 or 2-3)
                    </p>
                  )}
                  <p className="text-xs text-gray-500">Enter estimated delivery time in business days</p>
                </div>
              </div>


              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium">
                  Additional Notes (Optional)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information, special requirements, or terms..."
                  value={submission.notes}
                  onChange={(e) => setSubmission({ ...submission, notes: e.target.value })}
                  rows={4}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting || !submission.quoteAmount || !submission.transitTime}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Submitting Quote...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Submit Quote
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Central Fleet Transportation Services</p>
          <p>Questions? Contact us at orders@centralfleet.ca</p>
        </div>
      </div>
    </div>
  )
}