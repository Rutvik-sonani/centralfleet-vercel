import { useState, useEffect, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'
import { CarrierAPI } from '@/lib/api/carriers'
import { getAllOrders } from '@/lib/api/orders'

export interface Carrier {
  id: string
  name: string
  dotNumber: string
  mcNumber: string
  rating: number
  performanceScore: number
  totalLoads: number
  onTimeRate: number
  avgResponseTime: number
  status: string
  preferred: boolean
  verified: boolean
  equipmentTypes: string[]
  coverageAreas: string[]
  specialties: string[]
  location: string
  contacts: Array<{
    id: string
    name: string
    title: string
    email: string
    phone?: string
    type: string
    isPrimary: boolean
  }>
  lastQuoteDate?: string
  createdAt: string
  updatedAt: string
}

export interface CarrierFilters {
  status?: string
  equipment_type?: string
  coverage_area?: string
  performance_level?: 'high' | 'medium' | 'low'
  preferred?: boolean
  verified?: boolean
  search?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export const useCarriers = (initialFilters: CarrierFilters = {}) => {
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CarrierFilters>(initialFilters)
  const [total, setTotal] = useState(0)

  // Calculate metrics for a single carrier
  const calculateCarrierMetrics = useCallback(async (carrier: any, allOrders: any[], allQuotes: any[]) => {
    console.log(`🔍 Debug: Calculating metrics for carrier: ${carrier.name}`)
    console.log(`🔍 Debug: Available quotes for analysis:`, allQuotes.length)
    try {
      // Find orders for this carrier by matching carrier name or ID
      const carrierOrders = allOrders.filter(order => {
        const carrierName = carrier.name?.toLowerCase() || carrier.id?.toLowerCase()
        return (
          order.carrier_name?.toLowerCase().includes(carrierName) ||
          order.carrier_name?.toLowerCase() === carrier.id?.toLowerCase() ||
          order.id?.toString().includes(carrier.id) ||
          order.order_id?.includes(carrier.id)
        )
      })

      // Calculate Total Shipments - include confirmed orders as completed
      const completedStatuses = ['delivered', 'completed', 'confirmed']
      const completedOrders = carrierOrders.filter(order => 
        completedStatuses.includes(order.status?.toLowerCase())
      )
      const totalLoads = completedOrders.length

      // Calculate On-Time Rate 
      let onTimeRate = 95 // Default for new carriers
      if (completedOrders.length > 0) {
        const onTimeDeliveries = completedOrders.filter(order => {
          if (!order.estimated_delivery_date || !order.actual_delivery_date) return true // Assume on-time if no dates
          const estimated = new Date(order.estimated_delivery_date)
          const actual = new Date(order.actual_delivery_date)
          return actual <= estimated
        })
        onTimeRate = Math.round((onTimeDeliveries.length / completedOrders.length) * 100)
      }

      // Get quotes for this carrier
      const carrierQuotes = allQuotes.filter(quote => 
        quote.carrier?.name?.toLowerCase() === carrier.name?.toLowerCase() ||
        quote.carrier?.id === carrier.id ||
        quote.carrierId === carrier.id
      )
      console.log(`🔍 Debug: Found ${carrierQuotes.length} quotes for carrier ${carrier.name}`)
      if (carrierQuotes.length > 0) {
        console.log(`🔍 Debug: Sample quote data:`, carrierQuotes[0])
      }

      // Calculate Average Response Time
      let avgResponseTime = 0
      console.log(`🔍 Debug: Starting response time calculation for ${carrier.name} with ${carrierQuotes.length} quotes`)
      
      if (carrierQuotes.length > 0) {
        // Debug: Log the structure of the first few quotes
        console.log(`🔍 Debug: Sample quote fields for ${carrier.name}:`, Object.keys(carrierQuotes[0]))
        console.log(`🔍 Debug: First quote data:`, carrierQuotes[0])
        
        const quotesWithResponseTime = carrierQuotes.filter((quote: any) => {
          const hasResponseTime = quote.responseTime !== undefined || quote.response_time !== undefined
          console.log(`🔍 Debug: Quote ${quote.id} has responseTime:`, hasResponseTime, {
            responseTime: quote.responseTime,
            response_time: quote.response_time
          })
          return hasResponseTime
        })
        
        console.log(`🔍 Debug: Found ${quotesWithResponseTime.length} quotes with response time fields`)
        
        if (quotesWithResponseTime.length > 0) {
          let validResponseTimes: number[] = []
          
          quotesWithResponseTime.forEach((quote: any) => {
            const responseTime = quote.responseTime || quote.response_time
            console.log(`🔍 Debug: Processing responseTime for quote ${quote.id}:`, responseTime, typeof responseTime)
            
            if (typeof responseTime === 'number' && responseTime !== null && !isNaN(responseTime) && responseTime >= 0 && responseTime <= 720) {
              validResponseTimes.push(responseTime)
              console.log(`🔍 Debug: Added valid responseTime:`, responseTime)
            } else if (typeof responseTime === 'string') {
              const match = responseTime.match(/(\d+\.?\d*)/);
              if (match) {
                const numericTime = parseFloat(match[1])
                if (numericTime >= 0 && numericTime <= 720) {
                  validResponseTimes.push(numericTime)
                  console.log(`🔍 Debug: Added parsed responseTime:`, numericTime)
                }
              }
            }
          })
          
          if (validResponseTimes.length > 0) {
            avgResponseTime = validResponseTimes.reduce((sum, time) => sum + time, 0) / validResponseTimes.length
          }
        }
        
        // Fallback: Try timestamp calculation if no direct response times
        if (avgResponseTime === 0) {
          const quotesWithTiming = carrierQuotes.filter((quote: any) => {
            return (quote.created_at && quote.updated_at) ||
                   (quote.request_date && quote.response_date) ||
                   (quote.requestedAt && quote.respondedAt)
          })
        
          if (quotesWithTiming.length > 0) {
            let validResponseTimes: number[] = []
            
            quotesWithTiming.forEach((quote: any) => {
              try {
                let responseTimeHours = 0
                
                if (quote.created_at && quote.updated_at) {
                  const createdAt = new Date(quote.created_at)
                  const updatedAt = new Date(quote.updated_at)
                  responseTimeHours = (updatedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60)
                } else if (quote.request_date && quote.response_date) {
                  const requestDate = new Date(quote.request_date)
                  const responseDate = new Date(quote.response_date)
                  responseTimeHours = (responseDate.getTime() - requestDate.getTime()) / (1000 * 60 * 60)
                } else if (quote.requestedAt && quote.respondedAt) {
                  const requestedAt = new Date(quote.requestedAt)
                  const respondedAt = new Date(quote.respondedAt)
                  responseTimeHours = (respondedAt.getTime() - requestedAt.getTime()) / (1000 * 60 * 60)
                }
                
                if (responseTimeHours >= 0.1 && responseTimeHours <= 720) {
                  validResponseTimes.push(responseTimeHours)
                }
              } catch (error) {
                // Skip invalid timestamps
              }
            })
            
            if (validResponseTimes.length > 0) {
              avgResponseTime = validResponseTimes.reduce((sum, time) => sum + time, 0) / validResponseTimes.length
            }
          }
        }
      }

      // Format response time consistently as hours with "hrs" suffix (like individual page)
      const formattedResponseTime = avgResponseTime > 0 ? `${avgResponseTime.toFixed(1)}hrs` : 'N/A'
      
      // Get the most recent quote date for Last Quote column
      let lastQuoteDate = null
      console.log(`🔍 Debug: Calculating last quote date for ${carrier.name}`)
      
      if (carrierQuotes.length > 0) {
        console.log(`🔍 Debug: Full first quote object for ${carrier.name}:`, carrierQuotes[0])
        console.log(`🔍 Debug: All available fields in first quote:`, Object.keys(carrierQuotes[0]))
        
        // Check for any field that might contain date information
        Object.keys(carrierQuotes[0]).forEach(key => {
          if (key.toLowerCase().includes('date') || key.toLowerCase().includes('time') || key.toLowerCase().includes('created') || key.toLowerCase().includes('updated')) {
            console.log(`🔍 Debug: Potential date field "${key}":`, carrierQuotes[0][key])
          }
        })
        console.log(`🔍 Debug: Available date fields in first quote:`, {
          created_at: carrierQuotes[0].created_at,
          request_date: carrierQuotes[0].request_date,
          updated_at: carrierQuotes[0].updated_at,
          createdAt: carrierQuotes[0].createdAt,
          requestDate: carrierQuotes[0].requestDate,
          updatedAt: carrierQuotes[0].updatedAt,
          timestamp: carrierQuotes[0].timestamp,
          date: carrierQuotes[0].date,
          requestedAt: carrierQuotes[0].requestedAt,
          respondedAt: carrierQuotes[0].respondedAt
        })
        
        // Sort quotes by quoteId (which contains date) to get the most recent one
        const sortedQuotes = carrierQuotes.sort((a: any, b: any) => {
          // Extract date from quoteId format: QTE-YYYYMMDD-####
          const extractDateFromQuoteId = (quoteId: string) => {
            if (!quoteId) return new Date(0)
            const match = quoteId.match(/QTE-(\d{8})-/)
            if (match) {
              const dateStr = match[1] // YYYYMMDD
              const year = dateStr.substring(0, 4)
              const month = dateStr.substring(4, 6)
              const day = dateStr.substring(6, 8)
              return new Date(`${year}-${month}-${day}`)
            }
            return new Date(0)
          }
          
          const dateA = extractDateFromQuoteId(a.quoteId)
          const dateB = extractDateFromQuoteId(b.quoteId)
          return dateB.getTime() - dateA.getTime()
        })
        
        // Extract date from the most recent quote's quoteId
        if (sortedQuotes[0]?.quoteId) {
          const match = sortedQuotes[0].quoteId.match(/QTE-(\d{8})-/)
          if (match) {
            const dateStr = match[1] // YYYYMMDD
            const year = dateStr.substring(0, 4)
            const month = dateStr.substring(4, 6)
            const day = dateStr.substring(6, 8)
            lastQuoteDate = `${year}-${month}-${day}`
          }
        }
        
        console.log(`🔍 Debug: Calculated lastQuoteDate for ${carrier.name}:`, lastQuoteDate)
      }

      // Log final calculated metrics before returning
      console.log(`🔍 Debug: Final metrics for ${carrier.name}:`, {
        avgResponseTime: formattedResponseTime,
        lastQuoteDate,
        totalLoads,
        onTimeRate
      })

      // Return updated carrier with calculated metrics
      return {
        ...carrier,
        performanceScore: onTimeRate,
        totalLoads,
        onTimeRate,
        avgResponseTime: formattedResponseTime,
        lastQuoteDate
      }
    } catch (error) {
      console.error('Error calculating metrics for carrier:', carrier.name, error)
      return carrier // Return original carrier if calculation fails
    }
  }, [])

  // Fetch carriers from API with calculated metrics
  const fetchCarriers = useCallback(async (newFilters?: CarrierFilters) => {
    setLoading(true)
    setError(null)
    
    try {
      const queryParams = new URLSearchParams()
      const activeFilters = { ...filters, ...(newFilters || {}) }
      
      // Build query parameters
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value.toString())
        }
      })

      // Fetch carriers, orders, and quotes in parallel for better performance
      const [carriersResponse, ordersResponse] = await Promise.all([
        fetch(`/api/admin/carriers?${queryParams}`),
        getAllOrders({ limit: 1000 }) // Get more orders for accurate calculations
      ])

      const carriersData = await carriersResponse.json()
      
      if (!carriersData.success) {
        throw new Error(carriersData.error || 'Failed to fetch carriers')
      }

      const rawCarriers = carriersData.carriers || []
      
      // Get all quotes for all carriers (this might be expensive, consider optimization)
      const allQuotes: any[] = []
      console.log('🔍 Debug: Starting to fetch quotes for carriers:', rawCarriers.length, 'carriers')
      
      for (const carrier of rawCarriers.slice(0, 10)) { // Limit to first 10 carriers for performance
        try {
          console.log(`🔍 Debug: Fetching quotes for carrier: ${carrier.name} (${carrier.id})`)
          const quotesResponse = await CarrierAPI.getCarrierQuotes(carrier.id, { limit: 50 })
          console.log(`🔍 Debug: Quotes response for ${carrier.name}:`, quotesResponse)
          
          if (quotesResponse.success && quotesResponse.quotes) {
            const mappedQuotes = quotesResponse.quotes.map((quote: any) => ({
              ...quote,
              carrierId: carrier.id,
              carrier: { id: carrier.id, name: carrier.name }
            }))
            allQuotes.push(...mappedQuotes)
            console.log(`🔍 Debug: Added ${mappedQuotes.length} quotes for ${carrier.name}`)
          } else {
            console.log(`🔍 Debug: No quotes found for ${carrier.name}`)
          }
        } catch (error) {
          console.warn(`Failed to fetch quotes for carrier ${carrier.name}:`, error)
        }
      }
      
      console.log('🔍 Debug: Total quotes collected:', allQuotes.length)

      // Calculate metrics for each carrier
      const carriersWithMetrics = await Promise.all(
        rawCarriers.map((carrier: any) => 
          calculateCarrierMetrics(carrier, ordersResponse.orders || [], allQuotes)
        )
      )

      setCarriers(carriersWithMetrics)
      setTotal(carriersData.total || 0)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch carriers'
      setError(errorMessage)
      toast({ title: 'Error', description: 'Failed to fetch carriers' })
    } finally {
      setLoading(false)
    }
  }, [filters, calculateCarrierMetrics])

  // Apply new filters
  const applyFilters = useCallback((newFilters: CarrierFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    fetchCarriers(newFilters)
  }, [fetchCarriers])

  // Clear all filters
  const clearFilters = useCallback(() => {
    const clearedFilters: CarrierFilters = {
      limit: filters.limit || 50,
      offset: 0,
      sort_by: 'created_at',
      sort_order: 'desc'
    }
    setFilters(clearedFilters)
    fetchCarriers(clearedFilters)
  }, [fetchCarriers, filters.limit])

  // Search carriers
  const searchCarriers = useCallback((searchTerm: string) => {
    applyFilters({ ...filters, search: searchTerm, offset: 0 })
  }, [applyFilters, filters])

  // Sort carriers
  const sortCarriers = useCallback((sortBy: string, sortOrder: 'asc' | 'desc' = 'desc') => {
    applyFilters({ sort_by: sortBy, sort_order: sortOrder })
  }, [applyFilters])

  // Refresh carriers
  const refresh = useCallback(() => {
    fetchCarriers()
  }, [fetchCarriers])

  // Load carriers on mount
  useEffect(() => {
    fetchCarriers()
  }, []) // Only run on mount, fetchCarriers handles filter changes

  return {
    // State
    carriers,
    loading,
    error,
    filters,
    total,
    
    // Actions
    fetchCarriers,
    applyFilters,
    clearFilters,
    searchCarriers,
    sortCarriers,
    refresh
  }
}

export default useCarriers