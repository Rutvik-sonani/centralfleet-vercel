import { NextRequest, NextResponse } from 'next/server'
import { getCarrierQuotes, createCarrierQuote } from '@/lib/admin/carrier-quotes'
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
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0
    }
    
    const { quotes, total, statistics } = await getCarrierQuotes(carrierId, filters)
    
    return NextResponse.json({
      success: true,
      quotes,
      total,
      statistics,
      filters
    })
  } catch (error) {
    console.error('Get carrier quotes error:', error)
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
    
    // Validate required fields for quote creation
    const requiredFields = [
      'quoteId', 'pricePerVehicle', 'totalPrice', 'responseTime'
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
    
    // Validate quote exists
    const { getQuoteById } = await import('@/lib/quotes')
    const originalQuote = await getQuoteById(parseInt(data.quoteId))
    if (!originalQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }
    
    const quoteData = {
      carrierId,
      quoteId: parseInt(data.quoteId),
      pricePerVehicle: parseFloat(data.pricePerVehicle),
      totalPrice: parseFloat(data.totalPrice),
      responseTime: data.responseTime,
      validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
      notes: data.notes || '',
      estimatedPickupDate: data.estimatedPickupDate ? new Date(data.estimatedPickupDate) : undefined,
      estimatedDeliveryDate: data.estimatedDeliveryDate ? new Date(data.estimatedDeliveryDate) : undefined
    }
    
    const carrierQuote = await createCarrierQuote(quoteData)
    
    if (!carrierQuote) {
      return NextResponse.json(
        { error: 'Failed to create carrier quote' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Carrier quote created successfully',
      carrierQuote
    }, { status: 201 })
  } catch (error) {
    console.error('Create carrier quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}