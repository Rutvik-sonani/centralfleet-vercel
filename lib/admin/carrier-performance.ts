import { prisma } from '@/lib/prisma'

export interface CarrierPerformanceFilters {
  period?: 'monthly' | 'weekly' | 'daily'
  months?: number
  start_date?: string
  end_date?: string
  metric?: 'shipments' | 'revenue' | 'ontime' | 'response'
}

export interface CarrierPerformanceMetrics {
  period: string // e.g., "2025-01", "2025-W03", "2025-01-15"
  shipments: number
  revenue: number
  onTimeRate: number
  avgResponseTime: number // in hours
  completionRate: number
  customerSatisfaction?: number
  damageRate: number
  totalDistance?: number
  fuelEfficiency?: number
}

export interface CarrierPerformanceSummary {
  totalShipments: number
  totalRevenue: number
  avgOnTimeRate: number
  avgResponseTime: number
  completionRate: number
  trendAnalysis: {
    shipmentsTrend: 'up' | 'down' | 'stable'
    revenueTrend: 'up' | 'down' | 'stable'
    onTimeTrend: 'up' | 'down' | 'stable'
    responseTrend: 'up' | 'down' | 'stable'
  }
  benchmarks: {
    industryAvgOnTime: number
    industryAvgResponse: number
    ranking?: {
      position: number
      totalCarriers: number
      percentile: number
    }
  }
}

export interface CarrierPerformanceData {
  metrics: CarrierPerformanceMetrics[]
  summary: CarrierPerformanceSummary
  alerts: Array<{
    type: 'warning' | 'critical' | 'info'
    message: string
    metric: string
    value: number
    threshold: number
  }>
}

// Get carrier performance data
export async function getCarrierPerformance(
  carrierId: string,
  filters: CarrierPerformanceFilters = {}
): Promise<CarrierPerformanceData> {
  try {
    const period = filters.period || 'monthly'
    const months = filters.months || 12
    
    // Calculate date range
    const endDate = filters.end_date ? new Date(filters.end_date) : new Date()
    const startDate = filters.start_date ? 
      new Date(filters.start_date) : 
      new Date(endDate.getTime() - (months * 30 * 24 * 60 * 60 * 1000))
    
    // Get orders for this carrier within the date range
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { carrierName: { contains: carrierId, mode: 'insensitive' } },
          { carrierEmail: { contains: carrierId, mode: 'insensitive' } }
        ],
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        quote: {
          include: {
            user: true,
            vehicles: true
          }
        }
      }
    })
    
    // Group orders by period
    const groupedData = groupOrdersByPeriod(orders, period)
    
    // Calculate metrics for each period
    const metrics: CarrierPerformanceMetrics[] = Object.entries(groupedData).map(([periodKey, periodOrders]) => {
      return calculatePeriodMetrics(periodKey, periodOrders as any[])
    }).sort((a, b) => a.period.localeCompare(b.period))
    
    // Calculate summary statistics
    const summary = calculatePerformanceSummary(metrics, orders)
    
    // Generate performance alerts
    const alerts = generatePerformanceAlerts(metrics, summary)
    
    return {
      metrics,
      summary,
      alerts
    }
  } catch (error) {
    console.error('Error getting carrier performance:', error)
    return {
      metrics: [],
      summary: {
        totalShipments: 0,
        totalRevenue: 0,
        avgOnTimeRate: 0,
        avgResponseTime: 0,
        completionRate: 0,
        trendAnalysis: {
          shipmentsTrend: 'stable',
          revenueTrend: 'stable',
          onTimeTrend: 'stable',
          responseTrend: 'stable'
        },
        benchmarks: {
          industryAvgOnTime: 92,
          industryAvgResponse: 4.2
        }
      },
      alerts: []
    }
  }
}

// Helper function to group orders by period
function groupOrdersByPeriod(orders: any[], period: 'monthly' | 'weekly' | 'daily'): Record<string, any[]> {
  const grouped: Record<string, any[]> = {}
  
  orders.forEach(order => {
    const date = new Date(order.createdAt)
    let key: string
    
    switch (period) {
      case 'monthly':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        break
      case 'weekly':
        const week = getWeekNumber(date)
        key = `${date.getFullYear()}-W${String(week).padStart(2, '0')}`
        break
      case 'daily':
        key = date.toISOString().split('T')[0]
        break
      default:
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    }
    
    if (!grouped[key]) {
      grouped[key] = []
    }
    grouped[key].push(order)
  })
  
  return grouped
}

// Helper function to calculate metrics for a period
function calculatePeriodMetrics(periodKey: string, orders: any[]): CarrierPerformanceMetrics {
  const totalShipments = orders.length
  const totalRevenue = orders.reduce((sum, order) => sum + (Number(order.quote.totalPrice) || 0), 0)
  
  // Calculate on-time rate
  const deliveredOrders = orders.filter(o => o.status === 'DELIVERED' && o.estimatedDeliveryDate && o.actualDeliveryDate)
  const onTimeDeliveries = deliveredOrders.filter(order => {
    const estimated = new Date(order.estimatedDeliveryDate)
    const actual = new Date(order.actualDeliveryDate)
    return actual <= estimated
  })
  const onTimeRate = deliveredOrders.length > 0 ? (onTimeDeliveries.length / deliveredOrders.length) * 100 : 0
  
  // Calculate average response time (mock data - would need actual response tracking)
  const avgResponseTime = 2.1 + (Math.random() * 1.5) // Mock: 2.1-3.6 hours
  
  // Calculate completion rate
  const completedOrders = orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.status))
  const completionRate = orders.length > 0 ? (completedOrders.length / orders.length) * 100 : 0
  
  // Calculate damage rate
  const damageRate = Math.random() * 0.5 // Mock: 0-0.5%
  
  return {
    period: periodKey,
    shipments: totalShipments,
    revenue: totalRevenue,
    onTimeRate: Math.round(onTimeRate * 10) / 10,
    avgResponseTime: Math.round(avgResponseTime * 10) / 10,
    completionRate: Math.round(completionRate * 10) / 10,
    damageRate: Math.round(damageRate * 100) / 100,
    customerSatisfaction: 4.2 + (Math.random() * 0.6), // Mock: 4.2-4.8
    totalDistance: totalShipments * (150 + Math.random() * 200), // Mock distance
    fuelEfficiency: 6.5 + (Math.random() * 1.0) // Mock: 6.5-7.5 mpg
  }
}

