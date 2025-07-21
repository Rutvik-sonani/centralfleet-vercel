import { prisma } from '@/lib/prisma'

// Types for carrier request operations
export interface CarrierRequestData {
  quoteId: number
  carrierId: string
  requestedAmount?: number
  maxAcceptableAmount?: number
  requestDeadline?: Date
  estimatedResponse?: Date
  pickupFlexibility?: number
  deliveryFlexibility?: number
  requestMessage?: string
  internalNotes?: string
  contactPersonId?: string
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'
  sentByAdminId: number
}

export interface BulkRequestData {
  quoteId: number
  carrierIds: string[]
  requestedAmount?: number
  maxAcceptableAmount?: number
  requestDeadline?: Date
  pickupFlexibility?: number
  deliveryFlexibility?: number
  requestMessage?: string
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'
  sentByAdminId: number
}

export interface CarrierRequestStats {
  totalRequests: number
  sentRequests: number
  respondedRequests: number
  declinedRequests: number
  expiredRequests: number
  averageResponseTime: number
  responseRate: number
}

export interface CarrierPerformanceMetrics {
  carrierId: string
  carrierName: string
  totalRequestsSent: number
  totalResponses: number
  responseRate: number
  averageResponseTimeHours: number
  averageQuoteAmount: number
  quotesSelected: number
  selectionRate: number
  onTimeDeliveryRate: number
  lastRequestDate?: Date
  lastResponseDate?: Date
}

// Generate unique request ID
export function generateRequestId(): string {
  const now = new Date()
  const dateStr = now.getFullYear().toString() + 
                  (now.getMonth() + 1).toString().padStart(2, '0') + 
                  now.getDate().toString().padStart(2, '0')
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `CQR-${dateStr}-${randomStr}`
}

// Create single carrier request
export async function createCarrierRequest(data: CarrierRequestData) {
  try {
    // Validate quote and carrier exist
    const [quote, carrier] = await Promise.all([
      prisma.quote.findUnique({ where: { id: data.quoteId } }),
      prisma.carrier.findUnique({ where: { id: data.carrierId } })
    ])

    if (!quote) {
      throw new Error('Quote not found')
    }

    if (!carrier) {
      throw new Error('Carrier not found')
    }

    // Check if request already exists for this quote-carrier combination
    const existingRequest = await prisma.carrierQuoteRequest.findUnique({
      where: {
        unique_quote_carrier_request: {
          quoteId: data.quoteId,
          carrierId: data.carrierId
        }
      }
    })

    if (existingRequest) {
      throw new Error(`Request already exists for carrier ${carrier.name}`)
    }

    // Create the request
    const carrierRequest = await prisma.carrierQuoteRequest.create({
      data: {
        requestId: generateRequestId(),
        quoteId: data.quoteId,
        carrierId: data.carrierId,
        status: 'SENT',
        priority: data.priority,
        requestedAmount: data.requestedAmount,
        maxAcceptableAmount: data.maxAcceptableAmount,
        requestDeadline: data.requestDeadline,
        estimatedResponse: data.estimatedResponse,
        pickupFlexibility: data.pickupFlexibility,
        deliveryFlexibility: data.deliveryFlexibility,
        requestMessage: data.requestMessage,
        internalNotes: data.internalNotes,
        contactPersonId: data.contactPersonId,
        sentByAdminId: data.sentByAdminId,
        sentAt: new Date(),
        emailStatus: 'PENDING'
      },
      include: {
        quote: {
          select: { quoteId: true }
        },
        carrier: {
          select: { name: true }
        }
      }
    })

    return carrierRequest
  } catch (error) {
    throw new Error(`Failed to create carrier request: ${error.message}`)
  }
}

// Create bulk carrier requests
export async function createBulkCarrierRequests(data: BulkRequestData) {
  try {
    // Validate quote exists
    const quote = await prisma.quote.findUnique({ where: { id: data.quoteId } })
    if (!quote) {
      throw new Error('Quote not found')
    }

    // Validate all carriers exist
    const carriers = await prisma.carrier.findMany({
      where: { id: { in: data.carrierIds } }
    })

    if (carriers.length !== data.carrierIds.length) {
      const foundIds = carriers.map(c => c.id)
      const missingIds = data.carrierIds.filter(id => !foundIds.includes(id))
      throw new Error(`Carriers not found: ${missingIds.join(', ')}`)
    }

    // Check for existing requests
    const existingRequests = await prisma.carrierQuoteRequest.findMany({
      where: {
        quoteId: data.quoteId,
        carrierId: { in: data.carrierIds }
      },
      select: { carrierId: true }
    })

    const existingCarrierIds = existingRequests.map(r => r.carrierId)
    const newCarrierIds = data.carrierIds.filter(id => !existingCarrierIds.includes(id))

    if (newCarrierIds.length === 0) {
      throw new Error('All carriers already have requests for this quote')
    }

    // Create requests for new carriers
    const requestsData = newCarrierIds.map(carrierId => ({
      requestId: generateRequestId(),
      quoteId: data.quoteId,
      carrierId,
      status: 'SENT',
      priority: data.priority,
      requestedAmount: data.requestedAmount,
      maxAcceptableAmount: data.maxAcceptableAmount,
      requestDeadline: data.requestDeadline,
      pickupFlexibility: data.pickupFlexibility,
      deliveryFlexibility: data.deliveryFlexibility,
      requestMessage: data.requestMessage,
      sentByAdminId: data.sentByAdminId,
      sentAt: new Date(),
      emailStatus: 'PENDING'
    }))

    const createdRequests = await prisma.carrierQuoteRequest.createMany({
      data: requestsData,
      skipDuplicates: true
    })

    return {
      created: createdRequests.count,
      skipped: existingCarrierIds.length,
      total: data.carrierIds.length,
      newRequests: requestsData.map(r => r.requestId)
    }
  } catch (error) {
    throw new Error(`Failed to create bulk carrier requests: ${error.message}`)
  }
}

