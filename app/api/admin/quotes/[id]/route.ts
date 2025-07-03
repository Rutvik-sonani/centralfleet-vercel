import { NextRequest, NextResponse } from 'next/server'
import { updateQuoteStatus, updateQuotePricing, deleteQuote } from '@/lib/admin/quotes'
import { getQuoteById } from '@/lib/quotes'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = parseInt(params.id)
    if (isNaN(quoteId)) {
      return NextResponse.json(
        { error: 'Invalid quote ID' },
        { status: 400 }
      )
    }
    
    const quote = await getQuoteById(quoteId)
    
    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      quote
    })
  } catch (error) {
    console.error('Admin get quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = parseInt(params.id)
    if (isNaN(quoteId)) {
      return NextResponse.json(
        { error: 'Invalid quote ID' },
        { status: 400 }
      )
    }
    
    const data = await request.json()
    const { action, status, pricing, admin_notes } = data
    
    let updatedQuote = null
    
    if (action === 'update_status') {
      if (!status) {
        return NextResponse.json(
          { error: 'Status is required' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['requested', 'sent', 'accepted', 'rejected']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      updatedQuote = await updateQuoteStatus(quoteId, status, admin_notes)
    } else if (action === 'update_pricing') {
      if (!pricing || !pricing.price_per_vehicle || !pricing.total_price || !pricing.valid_until) {
        return NextResponse.json(
          { error: 'Complete pricing information is required' },
          { status: 400 }
        )
      }
      
      updatedQuote = await updateQuotePricing(quoteId, pricing)
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }
    
    if (!updatedQuote) {
      return NextResponse.json(
        { error: 'Failed to update quote or quote not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      quote: updatedQuote,
      message: `Quote ${action.replace('_', ' ')} successfully`
    })
  } catch (error) {
    console.error('Admin update quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = parseInt(params.id)
    if (isNaN(quoteId)) {
      return NextResponse.json(
        { error: 'Invalid quote ID' },
        { status: 400 }
      )
    }
    
    const deleted = await deleteQuote(quoteId)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete quote or quote not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Quote deleted successfully'
    })
  } catch (error) {
    console.error('Admin delete quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}