import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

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
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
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
    const quote = await prisma.quote.findFirst({
      where: {
        quoteId: quoteId,
        deletedAt: null
      },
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
        },
        carrierRequests: {
          include: {
            carrier: {
              select: {
                id: true,
                name: true,
                rating: true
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
  const hasCarrierRequests = quote.carrierRequests && quote.carrierRequests.length > 0
  const hasCarrierQuotes = quote.carrierQuotes && quote.carrierQuotes.length > 0
  const hasReceivedQuotes = quote.carrierQuotes?.filter((cq: any) => cq.status === 'RECEIVED').length > 0
  const hasSelectedForCustomer = quote.carrierQuotes?.filter((cq: any) => cq.selectedForCustomer === true).length > 0
  const quoteSentToCustomer = quote.totalPrice !== null || quote.pricePerVehicle !== null
  
  // Stage 1: Request Submitted - Always completed if we have any progress
  stages.push({
    id: 'requested',
    name: 'Request Submitted',
    status: (hasCarrierRequests || currentStatus !== 'requested') ? 'completed' : 'current',
    timestamp: quote.requestedAt || quote.createdAt,
    ratingSource: {
      type: 'system_automated'
    }
  })

  // Determine sourcing status first - current when started, completed when carriers contacted
  let sourcingStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (hasCarrierRequests) {
    sourcingStatus = 'completed'
  } else if (currentStatus !== 'requested') {
    // If quote has moved beyond "requested" but no carriers contacted yet, sourcing is "in progress"
    sourcingStatus = 'current'
  }

  // Stage 2: Sourcing Carriers - Always show current data regardless of completion status
  const sourcingSubsteps = []
  const totalContactedCarriers = hasCarrierRequests ? quote.carrierRequests.length : 0
  
  // Always show substeps if we have any carrier requests OR if stage has been activated
  if (hasCarrierRequests) {
    const highRatedCarriers = quote.carrierRequests.filter((cr: any) => 
      parseFloat(cr.carrier.rating.toString()) >= 4.5
    )
    
    // sourcingSubsteps.push({
    //   name: `High-rated carriers contacted (${highRatedCarriers.length})`,
    //   completed: highRatedCarriers.length > 0,
    //   rating: highRatedCarriers.length > 0 
    //     ? Math.max(...highRatedCarriers.map((cr: any) => parseFloat(cr.carrier.rating.toString())))
    //     : undefined
    // })

    sourcingSubsteps.push({
      name: `Total carriers contacted (${totalContactedCarriers})`,
      completed: totalContactedCarriers > 0,
      rating: totalContactedCarriers > 0
        ? quote.carrierRequests.reduce((sum: number, cr: any) => 
            sum + parseFloat(cr.carrier.rating.toString()), 0) / totalContactedCarriers
        : undefined
    })
  }

  stages.push({
    id: 'sourcing',
    name: 'Sourcing Carriers',
    status: sourcingStatus,
    timestamp: quote.sentAt,
    ratingSource: {
      type: 'carrier_performance',
      rating: hasCarrierRequests ? ratingContext.avgCarrierRating : undefined
    },
    substeps: sourcingSubsteps
  })

  // Determine evaluation status first - current when sourcing completed, completed when quotes received
  let evaluationStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (hasReceivedQuotes) {
    evaluationStatus = 'completed'
  } else if (sourcingStatus === 'completed') {
    // When sourcing is completed (carriers contacted), evaluation becomes "in progress"
    evaluationStatus = 'current'
  }

  // Stage 3: Carrier Evaluation - Always show current quote counts regardless of completion
  const receivedQuotes = quote.carrierQuotes?.filter((cq: any) => cq.status === 'RECEIVED') || []
  const evaluationSubsteps = []
  let evaluationCarrier = null
  
  // Always show substeps if we have received quotes OR if evaluation stage has been activated
  if (receivedQuotes.length > 0 || evaluationStatus !== 'pending') {
    const quotesCount = receivedQuotes.length
    evaluationSubsteps.push({
      name: `Total ${quotesCount} quotes received`,
      completed: quotesCount > 0,
      rating: quotesCount > 0
        ? receivedQuotes.reduce((sum: number, cq: any) => 
            sum + parseFloat(cq.carrier.rating.toString()), 0) / quotesCount
        : undefined
    })

    // Find highest rated carrier with quote if quotes exist
    if (receivedQuotes.length > 0) {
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
  }

  stages.push({
    id: 'evaluation',
    name: 'Carrier Evaluation',
    status: evaluationStatus,
    timestamp: quote.respondedAt,
    ratingSource: {
      type: 'admin_review',
      rating: evaluationCarrier?.rating
    },
    substeps: evaluationSubsteps
  })

  // Stage 4: Carrier Assignment - When carrier is selected for customer quote
  const selectedQuote = quote.carrierQuotes?.find((cq: any) => cq.selectedForCustomer === true)
  let assignedCarrier = null
  
  if (selectedQuote) {
    assignedCarrier = {
      id: selectedQuote.carrier.id,
      name: selectedQuote.carrier.name,
      rating: parseFloat(selectedQuote.carrier.rating.toString())
    }
  }

  // Determine assignment status - current when evaluation completed, completed when carrier selected
  let assignmentStatus: 'completed' | 'current' | 'pending' = 'pending'
  if (hasSelectedForCustomer) {
    assignmentStatus = 'completed'
  } else if (evaluationStatus === 'completed') {
    // When evaluation is completed (quotes received), assignment becomes "in progress"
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

  // Stage 5: Final Decision - Quote sent to customer and their response
  const finalSubsteps = []
  if (quoteSentToCustomer) {
    finalSubsteps.push({
      name: 'Quote sent to customer',
      completed: true,
      rating: assignedCarrier?.rating
    })
    
    if (currentStatus === 'accepted' || currentStatus === 'rejected') {
      finalSubsteps.push({
        name: `Customer ${currentStatus === 'accepted' ? 'accepted' : 'rejected'} quote`,
        completed: true,
        rating: currentStatus === 'accepted' ? 5 : 1
      })
    } else {
      finalSubsteps.push({
        name: 'Awaiting customer response',
        completed: false
      })
    }
  }

  let finalStatus: 'completed' | 'current' | 'pending' | 'failed' = 'pending'
  if (currentStatus === 'accepted') {
    finalStatus = 'completed'
  } else if (currentStatus === 'rejected') {
    finalStatus = 'failed'
  } else if (quoteSentToCustomer) {
    finalStatus = 'current'
  } else if (assignmentStatus === 'completed') {
    // When assignment is completed (quote sent), final decision becomes "in progress"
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
    carrierInfo: assignedCarrier,
    substeps: finalSubsteps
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