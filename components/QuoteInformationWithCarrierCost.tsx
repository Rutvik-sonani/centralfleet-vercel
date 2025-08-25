import React, { useState } from 'react'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  DollarSign, 
  Edit3, 
  Send, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  Truck,
  RefreshCw,
  Zap
} from 'lucide-react'
import { useCarrierCost } from '@/hooks/useCarrierCost'
import { calculateMargin, calculateProfit } from '@/lib/carrier-cost'

interface QuoteInformationProps {
  quote: {
    id: number
    quoteId: string
    status: string
    pricing?: {
      totalPrice: number
      pricePerVehicle?: number
      validUntil?: string
    }
    vehicles: any[]
    acceptedDate?: string
    rejectedDate?: string
    rejectionReason?: string
    orderId?: string
  }
  onEditQuote: () => void
  onSendToCustomer: () => void
  onAcceptQuote: () => void
  onDeclineQuote: () => void
  router: any
}

export function QuoteInformationWithCarrierCost({ 
  quote, 
  onEditQuote,
  onSendToCustomer,
  onAcceptQuote,
  onDeclineQuote,
  router 
}: QuoteInformationProps) {
  const [showCarrierSelection, setShowCarrierSelection] = useState(false)
  
  const {
    carrierCostData,
    recommendations,
    hasQuotes,
    loading,
    updating,
    error,
    refreshData,
    selectCheapestCarrier,
    selectCarrierByCriteria,
    displayValues
  } = useCarrierCost({
    quoteId: quote.quoteId,
    autoRefresh: quote.status === 'sourcing_rates',
    refreshInterval: 30000 // 30 seconds
  })

  // Use carrier cost from hook or fallback to 0
  const carrierCost = carrierCostData?.carrierCost || 0

  const handleAutoSelectCarrier = async () => {
    const success = await selectCheapestCarrier()
    if (success) {
      await refreshData()
    }
  }

  const handleSelectCarrierByCriteria = async (criteria: 'cheapest' | 'best_rating' | 'fastest') => {
    const success = await selectCarrierByCriteria(criteria)
    if (success) {
      await refreshData()
      setShowCarrierSelection(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <DollarSign className="h-5 w-5 mr-2" />
            Quote Information
          </CardTitle>
          <div className="flex items-center gap-2">
            {(quote.status === 'sourcing_rates' || hasQuotes) && (
              <Button
                variant="outline"
                size="sm"
                onClick={refreshData}
                disabled={loading}
                className="bg-transparent"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onEditQuote}
              className="bg-transparent"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-500">Customer Price</p>
            <p className="text-2xl font-bold text-gray-900">
              {quote.pricing?.totalPrice ? `$${quote.pricing.totalPrice.toLocaleString()}` : '--'}
              {quote.vehicles.length > 1 && quote.pricing?.pricePerVehicle && (
                <span className="text-sm font-normal text-gray-600 ml-2">
                  (${quote.pricing.pricePerVehicle.toLocaleString()} per vehicle)
                </span>
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="flex items-center justify-between">
                <p className="font-medium text-gray-500">Carrier Cost</p>
                {hasQuotes && carrierCost === 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAutoSelectCarrier}
                    disabled={updating}
                    className="h-6 px-2 text-xs bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                  >
                    <Zap className="h-3 w-3 mr-1" />
                    Auto-select
                  </Button>
                )}
              </div>
              <p className="text-gray-900 font-semibold">
                {displayValues.carrierCost}
                {quote.vehicles.length > 1 && carrierCost > 0 && (
                  <span className="text-xs text-gray-600 block">
                    ({displayValues.carrierCostPerVehicle} per vehicle)
                  </span>
                )}
              </p>
              {carrierCost > 0 && <p className="text-xs text-gray-500">{displayValues.statusMessage}</p>}
              {quote.pricing?.totalPrice && carrierCost === 0 && (
                <p className="text-xs text-orange-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="h-3 w-3" />
                  {displayValues.statusMessage}
                </p>
              )}
              
              {/* Carrier Selection Options */}
              {hasQuotes && carrierCost === 0 && !showCarrierSelection && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setShowCarrierSelection(true)}
                  className="h-auto p-0 text-xs text-blue-600 hover:text-blue-800"
                >
                  View {recommendations.length} carrier option{recommendations.length !== 1 ? 's' : ''}
                </Button>
              )}
              
              {showCarrierSelection && recommendations.length > 0 && (
                <div className="mt-2 p-2 bg-gray-50 rounded-md">
                  <p className="text-xs font-medium text-gray-700 mb-1">Select carrier:</p>
                  <div className="space-y-1">
                    {recommendations.map((rec) => (
                      <button
                        key={rec.type}
                        onClick={() => handleSelectCarrierByCriteria(rec.type)}
                        disabled={updating}
                        className="w-full text-left text-xs p-1 rounded hover:bg-gray-100 flex justify-between items-center"
                      >
                        <div>
                          <span className="font-medium">{rec.carrier.name}</span>
                          <span className="text-gray-500 ml-1">({rec.reason})</span>
                        </div>
                        <span className="font-medium">${rec.amount.toLocaleString()}</span>
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setShowCarrierSelection(false)}
                    className="h-auto p-0 text-xs text-gray-500 mt-1"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
            
            <div>
              <p className="font-medium text-gray-500">Margin</p>
              <p className="text-green-600 font-semibold">
                {displayValues.margin}
              </p>
            </div>
            <div>
              <p className="font-medium text-gray-500">Valid Until</p>
              <p className="text-gray-900">{quote.pricing?.validUntil || '--'}</p>
            </div>
            <div>
              <p className="font-medium text-gray-500">Profit</p>
              <p className="text-green-600 font-semibold">
                {displayValues.profit}
              </p>
            </div>
          </div>

          {/* Error display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-2">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Status-specific content - same as original component */}
          {quote.status === 'new_request' && (
            <div className="pt-4 border-t">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Ready to Begin</span>
                </div>
                <p className="text-sm text-blue-700">
                  Set customer price and valid until date to send quote to customer.
                </p>
              </div>
              {quote.pricing && quote.pricing.totalPrice && quote.pricing.totalPrice > 0 && quote.pricing.validUntil && quote.pricing.validUntil.trim() !== '' && quote.pricing.validUntil !== '--' && (
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={onSendToCustomer}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Quote to Customer
                </Button>
              )}
            </div>
          )}

          {quote.status === 'sourcing_rates' && (
            <div className="pt-4 border-t">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-medium text-orange-900">Sourcing in Progress</span>
                </div>
                <p className="text-sm text-orange-700">
                  Carrier cost will auto-update as quotes are received.
                </p>
                {hasQuotes && carrierCost === 0 && (
                  <div className="mt-2">
                    <Button
                      size="sm"
                      onClick={handleAutoSelectCarrier}
                      disabled={updating}
                      className="bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      <Zap className="h-4 w-4 mr-1" />
                      Select Best Rate Now
                    </Button>
                  </div>
                )}
              </div>
              {quote.pricing && quote.pricing.totalPrice && quote.pricing.totalPrice > 0 && quote.pricing.validUntil && quote.pricing.validUntil.trim() !== '' && quote.pricing.validUntil !== '--' && (
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={onSendToCustomer}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Quote to Customer
                </Button>
              )}
            </div>
          )}

          {quote.status === 'ready_for_review' && (
            <div className="pt-4 border-t">
              {quote.pricing?.totalPrice && carrierCost === 0 ? (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">
                      Ready for Review - Manual Quote
                    </span>
                  </div>
                  <p className="text-sm text-orange-700">
                    Rates not sourced. Check carrier costs before sending to customer.
                  </p>
                  {hasQuotes && (
                    <div className="mt-2">
                      <Button
                        size="sm"
                        onClick={handleAutoSelectCarrier}
                        disabled={updating}
                        className="bg-orange-600 hover:bg-orange-700 text-white"
                      >
                        <Zap className="h-4 w-4 mr-1" />
                        Select Carrier Rate
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-900">Ready for Review</span>
                  </div>
                  <p className="text-sm text-purple-700">Quote prepared and ready to send to customer.</p>
                </div>
              )}
              {quote.pricing && quote.pricing.totalPrice && quote.pricing.totalPrice > 0 && quote.pricing.validUntil && quote.pricing.validUntil.trim() !== '' && quote.pricing.validUntil !== '--' && (
                <Button className="w-full bg-blue-600 hover:bg-blue-700" onClick={onSendToCustomer}>
                  <Send className="h-4 w-4 mr-2" />
                  Send to Customer
                </Button>
              )}
            </div>
          )}

          {/* Rest of the status conditions remain the same as original */}
          {/* ... other status conditions ... */}
        </div>
      </CardContent>
    </Card>
  )
}