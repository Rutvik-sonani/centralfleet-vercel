import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

interface CarrierAnalytics {
  performanceMetrics: {
    onTimeDeliveryRate: number
    averageResponseTime: number
    customerSatisfactionScore: number
    damageClaimRate: number
    completedShipments: number
    averageTransitTime: number
  }
  financialMetrics: {
    totalRevenue: number
    averageJobValue: number
    monthlyRevenue: number
    yearToDateRevenue: number
    paymentHistory: {
      onTime: number
      late: number
      outstanding: number
    }
  }
  capacityMetrics: {
    totalCapacity: number
    utilizationRate: number
    averageLoadTime: number
    activeLoads: number
    availableCapacity: number
  }
  trends: {
    revenue: Array<{ period: string; value: number }>
    shipments: Array<{ period: string; value: number }>
    onTimeRate: Array<{ period: string; value: number }>
    responseTime: Array<{ period: string; value: number }>
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const carrierId = params.id
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '6months'
    const dateRange = getDateRange(period)

    // Verify carrier exists
    const carrier = await prisma.carrier.findFirst({
      where: { id: carrierId, deletedAt: null }
    })

    if (!carrier) {
      return NextResponse.json(
        { success: false, error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // For now, return mock data since we haven't set up the full schema yet
    const analytics: CarrierAnalytics = {
      performanceMetrics: {
        onTimeDeliveryRate: 95,
        averageResponseTime: 2.5,
        customerSatisfactionScore: 4.2,
        damageClaimRate: Number(carrier.damageClaimRate) || 0,
        completedShipments: 150,
        averageTransitTime: 3.2
      },
      financialMetrics: {
        totalRevenue: 125000,
        averageJobValue: 833.33,
        monthlyRevenue: 25000,
        yearToDateRevenue: 75000,
        paymentHistory: {
          onTime: 140,
          late: 8,
          outstanding: 2
        }
      },
      capacityMetrics: {
        totalCapacity: carrier.capacity || 0,
        utilizationRate: ((carrier.activeLoads || 0) / (carrier.capacity || 1)) * 100,
        averageLoadTime: 2.5,
        activeLoads: carrier.activeLoads || 0,
        availableCapacity: carrier.availableCapacity || 0
      },
      trends: {
        revenue: [
          { period: '2024-01', value: 12500 },
          { period: '2024-02', value: 14200 },
          { period: '2024-03', value: 13100 },
          { period: '2024-04', value: 15300 },
          { period: '2024-05', value: 16800 },
          { period: '2024-06', value: 15900 }
        ],
        shipments: [
          { period: '2024-01', value: 45 },
          { period: '2024-02', value: 52 },
          { period: '2024-03', value: 48 },
          { period: '2024-04', value: 55 },
          { period: '2024-05', value: 61 },
          { period: '2024-06', value: 58 }
        ],
        onTimeRate: [
          { period: '2024-01', value: 97 },
          { period: '2024-02', value: 95 },
          { period: '2024-03', value: 98 },
          { period: '2024-04', value: 96 },
          { period: '2024-05', value: 94 },
          { period: '2024-06', value: 97 }
        ],
        responseTime: [
          { period: '2024-01', value: 2.1 },
          { period: '2024-02', value: 2.3 },
          { period: '2024-03', value: 1.9 },
          { period: '2024-04', value: 2.0 },
          { period: '2024-05', value: 2.4 },
          { period: '2024-06', value: 1.8 }
        ]
      }
    }

    return NextResponse.json({
      success: true,
      analytics,
      period,
      generatedAt: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error generating carrier analytics:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function getDateRange(period: string) {
  const now = new Date()
  const ranges: Record<string, { from: string; to: string }> = {
    '1month': {
      from: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString(),
      to: now.toISOString()
    },
    '3months': {
      from: new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString(),
      to: now.toISOString()
    },
    '6months': {
      from: new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString(),
      to: now.toISOString()
    },
    '1year': {
      from: new Date(now.getFullYear() - 1, now.getMonth(), 1).toISOString(),
      to: now.toISOString()
    }
  }

  return ranges[period] || ranges['6months']
} 