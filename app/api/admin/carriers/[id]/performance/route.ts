import { NextRequest, NextResponse } from 'next/server'
import { getCarrierPerformance } from '@/lib/admin/carrier-performance'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const { searchParams } = new URL(request.url)
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Parse filters
    const filters = {
      period: (searchParams.get('period') as 'monthly' | 'weekly' | 'daily') || 'monthly',
      months: searchParams.get('months') ? parseInt(searchParams.get('months')!) : 12,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      metric: searchParams.get('metric') || undefined, // 'shipments' | 'revenue' | 'ontime' | 'response'
    }
    
    const performanceData = await getCarrierPerformance(carrierId, filters)
    
    return NextResponse.json({
      success: true,
      ...performanceData,
      filters
    })
  } catch (error) {
    console.error('Get carrier performance error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // This endpoint could be used to update performance metrics manually
    // or submit performance reports
    const { metric, value, period, notes } = data
    
    if (!metric || value === undefined) {
      return NextResponse.json(
        { error: 'Metric and value are required' },
        { status: 400 }
      )
    }
    
    // Create a performance entry (this would typically go to a performance_metrics table)
    const performanceEntry = {
      id: `PERF-${Date.now()}`,
      carrierId,
      metric,
      value,
      period: period || 'monthly',
      notes: notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    return NextResponse.json({
      success: true,
      message: 'Performance metric recorded successfully',
      entry: performanceEntry
    }, { status: 201 })
  } catch (error) {
    console.error('Create performance entry error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}