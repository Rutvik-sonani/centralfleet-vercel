import { useState, useEffect, useCallback } from 'react'
import { 
  getCarrierCostData, 
  updateCarrierCost, 
  autoSelectCarrier,
  getCarrierRecommendations,
  calculateMargin,
  calculateProfit,
  type CarrierCostData,
  type CarrierQuoteRecommendation
} from '@/lib/carrier-cost'

interface UseCarrierCostOptions {
  quoteId: string
  autoRefresh?: boolean
  refreshInterval?: number
}

interface UseCarrierCostReturn {
  // Data
  carrierCostData: CarrierCostData | null
  recommendations: CarrierQuoteRecommendation[]
  hasQuotes: boolean
  
  // Loading states
  loading: boolean
  updating: boolean
  
  // Error handling
  error: string | null
  
  // Actions
  refreshData: () => Promise<void>
  updateCost: (carrierCost: number, carrierQuoteId?: string) => Promise<boolean>
  selectCheapestCarrier: () => Promise<boolean>
  selectCarrierByCriteria: (criteria: 'cheapest' | 'best_rating' | 'fastest') => Promise<boolean>
  
  // Computed values for UI
  displayValues: {
    carrierCost: string
    carrierCostPerVehicle: string
    margin: string
    profit: string
    hasRates: boolean
    statusMessage: string
  }
}

