import { NextRequest, NextResponse } from 'next/server'
import { getAvailableCarriersForQuote, requestQuoteFromCarriers } from '@/lib/admin/quote-carriers'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    
    let quoteId: number
    
    // Handle both numeric ID and quote string ID
    if (id.startsWith('QTE-')) {
      const { getQuoteByQuoteId } = await import('@/lib/quotes')
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      quoteId = quote.id
    } else {
      quoteId = parseInt(id)
      if (isNaN(quoteId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }
    
    // Parse filters for carrier selection
    const filters = {
      status: searchParams.get('status') || 'active',
      equipment_type: searchParams.get('equipment_type') || undefined,
      coverage_area: searchParams.get('coverage_area') || undefined,
      performance_level: (searchParams.get('performance_level') as 'high' | 'medium' | 'low') || undefined,
      preferred_only: searchParams.get('preferred_only') === 'true',
      verified_only: searchParams.get('verified_only') === 'true',
      max_response_time: searchParams.get('max_response_time') ? 
        parseInt(searchParams.get('max_response_time')!) : undefined,
      min_rating: searchParams.get('min_rating') ? 
        parseFloat(searchParams.get('min_rating')!) : undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'rating',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50
    }
    
    const { carriers, quote, matchCriteria } = await getAvailableCarriersForQuote(quoteId, filters)
    
    return NextResponse.json({
      success: true,
      carriers,
      quote,
      matchCriteria,
      filters,
      total: carriers.length
    })
  } catch (error) {
    console.error('Get available carriers error:', error)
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
    const { id } = await params
    const data = await request.json()
    
    let quoteId: number
    
    // Handle both numeric ID and quote string ID
    if (id.startsWith('QTE-')) {
      const { getQuoteByQuoteId } = await import('@/lib/quotes')
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      quoteId = quote.id
    } else {
      quoteId = parseInt(id)
      if (isNaN(quoteId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }
    
    const { carrier_ids, message, deadline } = data
    
    // Validate required fields
    if (!carrier_ids || !Array.isArray(carrier_ids) || carrier_ids.length === 0) {
      return NextResponse.json(
        { error: 'At least one carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Validate deadline if provided
    let deadlineDate: Date | undefined
    if (deadline) {
      deadlineDate = new Date(deadline)
      if (isNaN(deadlineDate.getTime())) {
        return NextResponse.json(
          { error: 'Invalid deadline date format' },
          { status: 400 }
        )
      }
      
      // Ensure deadline is in the future
      if (deadlineDate <= new Date()) {
        return NextResponse.json(
          { error: 'Deadline must be in the future' },
          { status: 400 }
        )
      }
    }
    
    const result = await requestQuoteFromCarriers({
      quoteId,
      carrierIds: carrier_ids,
      message: message || '',
      deadline: deadlineDate
    })
    
    return NextResponse.json({
      success: true,
      message: `Quote requests sent to ${result.sentCount} carriers`,
      result: {
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        requestIds: result.requestIds,
        errors: result.errors
      }
    })
  } catch (error) {
    console.error('Request quotes from carriers error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}