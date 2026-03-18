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
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const baseWhere = { deletedAt: null as Date | null }
    
    // Total rates count from Rate model
    const totalRates = await prisma.rate.count({ where: baseWhere })
    
    // Active rates (valid or no expiry)
    const activeRates = await prisma.rate.count({
      where: {
        ...baseWhere,
        OR: [
          { validUntil: null },
          { validUntil: { gt: now } }
        ]
      }
    })

    // Fresh rates (created in last 24 hours)
    const freshQuotes = await prisma.rate.count({
      where: {
        ...baseWhere,
        createdAt: {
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

    // Success rate: percentage of rates created in last 30 days that are still active
    const totalRatesLast30 = await prisma.rate.count({
      where: {
        ...baseWhere,
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    })

    const successfulRatesLast30 = await prisma.rate.count({
      where: {
        ...baseWhere,
        createdAt: {
          gte: thirtyDaysAgo
        },
        OR: [
          { validUntil: null },
          { validUntil: { gt: now } }
        ]
      }
    })

    const successRate = totalRatesLast30 > 0 ? Math.round((successfulRatesLast30 / totalRatesLast30) * 100) : 0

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
