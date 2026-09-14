import { useState, useEffect, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'
import { MAX_CARRIER_REQUESTS_PER_SEND } from '@/lib/constants/carrier-request'

export interface CarrierRequest {
  id: string
  requestId: string
  status: string
  priority: string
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
  requestedAmount?: number
  maxAcceptableAmount?: number
  requestDeadline?: string
  pickupFlexibility?: number
  deliveryFlexibility?: number
  requestMessage?: string
  contactPerson?: {
    id: string
    name: string
    title: string
    email: string
    phone: string
  }
  sentAt: string
  responseReceivedAt?: string
  followUpCount: number
  lastFollowUpAt?: string
  emailStatus?: string
  emailDelivered: boolean
  emailOpened: boolean
  sentBy: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  quotes: CarrierQuote[]
}

export interface CarrierQuote {
  id: string
  carrierQuoteId: string
  status: string
  carrierAmount: number
  customerAmount: number
  margin: number
  marginPercentage: number
  estimatedPickupDate?: string
  estimatedDeliveryDate?: string
  transitDays?: number
  transportType?: string
  paymentTerms?: string
  validUntil?: string
  responseMessage?: string
  attachmentUrls: string[]
  receivedAt: string
  reviewedAt?: string
  selectedForCustomer: boolean
  selectedAt?: string
}

export interface CarrierRequestFilters {
  quoteId?: string
  carrierId?: string
  status?: string
  priority?: string
  adminId?: string
  dateFrom?: string
  dateTo?: string
}

export interface FollowUpData {
  type: 'REMINDER' | 'URGENT' | 'CLARIFICATION' | 'DEADLINE' | 'FINAL_NOTICE'
  method: 'EMAIL' | 'PHONE' | 'SMS'
  subject?: string
  message: string
}

export interface RequestConfigData {
  carrierIds: string[]
  requestedAmount?: number
  maxAcceptableAmount?: number
  requestDeadline?: string
  pickupFlexibility?: number
  deliveryFlexibility?: number
  requestMessage?: string
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'
}

export const useCarrierRequests = (initialFilters: CarrierRequestFilters = {}) => {
  const [requests, setRequests] = useState<CarrierRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CarrierRequestFilters>(initialFilters)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  })

  // Fetch carrier requests
  const fetchRequests = useCallback(async (page = 1, newFilters?: CarrierRequestFilters) => {
    setLoading(true)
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
        if (!value) queryParams.delete(key)
      })

      const response = await fetch(`/api/admin/carrier-requests?${queryParams}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch requests')
      }

      setRequests(data.data.requests)
      setPagination(data.data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      toast({ title: 'Error', description: 'Failed to fetch carrier requests' })
    } finally {
      setLoading(false)
    }
  }, [filters, pagination.limit])

  // Send requests to carriers
  const sendRequests = useCallback(async (quoteId: number, config: RequestConfigData, adminId: number) => {
    if (config.carrierIds.length > MAX_CARRIER_REQUESTS_PER_SEND) {
      const errorMessage = `You can send quote request emails to at most ${MAX_CARRIER_REQUESTS_PER_SEND} carriers at a time. You selected ${config.carrierIds.length}.`
      setError(errorMessage)
      toast({ title: 'Too many carriers', description: errorMessage })
      return null
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/carrier-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quoteId,
          sentByAdminId: adminId, // API expects sentByAdminId, not adminId
          ...config
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to send requests')
      }

      toast({ title: 'Success', description: `Successfully sent requests to ${config.carrierIds.length} carriers` })
      
      // Refresh the requests list
      await fetchRequests()
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send requests'
      setError(errorMessage)
      toast({ title: 'Error', description: errorMessage })
      throw err
    } finally {
      setLoading(false)
    }
  }, [fetchRequests])

  // Update request status
  const updateRequestStatus = useCallback(async (requestId: string, status: string, adminId: number, internalNotes?: string) => {
    try {
      const response = await fetch(`/api/admin/carrier-requests/${requestId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update_status',
          status,
          adminId,
          internalNotes
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to update request')
      }

      toast({ title: 'Success', description: 'Request updated successfully' })
      
      // Update local state
      setRequests(prev => prev.map(request => 
        request.id === requestId 
          ? { ...request, status: status.toLowerCase() }
          : request
      ))
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update request'
      toast({ title: 'Error', description: errorMessage })
      throw err
    }
  }, [])

  // Send follow-up
  const sendFollowUp = useCallback(async (requestId: string, followUpData: FollowUpData, adminId: number) => {
    try {
      const response = await fetch(`/api/admin/carrier-requests/${requestId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'send_follow_up',
          followUp: followUpData,
          adminId
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to send follow-up')
      }

      toast({ title: 'Success', description: `${followUpData.method} follow-up sent successfully` })
      
      // Update local state
      setRequests(prev => prev.map(request => 
        request.id === requestId 
          ? { 
              ...request, 
              followUpCount: data.data.followUpCount,
              lastFollowUpAt: data.data.lastFollowUpAt
            }
          : request
      ))
      
      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send follow-up'
      toast({ title: 'Error', description: errorMessage })
      throw err
    }
  }, [])

  // Get single request details
  const getRequestDetails = useCallback(async (requestId: string): Promise<CarrierRequest> => {
    try {
      const response = await fetch(`/api/admin/carrier-requests/${requestId}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch request details')
      }

      return data.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch request details'
      toast({ title: 'Error', description: errorMessage })
      throw err
    }
  }, [])

  // Filter and search
  const applyFilters = useCallback((newFilters: CarrierRequestFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    fetchRequests(1, newFilters)
  }, [fetchRequests])

  const clearFilters = useCallback(() => {
    setFilters({})
    fetchRequests(1, {})
  }, [fetchRequests])

  // Pagination
  const goToPage = useCallback((page: number) => {
    fetchRequests(page)
  }, [fetchRequests])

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

  // Load requests on mount and filter changes
  useEffect(() => {
    fetchRequests()
  }, []) // Only run on mount, fetchRequests handles filter changes

  return {
    // State
    requests,
    loading,
    error,
    filters,
    pagination,
    
    // Actions
    sendRequests,
    updateRequestStatus,
    sendFollowUp,
    getRequestDetails,
    
    // Filtering
    applyFilters,
    clearFilters,
    
    // Pagination
    goToPage,
    nextPage,
    prevPage,
    
    // Refresh
    refresh: () => fetchRequests()
  }
}

export default useCarrierRequests