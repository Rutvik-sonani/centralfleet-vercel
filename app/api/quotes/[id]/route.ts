import { NextRequest, NextResponse } from 'next/server'
import { getQuoteById, getQuoteByQuoteId, updateQuoteStatus } from '@/lib/quotes'
import { getAuth } from '@/lib/auth'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'
import { canAccessRelatedOrganization } from '@/lib/admin/organization-ids'

async function canAccessQuote(
  user: any,
  quote: any
): Promise<boolean> {
  if (!user || !quote) return false
  if (user.role === 'ADMIN') return true

  const userIdNum = parseInt(user.id)
  const orgInfo = await getOrganizationInfo(userIdNum)
  const organizationUserIds = await getOrganizationUserIds(userIdNum)

  if (orgInfo && quote.organizationId) {
    return canAccessRelatedOrganization(orgInfo.organizationId, quote.organizationId)
  }

  return organizationUserIds.includes(quote.userId)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params
    
    let quote
    
    // Check if id is a quote_id string (starts with QTE-) or numeric id
    if (id.startsWith('QTE-')) {
      quote = await getQuoteByQuoteId(id)
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
      quote = await getQuoteById(numericId)
    }
    
    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    const hasAccess = await canAccessQuote(user, quote)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    
    return NextResponse.json({
      success: true,
      quote
    })
  } catch (error) {
    console.error('Get quote error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params
    const data = await request.json()
    
    let numericId: number
    
    // Check if id is a quote_id string (starts with QTE-) or numeric id
    if (id.startsWith('QTE-')) {
      // First, get the quote to find its numeric ID
      const quote = await getQuoteByQuoteId(id)
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericId = quote.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }
    
    const { status, pricing } = data

    const currentQuote = await getQuoteById(numericId)
    if (!currentQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    const hasAccess = await canAccessQuote(user, currentQuote)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }
    
    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      )
    }
    
    const validStatuses = ['requested', 'sent', 'accepted', 'rejected', 'cancelled']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }
    
    console.log('🔍 [API /quotes/[id]] Calling updateQuoteStatus with:', { numericId, status, pricing })
    const updatedQuote = await updateQuoteStatus(numericId, status, pricing)
    console.log('🔍 [API /quotes/[id]] updateQuoteStatus returned:', { 
      success: !!updatedQuote, 
      id: updatedQuote?.id, 
      quoteId: updatedQuote?.quoteId, 
      status: updatedQuote?.status 
    })
    
    if (!updatedQuote) {
      return NextResponse.json(
        { error: 'Failed to update quote or quote not found' },
        { status: 404 }
      )
    }
    
    
    console.log('🔍 [API /quotes/[id]] Returning final response:', { 
      success: true, 
      id: updatedQuote.id, 
      quoteId: updatedQuote.quoteId, 
      status: updatedQuote.status 
    })
    
    return NextResponse.json({
      success: true,
      quote: updatedQuote
    })
  } catch (error) {
    console.error('Update quote error:', error)
    
    // Handle specific Prisma transaction errors
    if (error.code === 'P2028') {
      return NextResponse.json(
        { error: 'Database transaction failed. Please try again.' },
        { status: 503 }
      )
    }
    
    // Handle other Prisma errors
    if (error.code && error.code.startsWith('P')) {
      return NextResponse.json(
        { error: 'Database operation failed. Please try again.' },
        { status: 503 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}