'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Clock, Star, CheckCircle, AlertCircle, Circle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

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

interface QuoteTimelineProps {
  quoteId: string
  stages?: TimelineStage[]
  currentStage?: string
  ratingContext?: {
    availableCarriers: number
    avgCarrierRating: number
    topRatedCarriers: number
    ratingThreshold: number
  }
  isLoading?: boolean
  error?: string | null
  onRefresh?: () => Promise<void>
  compact?: boolean
  className?: string
}

const getStageIcon = (status: TimelineStage['status']) => {
  switch (status) {
    case 'completed':
      return <Circle className="h-5 w-5 text-blue-500 fill-current" />
    case 'current':
      return <Circle className="h-5 w-5 text-blue-500 fill-current" />
    case 'failed':
      return <AlertCircle className="h-5 w-5 text-red-500" />
    default:
      return <Circle className="h-5 w-5 text-gray-400" />
  }
}

const getRatingColor = (rating: number) => {
  if (rating >= 4.5) return 'text-green-600'
  if (rating >= 3.5) return 'text-yellow-600'
  return 'text-red-600'
}

const TimelineLoadingSkeleton = () => (
  <Card className="w-full">
    <CardHeader>
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="h-2 w-full mt-2" />
    </CardHeader>
    <CardContent className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="text-center">
            <Skeleton className="h-8 w-12 mx-auto mb-2" />
            <Skeleton className="h-4 w-20 mx-auto" />
          </div>
        ))}
      </div>
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <Skeleton className="h-5 w-5 mt-1 rounded-full" />
            <div className="flex-grow space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

