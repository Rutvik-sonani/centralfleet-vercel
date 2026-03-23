import { useState, useEffect, useCallback } from 'react'

// API Response Types
export interface AdminQuotesResponse {
  success: boolean
  quotes: AdminQuote[]
  pagination: {
    current_page: number
    total_pages: number
    total_items: number
    total_all_items: number
    items_per_page: number
    has_next: boolean
    has_previous: boolean
  }
  filters: {
    applied_filters: string[]
    available_vas: string[]
    status_counts: Record<string, number>
  }
  total: number
}

export interface AdminQuote {
  id: string
  quote_id: string
  customer: {
    id: number
    name: string
    contact: {
      name: string
      email: string
      phone: string
    }
    company?: string
  }
  assigned_va: string
  priority: 'low' | 'medium' | 'high'
  route: {
    from: string
    to: string
    pickup: {
      address: string
      date?: string
      contact: string
      phone: string
    }
    delivery: {
      address: string
      date?: string
      contact: string
      phone: string
    }
  }
  pickup_address?: string
  pickup_city?: string
  pickup_state?: string
  pickup_zip?: string
  delivery_address?: string
  delivery_city?: string
  delivery_state?: string
  delivery_zip?: string
  vehicles: Array<{
    id: string
    year: string
    make: string
    model: string
    vin?: string
    condition: string
    transport_type: string
  }>
  pricing?: {
    price_per_vehicle: number
    total_price: number
    margin: number
    valid_until: string
    carrier_cost?: number
  }
  status: 'requested' | 'sourcing_rates' | 'ready_for_review' | 'carrier_assigned' | 'sent' | 'accepted' | 'rejected' | 'cancelled' | 'expired'
  status_label: string
  request_date: string
  response_date?: string
  accepted_date?: string
  rejected_date?: string
  days_active: number
  created_at: string
  updated_at: string
  // Additional fields for margin calculation
  marginPercentage?: number
  margin_percentage?: number
  carrierCost?: number
  carrier_cost?: number
  total_price?: number
  valid_until?: string
  validUntil?: string
}

// Filter Types
export interface QuoteFilters {
  page?: number
  limit?: number
  status?: string
  assigned_va?: string
  priority?: string
  search?: string
  carrier?: string
  start_date?: string
  end_date?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

// Bulk Action Types
export interface BulkActionRequest {
  action: 'bulk_update_status' | 'bulk_assign_va' | 'bulk_source_rates' | 'bulk_send_quotes' | 'bulk_delete'
  quote_ids: number[]
  status?: string
  assigned_va?: string
  admin_notes?: string
}

// API Functions
export async function fetchAdminQuotes(filters: QuoteFilters = {}): Promise<AdminQuotesResponse> {
  const searchParams = new URLSearchParams()
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, value.toString())
    }
  })
  
  const response = await fetch(`/api/admin/quotes?${searchParams.toString()}`)
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

export async function fetchQuoteStats() {
  const response = await fetch('/api/admin/quotes?stats=true')
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

export async function performBulkAction(request: BulkActionRequest) {
  const response = await fetch('/api/admin/quotes', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  return response.json()
}

// React Hook for Admin Quotes
export function useAdminQuotes(initialFilters: QuoteFilters = {}) {
  const [quotes, setQuotes] = useState<AdminQuote[]>([])
  const [pagination, setPagination] = useState<AdminQuotesResponse['pagination'] | null>(null)
  const [filters, setFilters] = useState<AdminQuotesResponse['filters'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentFilters, setCurrentFilters] = useState<QuoteFilters>(initialFilters)

  const loadQuotes = useCallback(async (newFilters?: QuoteFilters) => {
    setLoading(true)
    setError(null)
    
    try {
      const filtersToUse = newFilters || currentFilters
      const response = await fetchAdminQuotes(filtersToUse)
      
      setQuotes(response.quotes)
      setPagination(response.pagination)
      setFilters(response.filters)
      
      if (newFilters) {
        setCurrentFilters(newFilters)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error loading quotes:', err)
    } finally {
      setLoading(false)
    }
  }, [currentFilters])

  const updateFilters = useCallback((newFilters: Partial<QuoteFilters>) => {
    const updatedFilters = { ...currentFilters, ...newFilters }
    
    // Reset to page 1 when filters change (except pagination changes)
    if (!newFilters.page) {
      updatedFilters.page = 1
    }
    
    loadQuotes(updatedFilters)
  }, [currentFilters, loadQuotes])

  const performBulkActionAndRefresh = useCallback(async (request: BulkActionRequest) => {
    try {
      const response = await performBulkAction(request)
      
      // Refresh the quotes list after successful bulk action
      await loadQuotes()
      
      return response
    } catch (err) {
      console.error('Error performing bulk action:', err)
      throw err
    }
  }, [loadQuotes])

  const goToPage = useCallback((page: number) => {
    updateFilters({ page })
  }, [updateFilters])

  const clearFilters = useCallback(() => {
    const clearedFilters: QuoteFilters = {
      page: 1,
      limit: currentFilters.limit || 50
    }
    loadQuotes(clearedFilters)
  }, [currentFilters.limit, loadQuotes])

  // Load initial data
  useEffect(() => {
    loadQuotes()
  }, []) // Only run on mount
  
  // React to pagination and configuration changes
  useEffect(() => {
    if (initialFilters.page !== currentFilters.page || 
        initialFilters.limit !== currentFilters.limit ||
        initialFilters.sort_by !== currentFilters.sort_by ||
        initialFilters.sort_order !== currentFilters.sort_order) {
      loadQuotes(initialFilters)
    }
  }, [initialFilters.page, initialFilters.limit, initialFilters.sort_by, initialFilters.sort_order, currentFilters, loadQuotes])

  return {
    // Data
    quotes,
    pagination,
    filters,
    currentFilters,
    
    // State
    loading,
    error,
    
    // Actions
    loadQuotes,
    updateFilters,
    performBulkActionAndRefresh,
    goToPage,
    clearFilters,
    
    // Utility
    refresh: () => loadQuotes()
  }
}

// Hook for Quote Stats
export function useQuoteStats() {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await fetchQuoteStats()
      setStats(response.stats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error loading stats:', err)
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