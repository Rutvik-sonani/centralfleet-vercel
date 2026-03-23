
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAuth } from '@/lib/auth'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'

export async function GET(req: NextRequest) {
  try {
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userIdNum = parseInt(user.id)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = req.nextUrl
    const dateRange = searchParams.get("dateRange") || "1year"

    // Resolve active organization context
    const organizationInfo = await getOrganizationInfo(userIdNum)
    const organizationUserIds = await getOrganizationUserIds(userIdNum)
    const organizationWhere = organizationInfo
      ? { organizationId: organizationInfo.organizationId }
      : { userId: { in: organizationUserIds } }

    const now = new Date()
    let startDate: Date

    switch (dateRange) {
      case "30days":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
      case "90days":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        break
      case "6months":
        startDate = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000)
        break
      case "1year":
      default:
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
        break
    }

    // Get comprehensive data from quotes, orders, and invoices
    const quotes = await prisma.quote.findMany({
      where: {
        createdAt: { gte: startDate },
        ...organizationWhere
      },
      include: {
        vehicles: true,
        user: true
      },
      orderBy: { createdAt: "asc" }
    })

    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startDate },
        ...organizationWhere
      },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        },
        vehicle: true
      },
      orderBy: { createdAt: "asc" }
    })

    const invoices = await prisma.invoice.findMany({
      where: {
        createdAt: { gte: startDate },
        ...organizationWhere
      },
      include: {
        order: {
          include: {
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: "asc" }
    })

    // Process the analytics data
    const analyticsData = processAnalyticsData(quotes, orders, invoices, startDate, now)

    return NextResponse.json(analyticsData)
  } catch (error) {
    console.error("Analytics API Error:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return NextResponse.json({ error: "Internal Server Error", details: errorMessage }, { status: 500 });
  }
}

function processAnalyticsData(quotes: any[], orders: any[], invoices: any[], startDate: Date, endDate: Date) {
  // 1. Monthly Shipment Volumes (based on quotes)
  const monthlyShipments = quotes.reduce((acc, quote) => {
    const date = new Date(quote.createdAt)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    
    if (!acc[monthKey]) {
      acc[monthKey] = { month: monthName, shipments: 0 }
    }
    acc[monthKey].shipments += quote.vehicles?.length || 1
    return acc
  }, {} as Record<string, { month: string; shipments: number }>)

  // 2. Delivery Performance (mock data for now since we don't have actual delivery tracking)
  const deliveryTimes = Object.keys(monthlyShipments).map(key => ({
    month: monthlyShipments[key].month,
    avgDays: Math.floor(Math.random() * 3) + 5 // 5-7 days average
  }))

  // 3. Cost Trends (based on invoices)
  const costTrends = invoices.reduce((acc, invoice) => {
    const date = new Date(invoice.createdAt)
    const quarter = `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`
    
    if (!acc[quarter]) {
      acc[quarter] = { quarter, cost: 0, count: 0 }
    }
    acc[quarter].cost += parseFloat(invoice.totalAmount || '0')
    acc[quarter].count += 1
    return acc
  }, {} as Record<string, { quarter: string; cost: number; count: number }>)

  // Calculate average cost per quarter
  const avgCostTrends = Object.values(costTrends).map(trend => ({
    quarter: trend.quarter,
    cost: trend.count > 0 ? Math.round(trend.cost / trend.count) : 0
  }))

  // 4. Payment Status Distribution
  const paymentStatusCounts = invoices.reduce((acc, invoice) => {
    const status = invoice.status || 'unpaid'
    acc[status] = (acc[status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const totalInvoices = invoices.length
  const onTimePercentage = totalInvoices > 0 ? 
    Math.round(((paymentStatusCounts.paid || 0) / totalInvoices) * 100) : 85

  // 5. Location Analysis
  const pickupLocations = quotes.reduce((acc, quote) => {
    const city = quote.pickupCity || 'Unknown'
    acc[city] = (acc[city] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const deliveryLocations = quotes.reduce((acc, quote) => {
    const city = quote.deliveryCity || 'Unknown'
    acc[city] = (acc[city] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const formatLocations = (locations: Record<string, number>) => {
    const total = Object.values(locations).reduce((sum, count) => sum + count, 0)
    if (total === 0) return []
    return Object.entries(locations)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value]) => ({ name, value: Math.round((value / total) * 100) }))
  }

  // 6. Popular Routes
  const popularRoutes = quotes.reduce((acc, quote) => {
    if (quote.pickupCity && quote.deliveryCity) {
      const route = `${quote.pickupCity}, ${quote.pickupState} → ${quote.deliveryCity}, ${quote.deliveryState}`
      acc[route] = (acc[route] || 0) + (quote.vehicles?.length || 1)
    }
    return acc
  }, {} as Record<string, number>)

  const sortedPopularRoutes = Object.entries(popularRoutes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([route, shipments]) => ({ route, shipments }))

  // 7. Key Metrics
  const totalRevenue = invoices.reduce((sum, invoice) => sum + parseFloat(invoice.totalAmount || '0'), 0)
  const avgDeliveryTime = deliveryTimes.reduce((sum, item) => sum + item.avgDays, 0) / (deliveryTimes.length || 1)
  const bestRoute = sortedPopularRoutes.length > 0 ? sortedPopularRoutes[0].route : "No routes available"
  
  // Mock savings calculation (you can implement actual logic based on your pricing model)
  const totalSavings = Math.round(totalRevenue * 0.15) // Assume 15% savings

  return {
    monthlyShipments: Object.values(monthlyShipments).sort((a, b) => a.month.localeCompare(b.month)),
    deliveryTimes: deliveryTimes.sort((a, b) => a.month.localeCompare(b.month)),
    costTrends: avgCostTrends.sort((a, b) => a.quarter.localeCompare(b.quarter)),
    pickupLocations: formatLocations(pickupLocations),
    deliveryLocations: formatLocations(deliveryLocations),
    popularRoutes: sortedPopularRoutes,
    keyMetrics: {
      overallAverage: Math.round(avgDeliveryTime * 10) / 10,
      bestRoute: bestRoute,
      totalSavings: totalSavings,
      onTimePercentage: onTimePercentage,
      totalRevenue: Math.round(totalRevenue),
      totalQuotes: quotes.length,
      totalOrders: orders.length,
      totalInvoices: invoices.length
    }
  }
}
