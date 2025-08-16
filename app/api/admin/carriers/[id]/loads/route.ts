import { NextRequest, NextResponse } from 'next/server'
import { getCarrierActiveLoads } from '@/lib/admin/carrier-loads'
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
      status: searchParams.get('status') || undefined,
      customer: searchParams.get('customer') || undefined,
      route: searchParams.get('route') || undefined,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'pickup_date',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0
    }
    
    const { loads, total, statistics } = await getCarrierActiveLoads(carrierId, filters)
    
    return NextResponse.json({
      success: true,
      loads,
      total,
      statistics,
      filters
    })
  } catch (error) {
    console.error('Get carrier active loads error:', error)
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
    
    // Validate required fields for load assignment
    const requiredFields = [
      'orderId', 'route', 'vehicle', 'pickupDate', 'deliveryDate', 'customer'
    ]
    
    const missingFields = requiredFields.filter(field => !data[field])
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          missing_fields: missingFields
        },
        { status: 400 }
      )
    }
    
    // Create a mock load assignment (would integrate with actual order system)
    const loadAssignment = {
      id: `LOAD-${Date.now()}`,
      carrierId,
      orderId: data.orderId,
      route: data.route,
      vehicle: data.vehicle,
      status: 'pickup_scheduled',
      pickupDate: data.pickupDate,
      deliveryDate: data.deliveryDate,
      customer: data.customer,
      eta: data.eta,
      createdAt: new Date().toISOString()
    }
    
    return NextResponse.json({
      success: true,
      message: 'Load assigned to carrier successfully',
      load: loadAssignment
    }, { status: 201 })
  } catch (error) {
    console.error('Assign load to carrier error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}