export function useCarrierCost({ 
  quoteId, 
  autoRefresh = false, 
  refreshInterval = 30000 
}: UseCarrierCostOptions): UseCarrierCostReturn {
  // State
  const [carrierCostData, setCarrierCostData] = useState<CarrierCostData | null>(null)
  const [recommendations, setRecommendations] = useState<CarrierQuoteRecommendation[]>([])
  const [hasQuotes, setHasQuotes] = useState(false)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch carrier cost data
  const fetchCarrierCostData = useCallback(async () => {
    if (!quoteId) return

    try {
      setError(null)
      const data = await getCarrierCostData(quoteId)
      
      if (data) {
        setCarrierCostData(data)
      } else {
        setError('Failed to fetch carrier cost data')
      }
    } catch (err) {
      console.error('Error fetching carrier cost data:', err)
      setError('Failed to load carrier cost information')
    }
  }, [quoteId])

  // Fetch recommendations
  const fetchRecommendations = useCallback(async () => {
    if (!quoteId) return

    try {
      const data = await getCarrierRecommendations(quoteId)
      
      if (data) {
        setRecommendations(data.recommendations)
        setHasQuotes(data.hasQuotes)
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err)
    }
  }, [quoteId])

  // Refresh all data
  const refreshData = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchCarrierCostData(),
        fetchRecommendations()
      ])
    } finally {
      setLoading(false)
    }
  }, [fetchCarrierCostData, fetchRecommendations])

  // Update carrier cost
  const updateCost = useCallback(async (
    newCarrierCost: number, 
    carrierQuoteId?: string
  ): Promise<boolean> => {
    if (!quoteId) return false

    setUpdating(true)
    setError(null)

    try {
      const updatedData = await updateCarrierCost(quoteId, newCarrierCost, carrierQuoteId)
      
      if (updatedData) {
        setCarrierCostData(updatedData)
        
        // Refresh recommendations after update
        await fetchRecommendations()
        
        return true
      } else {
        setError('Failed to update carrier cost')
        return false
      }
    } catch (err) {
      console.error('Error updating carrier cost:', err)
      setError('Failed to update carrier cost')
      return false
    } finally {
      setUpdating(false)
    }
  }, [quoteId, fetchRecommendations])

  // Select cheapest carrier automatically
  const selectCheapestCarrier = useCallback(async (): Promise<boolean> => {
    return selectCarrierByCriteria('cheapest')
  }, [])

  // Select carrier by criteria
  const selectCarrierByCriteria = useCallback(async (
    criteria: 'cheapest' | 'best_rating' | 'fastest'
  ): Promise<boolean> => {
    if (!quoteId) return false

    setUpdating(true)
    setError(null)

    try {
      const result = await autoSelectCarrier(quoteId, criteria)
      
      if (result.success && result.data) {
        // Update local state with new data
        const updatedData: CarrierCostData = {
          carrierCost: result.data.quote.carrierCost,
          carrierCostPerVehicle: result.data.quote.carrierCostPerVehicle,
          customerPrice: result.data.quote.customerPrice || 0,
          pricePerVehicle: 0,
          margin: result.data.quote.margin || 0,
          marginPercentage: result.data.quote.marginPercentage || 0,
          profit: result.data.quote.profit || 0,
          vehicleCount: result.data.quote.vehicleCount || 1,
          ratesCollected: true,
          selectedCarrierQuoteId: result.data.selectedCarrier.carrierQuoteId
        }
        
        setCarrierCostData(updatedData)
        
        // Refresh recommendations
        await fetchRecommendations()
        
        return true
      } else {
        setError('Failed to auto-select carrier')
        return false
      }
    } catch (err) {
      console.error('Error auto-selecting carrier:', err)
      setError('Failed to auto-select carrier')
      return false
    } finally {
      setUpdating(false)
    }
  }, [quoteId, fetchRecommendations])

  // Computed display values
  const displayValues = {
    carrierCost: (() => {
      // If carrier is assigned, show assigned cost
      if (carrierCostData?.carrierCost && carrierCostData.carrierCost > 0) {
        return `$${carrierCostData.carrierCost.toLocaleString()}`
      }
      
      // If no assignment but quotes available, show cheapest quote
      if (hasQuotes && recommendations.length > 0) {
        const cheapestQuote = recommendations.find(r => r.type === 'cheapest')
        if (cheapestQuote) {
          return `$${cheapestQuote.amount.toLocaleString()}`
        }
      }
      
      // No quotes available
      return '--'
    })(),
    
    carrierCostPerVehicle: carrierCostData?.carrierCostPerVehicle && carrierCostData?.vehicleCount > 1
      ? `$${carrierCostData.carrierCostPerVehicle.toLocaleString()}`
      : '',
    
    margin: (() => {
      // If carrier is assigned, calculate with assigned cost
      if (carrierCostData?.customerPrice && carrierCostData?.carrierCost > 0) {
        return `${calculateMargin(carrierCostData.customerPrice, carrierCostData.carrierCost)}%`
      }
      
      // If no assignment but quotes available, calculate with cheapest quote
      if (carrierCostData?.customerPrice && hasQuotes && recommendations.length > 0) {
        const cheapestQuote = recommendations.find(r => r.type === 'cheapest')
        if (cheapestQuote) {
          return `${calculateMargin(carrierCostData.customerPrice, cheapestQuote.amount)}%`
        }
      }
      
      return '--'
    })(),
    
    profit: (() => {
      // If carrier is assigned, calculate with assigned cost
      if (carrierCostData?.customerPrice && carrierCostData?.carrierCost > 0) {
        return `$${calculateProfit(carrierCostData.customerPrice, carrierCostData.carrierCost).toLocaleString()}`
      }
      
      // If no assignment but quotes available, calculate with cheapest quote
      if (carrierCostData?.customerPrice && hasQuotes && recommendations.length > 0) {
        const cheapestQuote = recommendations.find(r => r.type === 'cheapest')
        if (cheapestQuote) {
          return `$${calculateProfit(carrierCostData.customerPrice, cheapestQuote.amount).toLocaleString()}`
        }
      }
      
      return '--'
    })(),
    
    hasRates: carrierCostData?.ratesCollected || false,
    
    statusMessage: (() => {
      // If carrier is assigned
      if (carrierCostData?.carrierCost && carrierCostData.carrierCost > 0) {
        return 'Assigned carrier cost'
      }
      
      // If no assignment but quotes available
      if (hasQuotes && recommendations.length > 0) {
        return 'Cheapest available quote (not yet selected)'
      }
      
      // No quotes available
      return 'Carrier rates not yet collected'
    })()
  }

  // Initial data fetch
  useEffect(() => {
    if (quoteId) {
      refreshData()
    }
  }, [quoteId, refreshData])

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh || !quoteId) return

    const interval = setInterval(() => {
      fetchCarrierCostData()
      fetchRecommendations()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, quoteId, fetchCarrierCostData, fetchRecommendations])

  return {
    // Data
    carrierCostData,
    recommendations,
    hasQuotes,
    
    // Loading states
    loading,
    updating,
    
    // Error handling
    error,
    
    // Actions
    refreshData,
    updateCost,
    selectCheapestCarrier,
    selectCarrierByCriteria,
    
    // Computed values
    displayValues
  }
}