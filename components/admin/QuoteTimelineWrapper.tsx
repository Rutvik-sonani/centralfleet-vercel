'use client'

import React from 'react'
import { useQuoteTimeline } from '@/hooks/useQuoteTimeline'
import QuoteTimeline from './QuoteTimeline'
import { Card, CardContent } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'

interface QuoteTimelineWrapperProps {
  quoteId: string
  compact?: boolean
  className?: string
  autoRefresh?: boolean
}

/**
 * Wrapper component that handles data fetching and error states
 * for the QuoteTimeline component, following existing page patterns
 */
const QuoteTimelineWrapper: React.FC<QuoteTimelineWrapperProps> = ({
  quoteId,
  compact = false,
  className,
  autoRefresh = true
}) => {
  const { timeline, isLoading, error, refresh, isRefreshing } = useQuoteTimeline({
    quoteId,
    autoRefresh,
    refreshInterval: 30000 // 30 seconds
  })

  // Show error state if timeline fails to load
  if (error && !timeline) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-700 mb-2">
            Timeline Unavailable
          </h3>
          <p className="text-red-600 text-sm">
            Unable to load quote progress timeline. The quote details are still available below.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <QuoteTimeline
      quoteId={quoteId}
      stages={timeline?.stages}
      currentStage={timeline?.currentStage}
      ratingContext={timeline?.ratingContext}
      isLoading={isLoading}
      error={error}
      onRefresh={refresh}
      compact={compact}
      className={className}
    />
  )
}

export default QuoteTimelineWrapper