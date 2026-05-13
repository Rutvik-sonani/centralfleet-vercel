// Utility functions for carrier cost management and UI integration

export interface CarrierCostData {
  carrierCost: number
  carrierCostPerVehicle: number
  customerPrice: number
  pricePerVehicle: number
  margin: number
  marginPercentage: number
  profit: number
  vehicleCount: number
  ratesCollected: boolean
  selectedCarrierQuoteId?: string
}

export interface CarrierQuoteRecommendation {
  type: 'cheapest' | 'best_rating' | 'fastest'
  carrier: {
    id: string
    name: string
    rating: number
  }
  carrierQuoteId: string
  amount: number
  reason: string
  extraCost?: number
  savings?: number
  priority: 'high' | 'medium' | 'low'
}

// Calculate margin percentage for UI display
export function calculateMargin(customerPrice: number, carrierCost: number): number {
  if (!customerPrice || customerPrice <= 0 || !carrierCost || carrierCost <= 0) {
    return 0
  }
  
  const profit = customerPrice - carrierCost
  const marginPercentage = (profit / customerPrice) * 100
  return Math.round(marginPercentage * 100) / 100 // Round to 2 decimal places
}

// Calculate profit for UI display
export function calculateProfit(customerPrice: number, carrierCost: number): number {
  if (!customerPrice || customerPrice <= 0 || !carrierCost || carrierCost <= 0) {
    return 0
  }
  
  return customerPrice - carrierCost
}

// Get carrier cost data for quote
export async function getCarrierCostData(quoteId: string): Promise<CarrierCostData | null> {
  try {
    const response = await fetch(`/api/admin/quotes/${quoteId}/carrier-cost`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      console.error('Failed to fetch carrier cost data:', response.statusText)
      return null
    }

    const result = await response.json()
    
    if (!result.success) {
      console.error('Carrier cost API error:', result.error)
      return null
    }

    return result.data
  } catch (error) {
    console.error('Error fetching carrier cost data:', error)
    return null
  }
}

// Update carrier cost and trigger recalculations
export async function updateCarrierCost(
  quoteId: string, 
  carrierCost: number, 
  carrierQuoteId?: string,
  updateStatus: boolean = true
): Promise<CarrierCostData | null> {
  try {
    // Server (Route Handlers, server actions): Node fetch requires an absolute URL and
    // internal HTTP calls would not forward auth cookies. Use shared DB logic instead.
    if (typeof window === 'undefined') {
      const { applyQuoteCarrierCostUpdate } = await import('@/lib/admin/quote-carrier-cost-update')
      const result = await applyQuoteCarrierCostUpdate({
        quoteId,
        carrierCost,
        carrierQuoteId,
        updateStatus
      })
      if (!result.ok) {
        console.error('Failed to update carrier cost (server):', result.error)
        return null
      }
      return result.data
    }

    const response = await fetch(`/api/admin/quotes/${quoteId}/carrier-cost`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        carrierCost,
        carrierQuoteId,
        updateStatus
      })
    })

    if (!response.ok) {
      console.error('Failed to update carrier cost:', response.statusText)
      return null
    }

    const result = await response.json()
    
    if (!result.success) {
      console.error('Carrier cost update API error:', result.error)
      return null
    }

    return result.data
  } catch (error) {
    console.error('Error updating carrier cost:', error)
    return null
  }
}

// Auto-select cheapest carrier and update quote
export async function autoSelectCarrier(
  quoteId: string,
  selectionCriteria: 'cheapest' | 'best_rating' | 'fastest' = 'cheapest',
  adminNotes?: string
): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const response = await fetch(`/api/admin/quotes/${quoteId}/auto-select-carrier`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        selectionCriteria,
        updateQuoteStatus: true,
        adminNotes
      })
    })

    if (!response.ok) {
      console.error('Failed to auto-select carrier:', response.statusText)
      return { success: false }
    }

    const result = await response.json()
    return result
  } catch (error) {
    console.error('Error auto-selecting carrier:', error)
    return { success: false }
  }
}

// Get carrier selection recommendations
export async function getCarrierRecommendations(quoteId: string): Promise<{
  hasQuotes: boolean
  recommendations: CarrierQuoteRecommendation[]
  totalQuotes: number
  priceRange?: {
    min: number
    max: number
    spread: number
  }
} | null> {
  try {
    const response = await fetch(`/api/admin/quotes/${quoteId}/auto-select-carrier`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      console.error('Failed to fetch carrier recommendations:', response.statusText)
      return null
    }

    const result = await response.json()
    
    if (!result.success) {
      console.error('Carrier recommendations API error:', result.error)
      return null
    }

    return result.data
  } catch (error) {
    console.error('Error fetching carrier recommendations:', error)
    return null
  }
}

// Format currency for display
export function formatCurrency(amount: number): string {
  if (!amount || amount === 0) return '--'
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

// Format percentage for display
export function formatPercentage(percentage: number): string {
  if (!percentage || percentage === 0) return '--'
  
  return `${Math.round(percentage * 100) / 100}%`
}

// Check if carrier rates are available for a quote
export function hasCarrierRates(carrierCost: number): boolean {
  return carrierCost > 0
}

// Generate carrier cost status message for UI
export function getCarrierCostStatusMessage(
  status: string, 
  carrierCost: number, 
  hasQuotes: boolean = false
): {
  message: string
  type: 'info' | 'warning' | 'success' | 'error'
  icon: string
} {
  if (status === 'sourcing_rates') {
    if (carrierCost > 0) {
      return {
        message: 'Carrier cost updated from rate sourcing',
        type: 'success',
        icon: 'CheckCircle'
      }
    } else if (hasQuotes) {
      return {
        message: 'Carrier quotes received but not yet selected',
        type: 'warning',
        icon: 'Clock'
      }
    } else {
      return {
        message: 'Carrier cost will auto-update as quotes are received',
        type: 'info',
        icon: 'Clock'
      }
    }
  }

  if (status === 'ready_for_review') {
    if (carrierCost === 0) {
      return {
        message: 'Rates not sourced. Check carrier costs before sending to customer',
        type: 'warning',
        icon: 'AlertCircle'
      }
    } else {
      return {
        message: 'Quote prepared and ready to send to customer',
        type: 'success',
        icon: 'CheckCircle'
      }
    }
  }

  return {
    message: 'Carrier rates not yet collected',
    type: 'warning',
    icon: 'AlertCircle'
  }
}

// Validate carrier cost data
export function validateCarrierCostData(data: Partial<CarrierCostData>): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!data.carrierCost || data.carrierCost <= 0) {
    errors.push('Carrier cost must be greater than 0')
  }

  if (data.customerPrice && data.carrierCost && data.carrierCost > data.customerPrice) {
    errors.push('Carrier cost cannot exceed customer price')
  }

  if (data.marginPercentage && data.marginPercentage < 0) {
    errors.push('Margin percentage cannot be negative')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}