import { useState, useEffect, useCallback, useRef } from 'react'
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
  const fetchRequestIdRef = useRef(0)

  const beginFetch = useCallback(() => {
    fetchRequestIdRef.current += 1
    return fetchRequestIdRef.current
  }, [])

  const isStaleFetch = useCallback((requestId: number) => {
    return requestId !== fetchRequestIdRef.current
  }, [])

  // Memoized metrics calculation for a single carrier
  const calculateCarrierMetrics = useCallback(async (carrier: any, allOrders: any[], allQuotes: any[]) => {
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

      // Calculate Average Response Time (optimized)
      let avgResponseTime = 0
      
      if (carrierQuotes.length > 0) {
        const quotesWithResponseTime = carrierQuotes.filter((quote: any) => 
          quote.responseTime !== undefined || quote.response_time !== undefined
        )
        
        if (quotesWithResponseTime.length > 0) {
          const validResponseTimes = quotesWithResponseTime
            .map((quote: any) => {
              const responseTime = quote.responseTime || quote.response_time
              if (typeof responseTime === 'number' && responseTime >= 0 && responseTime <= 720) {
                return responseTime
              }
              if (typeof responseTime === 'string') {
                const match = responseTime.match(/(\d+\.?\d*)/)
                if (match) {
                  const numericTime = parseFloat(match[1])
                  if (numericTime >= 0 && numericTime <= 720) {
                    return numericTime
                  }
                }
              }
              return null
            })
            .filter((time): time is number => time !== null)
          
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
            const validResponseTimes = quotesWithTiming
              .map((quote: any) => {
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
                  
                  return responseTimeHours >= 0.1 && responseTimeHours <= 720 ? responseTimeHours : null
                } catch (error) {
                  return null
                }
              })
              .filter((time): time is number => time !== null)
            
            if (validResponseTimes.length > 0) {
              avgResponseTime = validResponseTimes.reduce((sum, time) => sum + time, 0) / validResponseTimes.length
            }
          }
        }
      }

      // Format response time consistently as hours with "hrs" suffix (like individual page)
      const formattedResponseTime = avgResponseTime > 0 ? `${avgResponseTime.toFixed(1)}hrs` : 'N/A'
      
      // Get the most recent quote date for Last Quote column (optimized)
      let lastQuoteDate = null
      
      if (carrierQuotes.length > 0) {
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
      }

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
  }, []) // No dependencies needed for pure calculation function

  // Cache for expensive operations
  const [quotesCache, setQuotesCache] = useState<{[key: string]: any}>({})
  const [ordersCache, setOrdersCache] = useState<any[]>([])
  const [cacheTimestamp, setCacheTimestamp] = useState<number>(0)
  
  // Cache TTL: 5 minutes
  const CACHE_TTL = 5 * 60 * 1000
  
  // Optimized bulk quote fetching
  const fetchBulkQuotes = useCallback(async (carrierIds: string[]) => {
    const cacheKey = carrierIds.sort().join(',')
    const now = Date.now()
    
    // Check cache first
    if (quotesCache[cacheKey] && (now - cacheTimestamp) < CACHE_TTL) {
      return quotesCache[cacheKey]
    }
    
    try {
      // Fetch quotes for all carriers in parallel (limit to 10 concurrent requests)
      const chunks = []
      for (let i = 0; i < carrierIds.length; i += 10) {
        chunks.push(carrierIds.slice(i, i + 10))
      }
      
      const allQuotes: any[] = []
      
      for (const chunk of chunks) {
        const quotesPromises = chunk.map(async (carrierId) => {
          try {
            const response = await CarrierAPI.getCarrierQuotes(carrierId, { limit: 10 }) // Reduced limit
            if (response.success && response.quotes) {
              return response.quotes.map((quote: any) => ({
                ...quote,
                carrierId,
                carrier: { id: carrierId, name: '' } // Name will be populated later
              }))
            }
            return []
          } catch (error) {
            console.warn(`Failed to fetch quotes for carrier ${carrierId}:`, error)
            return []
          }
        })
        
        const chunkResults = await Promise.all(quotesPromises)
        chunkResults.forEach(quotes => allQuotes.push(...quotes))
      }
      
      // Cache the results
      setQuotesCache(prev => ({ ...prev, [cacheKey]: allQuotes }))
      setCacheTimestamp(now)
      
      return allQuotes
    } catch (error) {
      console.error('Failed to fetch bulk quotes:', error)
      return []
    }
  }, [quotesCache, cacheTimestamp])

  // Fetch carriers from API with optimized metrics calculation
  const fetchCarriers = useCallback(async (newFilters?: CarrierFilters) => {
    const requestId = beginFetch()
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

      // Fetch carriers first
      const carriersResponse = await fetch(`/api/admin/carriers?${queryParams}`)
      const carriersData = await carriersResponse.json()

      if (isStaleFetch(requestId)) return
      
      if (!carriersData.success) {
        throw new Error(carriersData.error || 'Failed to fetch carriers')
      }

      const rawCarriers = carriersData.carriers || []
      
      // Fetch orders only if cache is stale
      let orders = ordersCache
      const now = Date.now()
      if (ordersCache.length === 0 || (now - cacheTimestamp) > CACHE_TTL) {
        const ordersResponse = await getAllOrders({ limit: 500 }) // Reduced limit
        orders = ordersResponse.orders || []
        if (!isStaleFetch(requestId)) {
          setOrdersCache(orders)
        }
      }

      if (isStaleFetch(requestId)) return
      
      // Get carrier IDs for bulk quote fetching
      const carrierIds = rawCarriers.map((c: any) => c.id)
      
      // Fetch quotes in bulk
      const allQuotes = await fetchBulkQuotes(carrierIds)

      if (isStaleFetch(requestId)) return
      
      // Calculate metrics for each carrier in parallel
      const carriersWithMetrics = await Promise.all(
        rawCarriers.map((carrier: any) => 
          calculateCarrierMetrics(carrier, orders, allQuotes)
        )
      )

      if (isStaleFetch(requestId)) return

      setCarriers(carriersWithMetrics)
      setTotal(carriersData.total || 0)
    } catch (err) {
      if (isStaleFetch(requestId)) return
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch carriers'
      setError(errorMessage)
      toast({ title: 'Error', description: 'Failed to fetch carriers' })
    } finally {
      if (!isStaleFetch(requestId)) {
        setLoading(false)
      }
    }
  }, [filters, calculateCarrierMetrics, fetchBulkQuotes, ordersCache, cacheTimestamp, beginFetch, isStaleFetch])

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

  // Sync with parent-controlled filters (pagination, search, etc.)
  useEffect(() => {
    let cancelled = false

    const timeoutId = setTimeout(() => {
      const requestId = beginFetch()
      setFilters(initialFilters)

      const queryParams = new URLSearchParams()
      Object.entries(initialFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value.toString())
        }
      })

      setLoading(true)
      setError(null)

      fetch(`/api/admin/carriers?${queryParams}`)
        .then(response => response.json())
        .then(data => {
          if (cancelled || isStaleFetch(requestId)) return
          if (data.success) {
            setCarriers(data.carriers || [])
            setTotal(data.total || 0)
          }
        })
        .catch(err => {
          if (cancelled || isStaleFetch(requestId)) return
          console.error('Error fetching carriers:', err)
          setError('Failed to fetch carriers')
        })
        .finally(() => {
          if (!cancelled && !isStaleFetch(requestId)) {
            setLoading(false)
          }
        })
    }, 100)

    return () => {
      cancelled = true
      clearTimeout(timeoutId)
      beginFetch()
    }
  }, [
    initialFilters.limit,
    initialFilters.offset,
    initialFilters.status,
    initialFilters.preferred,
    initialFilters.verified,
    initialFilters.search,
    initialFilters.sort_by,
    initialFilters.sort_order,
    beginFetch,
    isStaleFetch,
  ])

  // Method to set carriers and update total count
  const setCarriersWithTotal = useCallback((newCarriers: Carrier[], newTotal?: number) => {
    setCarriers(newCarriers)
    setTotal(newTotal !== undefined ? newTotal : newCarriers.length)
  }, [])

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
    refresh,
    setCarriers, // Expose setCarriers for optimized local updates
    setCarriersWithTotal // New method to set carriers and total together
  }
}

export default useCarriers