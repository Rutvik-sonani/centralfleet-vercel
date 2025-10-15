import { useState, useEffect, useCallback, useRef } from 'react'
import { toast } from '@/hooks/use-toast'

export interface CarrierQuoteDetailed {
  id: string
  carrierQuoteId: string
  status: string
  request: {
    id: string
    requestId: string
    status: string
    sentAt: string
    requestMessage?: string
    followUpCount: number
    sentBy: {
      id: number
      firstName: string
      lastName: string
      email: string
    }
  }
  quote: {
    id: number
    quoteId: string
    status: string
    customer: {
      id: number
      name: string
      company: string
      email: string
    }
    route: {
      pickup: {
        address: string
        city: string
        state: string
        zip: string
        date?: string
        contact?: string
        phone?: string
        email?: string
      }
      delivery: {
        address: string
        city: string
        state: string
        zip: string
        date?: string
        contact?: string
        phone?: string
        email?: string
      }
    }
    vehicles: Array<{
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }>
    specialInstructions?: string
    currentPricing: {
      pricePerVehicle?: number
      totalPrice?: number
      validUntil?: string
    }
  }
  carrier: {
    id: string
    name: string
    dotNumber: string
    mcNumber: string
    rating: number
    performanceScore: number
    totalLoads: number
    onTimeRate: number
    avgResponseTime: number
    preferred: boolean
    verified: boolean
    status: string
    contacts: Array<{
      id: string
      name: string
      title: string
      email: string
      phone?: string
      type: string
      isPrimary: boolean
    }>
  }
  pricing: {
    carrierAmount: number
    customerAmount: number
    margin: number
    marginPercentage: number
    paymentTerms?: string
  }
  service: {
    estimatedPickupDate?: string
    estimatedDeliveryDate?: string
    transitDays?: string
    transportType?: string
    expeditedService: boolean
    trackingIncluded: boolean
    storageAvailable: boolean
  }
  insurance: {
    coverage?: number
    deductible?: number
  }
  terms: {
    validUntil?: string
    cancellationTerms?: string
    specialRequirements: string[]
  }
  contactPerson?: {
    id: string
    name: string
    title: string
    email: string
    phone?: string
  }
  responseMessage?: string
  attachmentUrls: string[]
  receivedAt: string
  reviewedAt?: string
  reviewedBy?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  adminNotes?: string
  selectedForCustomer: boolean
  selectedAt?: string
  // Assignment fields
  assignedToQuote: boolean
  assignedAt?: string
  assignedBy?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  assignmentNotes?: string
  assignmentPriority?: number // 1=primary, 2+=backup
  createdAt: string
  updatedAt: string
}

export interface CarrierQuoteSummary {
  id: string
  carrierQuoteId: string
  status: string
  request: {
    id: string
    requestId: string
    sentAt: string
    sentBy: {
      id: number
      firstName: string
      lastName: string
      email: string
    }
  }
  quote: {
    id: number
    quoteId: string
    customer: {
      name: string
      company: string
    }
    route: {
      from: string
      to: string
    }
    vehicles: number
  }
  carrier: {
    id: string
    name: string
    rating: number
    performanceScore: number
    onTimeRate: number
    preferred: boolean
  }
  carrierAmount: number
  customerAmount: number
  margin: number
  marginPercentage: number
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  transitDays?: string
  transportType?: string
  paymentTerms?: string
  validUntil?: string
  contactPerson?: {
    id: string
    name: string
    title: string
    email: string
    phone?: string
  }
  receivedAt: string
  reviewedAt?: string
  reviewedBy?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  selectedForCustomer: boolean
  selectedAt?: string
  responseMessage?: string
  attachmentUrls: string[]
  adminNotes?: string
  // Assignment fields
  assignedToQuote: boolean
  assignedAt?: string
  assignedBy?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  assignmentNotes?: string
  assignmentPriority?: number // 1=primary, 2+=backup
}

