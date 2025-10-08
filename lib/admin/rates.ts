import { prisma } from '@/lib/prisma'

export interface RateStats {
  total_rates: number
  active_rates: number
  fresh_quotes: number
  avg_response_time: number
  success_rate: number
}

export async function getRateStats(): Promise<RateStats> {
  try {
    const now = new Date()
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    
    // Total rates count
    const totalRates = await prisma.carrierQuote.count()
    
    // Active rates (valid and not used)
    const activeRates = await prisma.carrierQuote.count({
      where: {
        selectedForCustomer: false,
        validUntil: {
          gt: now
        }
      }
    })

    // Fresh quotes (received in last 24 hours)
    const freshQuotes = await prisma.carrierQuote.count({
      where: {
        receivedAt: {
          gte: yesterday
        }
      }
    })

    // Calculate average response time
    const recentRequests = await prisma.carrierQuoteRequest.findMany({
      where: {
        sentAt: {
          gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        },
        responseReceivedAt: {
          not: null
        }
      },
      select: {
        sentAt: true,
        responseReceivedAt: true
      },
      take: 100
    })

    let avgResponseTime = 2 // Default 2 hours
    if (recentRequests.length > 0) {
      const totalResponseTime = recentRequests.reduce((sum, request) => {
        if (request.responseReceivedAt) {
          const responseTime = request.responseReceivedAt.getTime() - request.sentAt.getTime()
          return sum + responseTime
        }
        return sum
      }, 0)
      
      avgResponseTime = Math.round(totalResponseTime / recentRequests.length / (1000 * 60 * 60)) // Convert to hours
    }

    // Calculate success rate (quotes that received responses)
    const totalRequests = await prisma.carrierQuoteRequest.count({
      where: {
        sentAt: {
          gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      }
    })

    const successfulRequests = await prisma.carrierQuoteRequest.count({
      where: {
        sentAt: {
          gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        },
        responseReceivedAt: {
          not: null
        }
      }
    })

    const successRate = totalRequests > 0 ? Math.round((successfulRequests / totalRequests) * 100) : 0

    return {
      total_rates: totalRates,
      active_rates: activeRates,
      fresh_quotes: freshQuotes,
      avg_response_time: avgResponseTime,
      success_rate: successRate
    }
  } catch (error) {
    console.error('Error getting rate stats:', error)
    return {
      total_rates: 0,
      active_rates: 0,
      fresh_quotes: 0,
      avg_response_time: 0,
      success_rate: 0
    }
  }
}
