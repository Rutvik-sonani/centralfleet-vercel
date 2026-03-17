import { useState, useEffect, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'

// API Response Types
export interface AdminRatesResponse {
  success: boolean
  data: {
    rates: AdminRate[]
    pagination: {
      current_page: number
      per_page: number
      total_items: number
      total_pages: number
      has_next_page: boolean
      has_prev_page: boolean
    }
    counts?: {
      all: number
      active: number
      expiring_soon: number
      expired: number
    }
    filters: {
      search: string
      status: string
      carrier_id: string
      route: string
      equipment_type: string
      valid_only: boolean
      sort_by: string
      sort_order: string
    }
  }
}

export interface AdminRate {
  id: string
  rate_id: string
  carrier: {
    id: string
    name: string
    rating: number
    performance_score: number
    on_time_rate: number
    preferred: boolean
  }
  route: {
    from: string
    to: string
  }
  vehicle: {
    year: number
    make: string
    model: string
    condition: string
  } | null
  vehicle_type: string | null
  equipment: string
  base_price?: number
  fuel_surcharge?: number
  price: number
  customer_price: number
  margin: number
  margin_percentage: number
  valid_until: string | null
  days_left: number | null
  source: string
  status: 'fresh' | 'active' | 'expiring_soon' | 'used' | 'expired'
  quote_id: string
  customer: {
    name: string
    company: string
  }
  contact_person: {
    id: string
    name: string
    email: string
    phone: string
  } | null
  payment_terms: string | null
  transit_days: number | null
  estimated_pickup: string | null
  estimated_delivery: string | null
  received_at: string
  updated_at: string
  notes: string | null
  selected: boolean
  selected_at: string | null
}

export interface RateStatsResponse {
  success: boolean
  stats: {
    active_rates: number
    expiring_soon_rates: number
    expired_rates: number
    fresh_quotes: number
    avg_response_time: number
    success_rate: number
  }
}

// Filter Types
export interface RateFilters {
  page?: number
  limit?: number
  search?: string
  status?: string
  carrier_id?: string
  route?: string
  equipment_type?: string
  valid_only?: boolean
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  // Advanced filter parameters
  min_price?: number
  max_price?: number
  valid_from?: string
  valid_to?: string
  expiry_type?: string
}

// Create Rate Types
export interface CreateRateData {
  carrierId: string
  quoteId: string
  carrierAmount: number
  customerAmount?: number
  transportType?: string
  validUntil?: string
  paymentTerms?: string
  transitDays?: number
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  adminNotes?: string
  source?: string
}

export interface CreateRateResponse {
  success: boolean
  data: {
    id: string
    rate_id: string
    carrier_name: string
    quote_id: string
    amount: number
    created_at: string
  }
  message: string
}

// API Functions
export async function fetchAdminRates(filters: RateFilters = {}): Promise<AdminRatesResponse> {
  const searchParams = new URLSearchParams()
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, value.toString())
    }
  })
  
  const response = await fetch(`/api/admin/rates?${searchParams.toString()}`)
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

export async function fetchRateStats(): Promise<RateStatsResponse> {
  const response = await fetch('/api/admin/rates?stats=true')
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

export async function createManualRate(rateData: CreateRateData): Promise<CreateRateResponse> {
  const response = await fetch('/api/admin/rates', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(rateData),
  })
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

// React Hook for Admin Rates
export function useAdminRates(initialFilters: RateFilters = {}) {
  const [rates, setRates] = useState<AdminRate[]>([])
  const [pagination, setPagination] = useState<AdminRatesResponse['data']['pagination'] | null>(null)
  const [counts, setCounts] = useState<AdminRatesResponse['data']['counts'] | null>(null)
  const [filters, setFiltersState] = useState<AdminRatesResponse['data']['filters'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentFilters, setCurrentFilters] = useState<RateFilters>(initialFilters)

  const loadRates = useCallback(async (newFilters?: RateFilters) => {
    setLoading(true)
    setError(null)
    
    try {
      const filtersToUse = newFilters || currentFilters
      const response = await fetchAdminRates(filtersToUse)
      
      setRates(response.data.rates)
      setPagination(response.data.pagination)
      setCounts(response.data.counts ?? null)
      setFiltersState(response.data.filters)
      
      if (newFilters) {
        setCurrentFilters(newFilters)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error loading rates:', err)
      toast({
        variant: "destructive",
        title: "Error",
        description: 'Failed to fetch rates',
      })
    } finally {
      setLoading(false)
    }
  }, [currentFilters])

  const updateFilters = useCallback((newFilters: Partial<RateFilters>) => {
    const updatedFilters = { ...currentFilters, ...newFilters }
    
    // Reset to page 1 when filters change (except pagination changes)
    if (!newFilters.page) {
      updatedFilters.page = 1
    }
    
    loadRates(updatedFilters)
  }, [currentFilters, loadRates])

  const createRate = useCallback(async (rateData: CreateRateData) => {
    try {
      const response = await createManualRate(rateData)
      
      toast({
        title: "Success",
        description: response.message || 'Rate created successfully',
      })
      
      // Refresh the rates list
      await loadRates()
      
      return response
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create rate'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [loadRates])

  const goToPage = useCallback((page: number) => {
    updateFilters({ page })
  }, [updateFilters])

  const clearFilters = useCallback(() => {
    const clearedFilters: RateFilters = {
      page: 1,
      limit: currentFilters.limit || 10
    }
    loadRates(clearedFilters)
  }, [currentFilters.limit, loadRates])

  // Load initial data
  useEffect(() => {
    loadRates()
  }, []) // Only run on mount

  return {
    // Data
    rates,
    pagination,
    counts,
    filters,
    currentFilters,
    
    // State
    loading,
    error,
    
    // Actions
    loadRates,
    updateFilters,
    createRate,
    goToPage,
    clearFilters,
    
    // Utility
    refresh: () => loadRates()
  }
}

// Hook for Rate Stats
export function useRateStats() {
  const [stats, setStats] = useState<RateStatsResponse['stats'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await fetchRateStats()
      setStats(response.stats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error loading stats:', err)
      toast({
        variant: "destructive",
        title: "Error",
        description: 'Failed to fetch rate statistics',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  return {
    stats,
    loading,
    error,
    refresh: loadStats
  }
}