// Helper function to calculate performance summary
function calculatePerformanceSummary(metrics: CarrierPerformanceMetrics[], orders: any[]): CarrierPerformanceSummary {
  const totalShipments = metrics.reduce((sum, m) => sum + m.shipments, 0)
  const totalRevenue = metrics.reduce((sum, m) => sum + m.revenue, 0)
  const avgOnTimeRate = metrics.length > 0 ? 
    metrics.reduce((sum, m) => sum + m.onTimeRate, 0) / metrics.length : 0
  const avgResponseTime = metrics.length > 0 ?
    metrics.reduce((sum, m) => sum + m.avgResponseTime, 0) / metrics.length : 0
  
  // Calculate completion rate
  const completedOrders = orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.status))
  const completionRate = orders.length > 0 ? (completedOrders.length / orders.length) * 100 : 0
  
  // Calculate trends (compare last 3 months to previous 3 months)
  const recentMetrics = metrics.slice(-3)
  const previousMetrics = metrics.slice(-6, -3)
  
  const trendAnalysis = {
    shipmentsTrend: calculateTrend(previousMetrics, recentMetrics, 'shipments'),
    revenueTrend: calculateTrend(previousMetrics, recentMetrics, 'revenue'),
    onTimeTrend: calculateTrend(previousMetrics, recentMetrics, 'onTimeRate'),
    responseTrend: calculateTrend(previousMetrics, recentMetrics, 'avgResponseTime', true) // Reverse for response time
  }
  
  return {
    totalShipments,
    totalRevenue,
    avgOnTimeRate: Math.round(avgOnTimeRate * 10) / 10,
    avgResponseTime: Math.round(avgResponseTime * 10) / 10,
    completionRate: Math.round(completionRate * 10) / 10,
    trendAnalysis,
    benchmarks: {
      industryAvgOnTime: 92.0,
      industryAvgResponse: 4.2,
      ranking: {
        position: 15,
        totalCarriers: 100,
        percentile: 85
      }
    }
  }
}

// Helper function to calculate trend direction
function calculateTrend(
  previous: CarrierPerformanceMetrics[], 
  recent: CarrierPerformanceMetrics[], 
  metric: keyof CarrierPerformanceMetrics,
  reverse: boolean = false
): 'up' | 'down' | 'stable' {
  if (previous.length === 0 || recent.length === 0) return 'stable'
  
  const prevAvg = previous.reduce((sum, m) => sum + (m[metric] as number), 0) / previous.length
  const recentAvg = recent.reduce((sum, m) => sum + (m[metric] as number), 0) / recent.length
  
  const diff = recentAvg - prevAvg
  const threshold = prevAvg * 0.05 // 5% threshold
  
  if (Math.abs(diff) < threshold) return 'stable'
  
  if (reverse) {
    return diff > 0 ? 'down' : 'up' // For metrics where lower is better (response time)
  } else {
    return diff > 0 ? 'up' : 'down'
  }
}

// Helper function to generate performance alerts
function generatePerformanceAlerts(
  metrics: CarrierPerformanceMetrics[], 
  summary: CarrierPerformanceSummary
): Array<{ type: 'warning' | 'critical' | 'info'; message: string; metric: string; value: number; threshold: number }> {
  const alerts: Array<{ type: 'warning' | 'critical' | 'info'; message: string; metric: string; value: number; threshold: number }> = []
  
  // On-time rate alerts
  if (summary.avgOnTimeRate < 85) {
    alerts.push({
      type: 'critical',
      message: 'On-time delivery rate is critically low',
      metric: 'onTimeRate',
      value: summary.avgOnTimeRate,
      threshold: 85
    })
  } else if (summary.avgOnTimeRate < 90) {
    alerts.push({
      type: 'warning',
      message: 'On-time delivery rate is below industry standard',
      metric: 'onTimeRate',
      value: summary.avgOnTimeRate,
      threshold: 90
    })
  }
  
  // Response time alerts
  if (summary.avgResponseTime > 6) {
    alerts.push({
      type: 'critical',
      message: 'Average response time is too high',
      metric: 'responseTime',
      value: summary.avgResponseTime,
      threshold: 6
    })
  } else if (summary.avgResponseTime > 4) {
    alerts.push({
      type: 'warning',
      message: 'Response time is above industry average',
      metric: 'responseTime',
      value: summary.avgResponseTime,
      threshold: 4
    })
  }
  
  // Positive performance alerts
  if (summary.avgOnTimeRate >= 95) {
    alerts.push({
      type: 'info',
      message: 'Excellent on-time delivery performance',
      metric: 'onTimeRate',
      value: summary.avgOnTimeRate,
      threshold: 95
    })
  }
  
  return alerts
}

// Helper function to get week number
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}