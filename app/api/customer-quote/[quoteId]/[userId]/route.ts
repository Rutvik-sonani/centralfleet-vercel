import { NextRequest, NextResponse } from 'next/server'
import {
  formatCustomerQuoteForPublicApi,
  resolveQuoteForCustomerPublicAccess,
} from '@/lib/customer-quote-access'
import { updateQuoteStatus } from '@/lib/quotes'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ quoteId: string; userId: string }> }
) {
  try {
    const { quoteId, userId } = await params
    const quote = await resolveQuoteForCustomerPublicAccess(quoteId, userId)

    if (!quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      quote: formatCustomerQuoteForPublicApi(quote),
    })
  } catch (error) {
    console.error('[customer-quote] GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string; userId: string }> }
) {
  try {
    const { quoteId, userId } = await params
    const quote = await resolveQuoteForCustomerPublicAccess(quoteId, userId)

    if (!quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    const status = (quote.status as string).toLowerCase()
    if (status !== 'sent') {
      return NextResponse.json(
        { error: `Quote cannot be updated (current status: ${status})` },
        { status: 400 }
      )
    }

    const body = await request.json()
    const action = body?.action as string | undefined

    if (action !== 'accept' && action !== 'reject') {
      return NextResponse.json(
        { error: 'Invalid action. Use "accept" or "reject".' },
        { status: 400 }
      )
    }

    const nextStatus = action === 'accept' ? 'accepted' : 'rejected'
    const updated = await updateQuoteStatus(quote.id, nextStatus)

    if (!updated) {
      return NextResponse.json({ error: 'Failed to update quote' }, { status: 500 })
    }

    const refreshed = await resolveQuoteForCustomerPublicAccess(quoteId, userId)
    return NextResponse.json({
      success: true,
      message: action === 'accept' ? 'Quote accepted' : 'Quote declined',
      quote: refreshed ? formatCustomerQuoteForPublicApi(refreshed) : null,
    })
  } catch (error) {
    console.error('[customer-quote] PATCH error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
