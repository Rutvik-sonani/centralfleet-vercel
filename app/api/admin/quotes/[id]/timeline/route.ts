import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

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

// GET /api/admin/quotes/[id]/timeline
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuth()
    
    if (!user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const resolvedParams = await params
    const quoteId = resolvedParams.id
    if (!quoteId) {
      return NextResponse.json(
        { success: false, error: 'Invalid quote ID' },
        { status: 400 }
      )
    }

    // Get quote with related data
    const quote = await prisma.quote.findUnique({
      where: { quoteId: quoteId },
      include: {
        carrierQuotes: {
          include: {
            carrier: {
              select: {
                id: true,
                name: true,
                rating: true,
                onTimeRate: true,
                avgResponseTime: true,
                totalLoads: true,
                damageClaimRate: true
              }
            }
          }
        }
      }
    })

    if (!quote) {
      return NextResponse.json(
        { success: false, error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Get all available carriers for context
    const allCarriers = await prisma.carrier.findMany({
      where: { status: 'ACTIVE' },
      select: {
        rating: true
      }
    })

    const ratingContext = {
      availableCarriers: allCarriers.length,
      avgCarrierRating: allCarriers.length > 0 
        ? allCarriers.reduce((sum, c) => sum + parseFloat(c.rating.toString()), 0) / allCarriers.length
        : 0,
      topRatedCarriers: allCarriers.filter(c => parseFloat(c.rating.toString()) >= 4.5).length,
      ratingThreshold: 3.5 // configurable threshold
    }

    // Generate timeline stages based on quote status and rating sources
    const stages: TimelineStage[] = generateTimelineStages(quote, ratingContext)

    return NextResponse.json({
      success: true,
      data: {
        quoteId: quote.quoteId,
        currentStage: quote.status,
        stages,
        ratingContext
      }
    })

  } catch (error) {
    console.error('Timeline fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch timeline' },
      { status: 500 }
    )
  }
}

function generateTimelineStages(quote: any, ratingContext: any): TimelineStage[] {
  const stages: TimelineStage[] = []
  const currentStatus = quote.status
  
  // Determine actual progression based on data availability
  const hasCarrierQuotes = quote.carrierQuotes && quote.carrierQuotes.length > 0
  const hasReceivedQuotes = quote.carrierQuotes?.filter((cq: any) => cq.status === 'RECEIVED').length > 0
  const hasSelectedCarrier = quote.carrierQuotes?.filter((cq: any) => cq.status === 'SELECTED').length > 0
  
  // Stage 1: Request Submitted - Always completed if we have any progress
  stages.push({
    id: 'requested',
    name: 'Request Submitted',
    status: (hasCarrierQuotes || currentStatus !== 'requested') ? 'completed' : 'current',
    timestamp: quote.requestedAt || quote.createdAt,
    ratingSource: {
      type: 'system_automated'
    }
  })

  // Stage 2: Sourcing Carriers
  const sourcingSubsteps = []
  if (quote.carrierQuotes?.length > 0) {
    const highRatedCarriers = quote.carrierQuotes.filter((cq: any) => 
      parseFloat(cq.carrier.rating.toString()) >= 4.5
    )
    
    sourcingSubsteps.push({
      name: `High-rated carriers contacted (${highRatedCarriers.length})`,
      completed: highRatedCarriers.length > 0,
      rating: highRatedCarriers.length > 0 
        ? Math.max(...highRatedCarriers.map((cq: any) => parseFloat(cq.carrier.rating.toString())))
        : undefined
    })

    sourcingSubsteps.push({
      name: `Total carriers contacted (${quote.carrierQuotes.length})`,
      completed: quote.carrierQuotes.length > 0,
      rating: quote.carrierQuotes.length > 0
        ? quote.carrierQuotes.reduce((sum: number, cq: any) => 
            sum + parseFloat(cq.carrier.rating.toString()), 0) / quote.carrierQuotes.length
        : undefined
    })
  }

  // Determine sourcing status based on actual data
  let sourcingStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (hasReceivedQuotes || hasSelectedCarrier) {
    sourcingStatus = 'completed'
  } else if (hasCarrierQuotes) {
    sourcingStatus = 'current'
  }

  stages.push({
    id: 'sourcing',
    name: 'Sourcing Carriers',
    status: sourcingStatus,
    timestamp: quote.sentAt,
    ratingSource: {
      type: 'carrier_performance',
      rating: hasCarrierQuotes ? ratingContext.avgCarrierRating : undefined
    },
    substeps: sourcingSubsteps
  })

  // Stage 3: Carrier Evaluation
  const receivedQuotes = quote.carrierQuotes?.filter((cq: any) => cq.status === 'RECEIVED') || []
  let evaluationCarrier = null
  
  if (receivedQuotes.length > 0) {
    // Find highest rated carrier with quote
    const bestCarrier = receivedQuotes.reduce((best: any, current: any) => {
      const currentRating = parseFloat(current.carrier.rating.toString())
      const bestRating = parseFloat(best.carrier.rating.toString())
      return currentRating > bestRating ? current : best
    })
    
    evaluationCarrier = {
      id: bestCarrier.carrier.id,
      name: bestCarrier.carrier.name,
      rating: parseFloat(bestCarrier.carrier.rating.toString())
    }
  }

  // Determine evaluation status based on received quotes
  let evaluationStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (hasSelectedCarrier) {
    evaluationStatus = 'completed'
  } else if (hasReceivedQuotes) {
    evaluationStatus = 'current'
  }

  stages.push({
    id: 'evaluation',
    name: 'Carrier Evaluation',
    status: evaluationStatus,
    timestamp: quote.respondedAt,
    ratingSource: {
      type: 'admin_review',
      rating: evaluationCarrier?.rating,
      metrics: evaluationCarrier ? {
        onTimeRate: parseFloat(receivedQuotes[0]?.carrier.onTimeRate.toString() || '0'),
        responseTime: parseFloat(receivedQuotes[0]?.carrier.avgResponseTime.toString() || '0'),
        totalLoads: receivedQuotes[0]?.carrier.totalLoads || 0,
        damageClaimRate: parseFloat(receivedQuotes[0]?.carrier.damageClaimRate.toString() || '0')
      } : undefined
    },
    carrierInfo: evaluationCarrier
  })

  // Stage 4: Carrier Assignment
  const selectedQuote = quote.carrierQuotes?.find((cq: any) => cq.status === 'SELECTED')
  let assignedCarrier = null
  
  if (selectedQuote) {
    assignedCarrier = {
      id: selectedQuote.carrier.id,
      name: selectedQuote.carrier.name,
      rating: parseFloat(selectedQuote.carrier.rating.toString())
    }
  }

  // Determine assignment status
  let assignmentStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (currentStatus === 'accepted' || currentStatus === 'rejected') {
    assignmentStatus = 'completed'
  } else if (hasSelectedCarrier) {
    assignmentStatus = 'current'
  }

  stages.push({
    id: 'assignment',
    name: 'Carrier Assignment',
    status: assignmentStatus,
    ratingSource: {
      type: 'admin_review',
      rating: assignedCarrier?.rating,
      metrics: assignedCarrier ? {
        onTimeRate: parseFloat(selectedQuote.carrier.onTimeRate.toString()),
        responseTime: parseFloat(selectedQuote.carrier.avgResponseTime.toString()),
        totalLoads: selectedQuote.carrier.totalLoads,
        damageClaimRate: parseFloat(selectedQuote.carrier.damageClaimRate.toString())
      } : undefined
    },
    carrierInfo: assignedCarrier
  })

  // Stage 5: Final Decision
  let finalStatus: 'completed' | 'current' | 'pending' | 'failed' = 'pending'
  if (currentStatus === 'accepted') {
    finalStatus = 'completed'
  } else if (currentStatus === 'rejected') {
    finalStatus = 'failed'
  } else if (hasSelectedCarrier) {
    finalStatus = 'current'
  }

  stages.push({
    id: 'decision',
    name: 'Final Decision',
    status: finalStatus,
    ratingSource: {
      type: 'system_automated',
      rating: assignedCarrier?.rating
    },
    carrierInfo: assignedCarrier
  })

  return stages
}

function getStageStatus(stageStatus: string, currentStatus: string): 'completed' | 'current' | 'pending' | 'failed' {
  // Use the actual database mapped values (lowercase with underscores)
  const statusOrder = ['requested', 'sent', 'sourcing_rates', 'ready_for_review', 'carrier_assigned', 'accepted']
  const stageMap: { [key: string]: string } = {
    'REQUESTED': 'requested',
    'SENT': 'sent', 
    'SOURCING_RATES': 'sourcing_rates',
    'READY_FOR_REVIEW': 'ready_for_review',
    'CARRIER_ASSIGNED': 'carrier_assigned',
    'ACCEPTED': 'accepted'
  }
  
  const mappedStageStatus = stageMap[stageStatus] || stageStatus.toLowerCase()
  const currentIndex = statusOrder.indexOf(currentStatus)
  const stageIndex = statusOrder.indexOf(mappedStageStatus)
  
  // Handle rejection status
  if (currentStatus === 'rejected') {
    return stageIndex <= currentIndex ? 'failed' : 'pending'
  }
  
  // Special handling for REQUESTED - it should always be completed once we move past it
  if (mappedStageStatus === 'requested' && currentIndex > 0) {
    return 'completed'
  }
  
  // Normal status progression
  if (stageIndex < currentIndex) return 'completed'
  if (stageIndex === currentIndex) return 'current'
  return 'pending'
}