// Get carrier request statistics
export async function getCarrierRequestStats(quoteId?: number, dateFrom?: Date, dateTo?: Date): Promise<CarrierRequestStats> {
  try {
    const whereClause: any = {}
    
    if (quoteId) whereClause.quoteId = quoteId
    if (dateFrom || dateTo) {
      whereClause.sentAt = {}
      if (dateFrom) whereClause.sentAt.gte = dateFrom
      if (dateTo) whereClause.sentAt.lte = dateTo
    }

    const [
      totalRequests,
      sentRequests,
      respondedRequests,
      declinedRequests,
      expiredRequests,
      responseTimeData
    ] = await Promise.all([
      prisma.carrierQuoteRequest.count({ where: whereClause }),
      prisma.carrierQuoteRequest.count({ 
        where: { ...whereClause, status: { in: ['SENT', 'DELIVERED', 'read'] } } 
      }),
      prisma.carrierQuoteRequest.count({ 
        where: { ...whereClause, status: 'RESPONDED' } 
      }),
      prisma.carrierQuoteRequest.count({ 
        where: { ...whereClause, status: 'DECLINED' } 
      }),
      prisma.carrierQuoteRequest.count({ 
        where: { ...whereClause, status: 'EXPIRED' } 
      }),
      prisma.carrierQuoteRequest.findMany({
        where: {
          ...whereClause,
          status: 'RESPONDED',
          responseReceivedAt: { not: null }
        },
        select: {
          sentAt: true,
          responseReceivedAt: true
        }
      })
    ])

    // Calculate average response time in hours
    let averageResponseTime = 0
    if (responseTimeData.length > 0) {
      const totalResponseTimeMs = responseTimeData.reduce((sum, item) => {
        const responseTime = item.responseReceivedAt!.getTime() - item.sentAt.getTime()
        return sum + responseTime
      }, 0)
      averageResponseTime = totalResponseTimeMs / responseTimeData.length / (1000 * 60 * 60) // Convert to hours
    }

    const responseRate = sentRequests > 0 ? (respondedRequests / sentRequests) * 100 : 0

    return {
      totalRequests,
      sentRequests,
      respondedRequests,
      declinedRequests,
      expiredRequests,
      averageResponseTime: parseFloat(averageResponseTime.toFixed(2)),
      responseRate: parseFloat(responseRate.toFixed(2))
    }
  } catch (error) {
    throw new Error(`Failed to get carrier request stats: ${error.message}`)
  }
}