const QuoteTimeline: React.FC<QuoteTimelineProps> = ({
  quoteId,
  stages = [],
  currentStage = '',
  ratingContext,
  isLoading = false,
  error = null,
  onRefresh,
  compact = false,
  className
}) => {
  const [isExpanded, setIsExpanded] = useState(!compact)
  const [refreshing, setRefreshing] = useState(false)

  const completedStages = stages.filter(s => s.status === 'completed').length
  const progressPercentage = stages.length > 0 ? (completedStages / stages.length) * 100 : 0

  const handleRefresh = async () => {
    if (onRefresh) {
      setRefreshing(true)
      try {
        await onRefresh()
      } finally {
        setRefreshing(false)
      }
    }
  }

  if (isLoading) {
    return <TimelineLoadingSkeleton />
  }

  if (error) {
    return (
      <Card className={cn("w-full border-red-200", className)}>
        <CardContent className="p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-700 mb-2">Failed to load timeline</h3>
          <p className="text-red-600 mb-4">{error}</p>
          {onRefresh && (
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Quote Progress Timeline
            {compact && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="ml-2"
                aria-label={isExpanded ? "Collapse timeline" : "Expand timeline"}
              >
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-medium">
              {completedStages}/{stages.length} Complete
            </Badge>
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label="Refresh timeline"
              >
                <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
              </Button>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Progress 
            value={progressPercentage} 
            className="w-full h-2"
            aria-label={`Progress: ${completedStages} of ${stages.length} stages completed`}
          />
          {!compact && (
            <div className="text-sm text-gray-600">
              {progressPercentage === 100 ? 'All stages completed' : 
               progressPercentage === 0 ? 'Getting started' :
               `${Math.round(progressPercentage)}% complete`}
            </div>
          )}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-6">
          {/* Rating Context Summary */}
          {ratingContext && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-blue-600">
                  {ratingContext.availableCarriers}
                </div>
                <div className="text-xs md:text-sm text-gray-600">Available Carriers</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-green-600">
                  {ratingContext.avgCarrierRating.toFixed(1)}
                </div>
                <div className="text-xs md:text-sm text-gray-600">Avg Rating</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-purple-600">
                  {ratingContext.topRatedCarriers}
                </div>
                <div className="text-xs md:text-sm text-gray-600">Top Rated (4.5+)</div>
              </div>
              <div className="text-center">
                <div className="text-lg md:text-2xl font-bold text-orange-600">
                  {ratingContext.ratingThreshold.toFixed(1)}
                </div>
                <div className="text-xs md:text-sm text-gray-600">Min Threshold</div>
              </div>
            </div>
          )}

        {/* Timeline Stages */}
        <div className="space-y-4">
          {stages.map((stage, index) => (
            <div key={stage.id} className="relative">
              {/* Connector Line */}
              {index < stages.length - 1 && (
                <div className={`absolute left-[9px] top-[23px] z-0 w-0.5 h-full ${
                  stage.status === 'completed' ? 'bg-blue-300' : 'bg-gray-200'
                }`} />
              )}

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-1" aria-hidden="true">
                  {getStageIcon(stage.status)}
                </div>

                <div className="flex-grow">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <h3 className="font-semibold text-base md:text-lg leading-tight">
                      {stage.name}
                    </h3>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {stage.timestamp && (
                        <span className="text-xs md:text-sm text-gray-500 whitespace-nowrap">
                          {stage.timestamp.toLocaleDateString()}
                        </span>
                      )}
                      <Badge 
                        variant={stage.status === 'completed' || stage.status === 'current' ? 'default' : 'outline'}
                        className={`text-xs ${
                          stage.status === 'completed' || stage.status === 'current' 
                            ? 'bg-blue-500 text-white' 
                            : 'text-gray-500 border-gray-300'
                        }`}
                      >
                        {stage.status === 'current' ? 'In Progress' : 
                         stage.status === 'completed' ? 'Completed' : 
                         stage.status === 'failed' ? 'Failed' : 'Pending'}
                      </Badge>
                    </div>
                  </div>

                  {/* Rating Source Information */}
                  <div className="mt-2 p-3 bg-gray-50 rounded-md">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        Rating Source: {stage.ratingSource.type.replace(/_/g, ' ')}
                      </span>
                      {stage.ratingSource.rating && (
                        <div className="flex items-center gap-1" role="img" aria-label={`Rating: ${stage.ratingSource.rating.toFixed(1)} stars`}>
                          <Star className="h-4 w-4 text-yellow-500 fill-current" aria-hidden="true" />
                          <span className={`font-semibold ${getRatingColor(stage.ratingSource.rating)}`}>
                            {stage.ratingSource.rating.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Carrier Information */}
                    {stage.carrierInfo && (
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm">
                          Carrier: <strong>{stage.carrierInfo.name}</strong>
                        </span>
                        <div className="flex items-center gap-1" role="img" aria-label={`Carrier rating: ${stage.carrierInfo.rating.toFixed(1)} stars`}>
                          <Star className="h-4 w-4 text-yellow-500 fill-current" aria-hidden="true" />
                          <span className={`font-semibold ${getRatingColor(stage.carrierInfo.rating)}`}>
                            {stage.carrierInfo.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Performance Metrics */}
                    {stage.ratingSource.metrics && (
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div>On-time: {stage.ratingSource.metrics.onTimeRate}%</div>
                        <div>Response: {stage.ratingSource.metrics.responseTime}h</div>
                        <div>Loads: {stage.ratingSource.metrics.totalLoads}</div>
                        <div>Claims: {stage.ratingSource.metrics.damageClaimRate}%</div>
                      </div>
                    )}
                  </div>

                  {/* Substeps */}
                  {stage.substeps && stage.substeps.length > 0 && (
                    <div className="mt-3 ml-4 space-y-2">
                      {stage.substeps.map((substep, subIndex) => (
                        <div key={subIndex} className="flex items-center gap-2 text-sm">
                          <div className={`w-2 h-2 rounded-full ${
                            substep.completed ? 'bg-blue-500' : 'bg-gray-400'
                          }`} />
                          <span className={substep.completed ? 'text-gray-900' : 'text-gray-500'}>
                            {substep.name}
                          </span>
                          {substep.rating && (
                            <div className="flex items-center gap-1 ml-auto">
                              <Star className="h-3 w-3 text-yellow-500 fill-current" />
                              <span className={`text-xs ${getRatingColor(substep.rating)}`}>
                                {substep.rating.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          </div>
        </CardContent>
      )}
    </Card>
  )
}

export default QuoteTimeline