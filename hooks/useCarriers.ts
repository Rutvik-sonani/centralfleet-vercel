import { useState, useEffect, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'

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

  // Fetch carriers from API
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

      const response = await fetch(`/api/admin/carriers?${queryParams}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch carriers')
      }

      setCarriers(data.carriers || [])
      setTotal(data.total || 0)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch carriers'
      setError(errorMessage)
      toast({ title: 'Error', description: 'Failed to fetch carriers' })
    } finally {
      setLoading(false)
    }
  }, [filters])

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