export interface CarrierQuoteFilters {
  quote_id?: string
  carrier_id?: string
  status?: string
  selected_only?: boolean
}

export interface CreateManualQuoteData {
  carrierRequestId: string
  carrierQuoteId?: string
  carrierAmount: number
  customerAmount: number
  margin?: number
  marginPercentage?: number
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  transitDays?: string
  transportType?: string
  paymentTerms?: string
  validUntil?: string
  responseMessage?: string
  contactPersonId?: string
  adminNotes?: string
}

export interface UpdateQuoteData {
  action: 'review' | 'approve' | 'reject' | 'select_for_customer' | 'update_pricing' | 'assign_carrier' | 'unassign_carrier'
  adminNotes?: string
  pricing?: {
    carrierAmount?: number
    customerAmount?: number
    paymentTerms?: string
    validUntil?: string
  }
  customerQuoteData?: {
    pricePerVehicle?: number
    totalPrice?: number
    validUntil?: string
  }
  assignmentData?: {
    priority: 'primary' | 'backup'
    notes?: string
  }
}

export interface AssignmentData {
  primary?: CarrierQuoteSummary
  backups: CarrierQuoteSummary[]
  total: number
}

export const useCarrierQuotes = (initialFilters: CarrierQuoteFilters = {}) => {
  const [quotes, setQuotes] = useState<CarrierQuoteSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CarrierQuoteFilters>(initialFilters)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  })
  const [assignedCarriers, setAssignedCarriers] = useState<AssignmentData>({
    primary: undefined,
    backups: [],
    total: 0
  })
  const [emptyApiCallCount, setEmptyApiCallCount] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch carrier quotes
  const fetchQuotes = useCallback(async (page = 1, newFilters?: CarrierQuoteFilters) => {
    if(emptyApiCallCount == 0) {
      setLoading(true)
    }
    setError(null)
    
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...filters,
        ...(newFilters || {})
      })
      
      // Remove empty values
      queryParams.forEach((value, key) => {
        if (!value || value === 'false') {
          if (key !== 'selected_only') queryParams.delete(key)
        }
      })

      const response = await fetch(`/api/admin/carrier-quotes?${queryParams}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch quotes')
      }

      setQuotes(data.data.quotes)
      setPagination(data.data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      toast({ title: 'Error', description: 'Failed to fetch carrier quotes' })
    } finally {
      setLoading(false)
    }
  }, [filters, pagination.limit])

  // Create manual quote
  const createManualQuote = useCallback(async (quoteData: CreateManualQuoteData, adminId: number) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/carrier-quotes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...quoteData,
          adminId
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to create quote')
      }

      toast({ title: 'Success', description: 'Manual quote created successfully' })
      
      // Refresh the quotes list
      await fetchQuotes()
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create quote'
      setError(errorMessage)
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    } finally {
      setLoading(false)
    }
  }, [fetchQuotes])

  // Update quote (review, approve, reject, select)
  const updateQuote = useCallback(async (quoteId: string, updateData: UpdateQuoteData, adminId: number) => {
    try {
      const response = await fetch(`/api/admin/carrier-quotes/${quoteId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...updateData,
          adminId
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to update quote')
      }

      toast({
        title: "Success",
        description: data.message || 'Quote updated successfully',
      })
      
      // Update local state
      setQuotes(prev => prev.map(quote => 
        quote.id === quoteId 
          ? {
              ...quote,
              status: data.data.status,
              carrierAmount: data.data.carrierAmount,
              customerAmount: data.data.customerAmount,
              margin: data.data.margin,
              marginPercentage: data.data.marginPercentage,
              selectedForCustomer: data.data.selectedForCustomer,
              selectedAt: data.data.selectedAt,
              reviewedAt: data.data.reviewedAt
            }
          : quote
      ))
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update quote'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [])

  // Get single quote details
  const getQuoteDetails = useCallback(async (quoteId: string): Promise<CarrierQuoteDetailed> => {
    try {
      const response = await fetch(`/api/admin/carrier-quotes/${quoteId}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch quote details')
      }

      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch quote details'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [])

  // Review quote
  const reviewQuote = useCallback(async (quoteId: string, adminId: number, adminNotes?: string) => {
    return updateQuote(quoteId, { action: 'review', adminNotes }, adminId)
  }, [updateQuote])

  // Approve quote
  const approveQuote = useCallback(async (quoteId: string, adminId: number, adminNotes?: string) => {
    return updateQuote(quoteId, { action: 'approve', adminNotes }, adminId)
  }, [updateQuote])

  // Reject quote
  const rejectQuote = useCallback(async (quoteId: string, adminId: number, adminNotes?: string) => {
    return updateQuote(quoteId, { action: 'reject', adminNotes }, adminId)
  }, [updateQuote])

  // Select quote for customer
  const selectQuoteForCustomer = useCallback(async (
    quoteId: string, 
    adminId: number, 
    customerQuoteData?: { pricePerVehicle?: number; totalPrice?: number; validUntil?: string },
    adminNotes?: string
  ) => {
    return updateQuote(quoteId, {
      action: 'select_for_customer',
      customerQuoteData,
      adminNotes
    }, adminId)
  }, [updateQuote])

  // Update pricing
  const updatePricing = useCallback(async (
    quoteId: string,
    adminId: number,
    pricing: {
      carrierAmount?: number
      customerAmount?: number
      paymentTerms?: string
      validUntil?: string
    },
    adminNotes?: string
  ) => {
    return updateQuote(quoteId, {
      action: 'update_pricing',
      pricing,
      adminNotes
    }, adminId)
  }, [updateQuote])

  // Assignment functions
  const assignCarrier = useCallback(async (
    quoteId: number,
    carrierQuoteId: string,
    priority: 'primary' | 'backup',
    notes?: string
  ) => {
    console.log('Hook assignCarrier called with:', { quoteId, carrierQuoteId, priority, notes })
    
    try {
      const url = `/api/admin/quotes/${quoteId}/assign-carrier`
      const payload = {
        carrierQuoteId,
        priority,
        notes
      }
      
      console.log('Making API call to:', url, 'with payload:', payload)
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      console.log('API response status:', response.status)
      
      const data = await response.json()
      console.log('API response data:', data)

      if (!data.success) {
        throw new Error(data.error || 'Failed to assign carrier')
      }

      toast({
        title: "Success",
        description: data.message || 'Carrier assigned successfully',
      })
      
      // Update local state to reflect assignment
      setQuotes(prev => prev.map(quote => 
        quote.id === carrierQuoteId 
          ? {
              ...quote,
              assignedToQuote: true,
              assignedAt: data.data.assignedAt,
              assignedBy: data.data.assignedByAdmin,
              assignmentPriority: data.data.assignmentPriority,
              assignmentNotes: data.data.assignmentNotes
            }
          : quote
      ))
      
      // Refresh assigned carriers list
      await fetchAssignedCarriers(quoteId)
      
      return data.data
    } catch (err) {
      console.error('Assignment error in hook:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to assign carrier'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [])

  const unassignCarrier = useCallback(async (
    quoteId: number,
    carrierQuoteId: string
  ) => {
    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}/assign-carrier?carrierQuoteId=${carrierQuoteId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to unassign carrier')
      }

      toast({
        title: "Success",
        description: data.message || 'Carrier unassigned successfully',
      })
      
      // Update local state
      setQuotes(prev => prev.map(quote => 
        quote.id === carrierQuoteId 
          ? {
              ...quote,
              assignedToQuote: false,
              assignedAt: undefined,
              assignedBy: undefined,
              assignmentPriority: undefined,
              assignmentNotes: undefined
            }
          : quote
      ))
      
      // Refresh assigned carriers list
      await fetchAssignedCarriers(quoteId)
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to unassign carrier'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [])

  const fetchAssignedCarriers = useCallback(async (quoteId: number) => {
    try {
      const response = await fetch(`/api/admin/quotes/${quoteId}/assign-carrier`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch assigned carriers')
      }

      setAssignedCarriers(data.data)
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch assigned carriers'
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
      throw err
    }
  }, [])

  // Filter and search
  const applyFilters = useCallback((newFilters: CarrierQuoteFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    fetchQuotes(1, newFilters)
  }, [fetchQuotes])

  const clearFilters = useCallback(() => {
    setFilters({})
    fetchQuotes(1, {})
  }, [fetchQuotes])

  // Pagination
  const goToPage = useCallback((page: number) => {
    fetchQuotes(page)
  }, [fetchQuotes])

  const nextPage = useCallback(() => {
    if (pagination.page < pagination.totalPages) {
      goToPage(pagination.page + 1)
    }
  }, [pagination.page, pagination.totalPages, goToPage])

  const prevPage = useCallback(() => {
    if (pagination.page > 1) {
      goToPage(pagination.page - 1)
    }
  }, [pagination.page, goToPage])

  // Comparison utilities
  const compareQuotes = useCallback((quoteIds: string[]) => {
    return quotes.filter(quote => quoteIds.includes(quote.id))
  }, [quotes])

  const getBestQuote = useCallback((criteria: 'lowest_price' | 'highest_margin' | 'best_rating' | 'fastest_delivery') => {
    if (quotes.length === 0) return null

    switch (criteria) {
      case 'lowest_price':
        return quotes.reduce((best, current) => 
          current.carrierAmount < best.carrierAmount ? current : best
        )
      case 'highest_margin':
        return quotes.reduce((best, current) => 
          current.margin > best.margin ? current : best
        )
      case 'best_rating':
        return quotes.reduce((best, current) => 
          current.carrier.rating > best.carrier.rating ? current : best
        )
      case 'fastest_delivery':
        return quotes.reduce((best, current) => {
          if (!current.transitDays) return best
          if (!best.transitDays) return current
          return current.transitDays < best.transitDays ? current : best
        })
      default:
        return quotes[0]
    }
  }, [quotes])

  // Initial fetch with polling
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setEmptyApiCallCount(prev => prev + 1)
    }, 5000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Load quotes on mount and fetch assigned carriers if we have a quote ID
  useEffect(() => {
    fetchQuotes()
    
    // Also fetch assigned carriers if we have a quote_id filter
    if (filters.quote_id) {
      // Handle both string IDs (QTE-format) and numeric IDs
      if (filters.quote_id.startsWith('QTE-')) {
        // For string IDs, we need to fetch the quote first to get the numeric ID
        const fetchNumericId = async () => {
          try {
            const response = await fetch(`/api/admin/quotes/${filters.quote_id}`)
            const data = await response.json()
            if (data.success && data.quote?.id) {
              fetchAssignedCarriers(data.quote.id)
            }
          } catch (error) {
            console.error('Error fetching quote for assigned carriers:', error)
          }
        }
        fetchNumericId()
      } else {
        const quoteId = parseInt(filters.quote_id)
        if (!isNaN(quoteId)) {
          fetchAssignedCarriers(quoteId)
        }
      }
    }
  }, [filters.quote_id, emptyApiCallCount]) // Only run on mount and when quote ID changes

  return {
    // State
    quotes,
    loading,
    error,
    filters,
    pagination,
    assignedCarriers,
    
    // Actions
    createManualQuote,
    updateQuote,
    getQuoteDetails,
    reviewQuote,
    approveQuote,
    rejectQuote,
    selectQuoteForCustomer,
    updatePricing,
    
    // Assignment
    assignCarrier,
    unassignCarrier,
    fetchAssignedCarriers,
    
    // Filtering
    applyFilters,
    clearFilters,
    
    // Pagination
    goToPage,
    nextPage,
    prevPage,
    
    // Utilities
    compareQuotes,
    getBestQuote,
    
    // Refresh
    refresh: () => fetchQuotes()
  }
}

export default useCarrierQuotes