import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { syncInquiryBridgeNow } from '@/lib/services/inquiry-webhook-service'

async function resolveQuoteRecord(id: string) {
  const trimmed = id.trim()
  if (!trimmed) return null

  const numericId = Number.parseInt(trimmed, 10)
  if (!Number.isNaN(numericId) && String(numericId) === trimmed) {
    return prisma.quote.findFirst({
      where: { id: numericId, deletedAt: null },
      select: { id: true, quoteId: true },
    })
  }

  return prisma.quote.findFirst({
    where: { quoteId: trimmed, deletedAt: null },
    select: { id: true, quoteId: true },
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const quote = await resolveQuoteRecord(id)

    if (!quote) {
      return NextResponse.json(
        { success: false, error: 'Quote not found' },
        { status: 404 }
      )
    }

    const result = await syncInquiryBridgeNow(quote.id)

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to sync quote to the new app.' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      action: result.action,
      quote_id: quote.quoteId,
    })
  } catch (error) {
    console.error('Error syncing quote to new app:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
