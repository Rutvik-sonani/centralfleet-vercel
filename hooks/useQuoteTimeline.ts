import { useState, useEffect, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'

interface TimelineStage {
  id: string
  name: string
  status: 'completed' | 'current' | 'pending' | 'failed'
  timestamp?: Date
  ratingSource: {
    type: 'carrier_performance' | 'system_automated' | 'admin_review'
    rating?: number
    metrics?: {
      onTimeRate: number
      responseTime: number
      totalLoads: number
      damageClaimRate: number
    }
  }
  carrierInfo?: {
    id: string
    name: string
    rating: number
  }
  substeps?: Array<{
    name: string
    completed: boolean
    rating?: number
  }>
}

interface TimelineData {
  quoteId: string
  currentStage: string
  stages: TimelineStage[]
  ratingContext: {
    availableCarriers: number
    avgCarrierRating: number
    topRatedCarriers: number
    ratingThreshold: number
  }
}

interface UseQuoteTimelineProps {
  quoteId: string
  autoRefresh?: boolean
  refreshInterval?: number
}

interface UseQuoteTimelineReturn {
  timeline: TimelineData | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  isRefreshing: boolean
}

export const useQuoteTimeline = ({ 
  quoteId, 
  autoRefresh = false, 
  refreshInterval = 30000 
}: UseQuoteTimelineProps): UseQuoteTimelineReturn => {
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchTimeline = useCallback(async (showRefreshState = false) => {
    try {
      if (showRefreshState) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setError(null)

      const response = await fetch(`/api/admin/quotes/${quoteId}/timeline`, {
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch timeline: ${response.status}`)
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch timeline')
      }

      // Transform date strings back to Date objects
      const transformedData: TimelineData = {
        ...result.data,
        stages: result.data.stages.map((stage: any) => ({
          ...stage,
          timestamp: stage.timestamp ? new Date(stage.timestamp) : undefined
        }))
      }

      setTimeline(transformedData)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
      setError(errorMessage)
      
      if (showRefreshState) {
        toast({
          variant: "destructive",
          title: "Failed to refresh timeline",
          description: errorMessage,
        })
      }
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [quoteId])

  const refresh = useCallback(() => fetchTimeline(true), [fetchTimeline])

  // Initial fetch
  useEffect(() => {
    if (quoteId) {
      fetchTimeline(false)
    }
  }, [quoteId, fetchTimeline])

  // Auto-refresh functionality
  useEffect(() => {
    if (!autoRefresh || !quoteId) return

    const interval = setInterval(() => {
      fetchTimeline(true)
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, fetchTimeline, quoteId])

  return {
    timeline,
    isLoading,
    error,
    refresh,
    isRefreshing
  }
}

export type { TimelineStage, TimelineData }