// Get carrier performance metrics
export async function getCarrierPerformanceMetrics(carrierId?: string, dateFrom?: Date, dateTo?: Date): Promise<CarrierPerformanceMetrics[]> {
  try {
    const whereClause: any = {}
    
    if (carrierId) whereClause.carrierId = carrierId
    if (dateFrom || dateTo) {
      whereClause.sentAt = {}
      if (dateFrom) whereClause.sentAt.gte = dateFrom
      if (dateTo) whereClause.sentAt.lte = dateTo
    }

    // Get all requests with related data
    const requests = await prisma.carrierQuoteRequest.findMany({
      where: whereClause,
      include: {
        carrier: {
          select: { name: true, onTimeRate: true }
        },
        carrierQuotes: {
          select: {
            carrierAmount: true,
            selectedForCustomer: true
          }
        }
      },
      orderBy: { sentAt: 'desc' }
    })

    // Group by carrier and calculate metrics
    const carrierMetrics = new Map<string, CarrierPerformanceMetrics>()

    for (const request of requests) {
      const carrierId = request.carrierId
      
      if (!carrierMetrics.has(carrierId)) {
        carrierMetrics.set(carrierId, {
          carrierId,
          carrierName: request.carrier.name,
          totalRequestsSent: 0,
          totalResponses: 0,
          responseRate: 0,
          averageResponseTimeHours: 0,
          averageQuoteAmount: 0,
          quotesSelected: 0,
          selectionRate: 0,
          onTimeDeliveryRate: request.carrier.onTimeRate ? parseFloat(request.carrier.onTimeRate.toString()) : 0,
          lastRequestDate: undefined,
          lastResponseDate: undefined
        })
      }

      const metrics = carrierMetrics.get(carrierId)!
      
      // Update metrics
      metrics.totalRequestsSent++
      
      if (!metrics.lastRequestDate || request.sentAt > metrics.lastRequestDate) {
        metrics.lastRequestDate = request.sentAt
      }

      if (request.status === 'RESPONDED') {
        metrics.totalResponses++
        
        if (request.responseReceivedAt && (!metrics.lastResponseDate || request.responseReceivedAt > metrics.lastResponseDate)) {
          metrics.lastResponseDate = request.responseReceivedAt
        }
      }

      // Process quotes
      for (const quote of request.carrierQuotes) {
        if (quote.selectedForCustomer) {
          metrics.quotesSelected++
        }
      }
    }

    // Calculate derived metrics
    const result: CarrierPerformanceMetrics[] = []
    
    for (const [carrierId, metrics] of carrierMetrics) {
      // Response rate
      metrics.responseRate = metrics.totalRequestsSent > 0 
        ? parseFloat(((metrics.totalResponses / metrics.totalRequestsSent) * 100).toFixed(2))
        : 0

      // Selection rate
      metrics.selectionRate = metrics.totalResponses > 0 
        ? parseFloat(((metrics.quotesSelected / metrics.totalResponses) * 100).toFixed(2))
        : 0

      // Average response time (only for responded requests)
      if (metrics.totalResponses > 0) {
        const respondedRequests = requests.filter(r => 
          r.carrierId === carrierId && 
          r.status === 'RESPONDED' && 
          r.responseReceivedAt
        )
        
        if (respondedRequests.length > 0) {
          const totalResponseTimeMs = respondedRequests.reduce((sum, req) => {
            const responseTime = req.responseReceivedAt!.getTime() - req.sentAt.getTime()
            return sum + responseTime
          }, 0)
          metrics.averageResponseTimeHours = parseFloat(
            (totalResponseTimeMs / respondedRequests.length / (1000 * 60 * 60)).toFixed(2)
          )
        }
      }

      // Average quote amount
      const allQuotes = requests
        .filter(r => r.carrierId === carrierId)
        .flatMap(r => r.carrierQuotes)
      
      if (allQuotes.length > 0) {
        const totalAmount = allQuotes.reduce((sum, quote) => sum + parseFloat(quote.carrierAmount.toString()), 0)
        metrics.averageQuoteAmount = parseFloat((totalAmount / allQuotes.length).toFixed(2))
      }

      result.push(metrics)
    }

    // Sort by response rate descending
    result.sort((a, b) => b.responseRate - a.responseRate)

    return result
  } catch (error) {
    throw new Error(`Failed to get carrier performance metrics: ${error.message}`)
  }
}

// Update request status with validation
export async function updateCarrierRequestStatus(requestId: string, status: string, adminId: number, notes?: string) {
  try {
    const validStatuses = ['DRAFT', 'SENT', 'DELIVERED', 'READ', 'RESPONDED', 'DECLINED', 'EXPIRED', 'CANCELLED']
    
    if (!validStatuses.includes(status.toUpperCase())) {
      throw new Error(`Invalid status: ${status}`)
    }

    const updatedRequest = await prisma.carrierQuoteRequest.update({
      where: { id: requestId },
      data: {
        status: status.toUpperCase(),
        lastActionByAdminId: adminId,
        internalNotes: notes,
        updatedAt: new Date()
      }
    })

    return updatedRequest
  } catch (error) {
    throw new Error(`Failed to update request status: ${error.message}`)
  }
}

// Get requests that need follow-up
export async function getRequestsNeedingFollowUp(daysWithoutResponse = 3, maxFollowUps = 3) {
  try {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysWithoutResponse)

    const requests = await prisma.carrierQuoteRequest.findMany({
      where: {
        status: { in: ['SENT', 'DELIVERED', 'READ'] },
        sentAt: { lte: cutoffDate },
        followUpCount: { lt: maxFollowUps },
        OR: [
          { lastFollowUpAt: null },
          { lastFollowUpAt: { lte: cutoffDate } }
        ]
      },
      include: {
        quote: {
          select: { quoteId: true }
        },
        carrier: {
          select: { name: true, contactEmail: true }
        }
      },
      orderBy: { sentAt: 'asc' }
    })

    return requests
  } catch (error) {
    throw new Error(`Failed to get requests needing follow-up: ${error.message}`)
  }
}

// Mark requests as expired
export async function markExpiredRequests() {
  try {
    const now = new Date()
    
    const expiredRequests = await prisma.carrierQuoteRequest.updateMany({
      where: {
        status: { in: ['SENT', 'DELIVERED', 'READ'] },
        requestDeadline: { lt: now }
      },
      data: {
        status: 'EXPIRED',
        updatedAt: now
      }
    })

    return expiredRequests.count
  } catch (error) {
    throw new Error(`Failed to mark expired requests: ${error.message}`)
  }
}

export default {
  generateRequestId,
  createCarrierRequest,
  createBulkCarrierRequests,
  getCarrierRequestStats,
  getCarrierPerformanceMetrics,
  updateCarrierRequestStatus,
  getRequestsNeedingFollowUp,
  markExpiredRequests
}