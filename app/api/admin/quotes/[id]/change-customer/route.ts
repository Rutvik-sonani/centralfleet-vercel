import { NextRequest, NextResponse } from 'next/server'
import { changeQuoteCustomer } from '@/lib/admin/orders'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function resolveQuoteNumericId(id: string): Promise<number | null> {
  if (id.startsWith('QTE-')) {
    const quote = await prisma.quote.findFirst({
      where: { quoteId: id, deletedAt: null },
      select: { id: true }
    })
    return quote?.id ?? null
  }

  const numericId = parseInt(id, 10)
  return Number.isNaN(numericId) ? null : numericId
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const quoteNumericId = await resolveQuoteNumericId(id)
    if (!quoteNumericId) {
      return NextResponse.json({ error: 'Invalid quote ID' }, { status: 400 })
    }

    const body = await request.json()
    const resolvedUserId = parseInt(String(body.contact_user_id ?? body.user_id), 10)
    if (!resolvedUserId || Number.isNaN(resolvedUserId)) {
      return NextResponse.json(
        { error: 'user_id (contact) is required' },
        { status: 400 }
      )
    }

    const { user } = await getAuth()
    const actorId = user?.id ? parseInt(String(user.id), 10) : undefined
    const actorName = user
      ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin'
      : 'Admin'

    const updatedQuote = await changeQuoteCustomer(
      quoteNumericId,
      resolvedUserId,
      actorId,
      actorName
    )

    if (!updatedQuote) {
      return NextResponse.json(
        { error: 'Failed to change customer. Quote not found or invalid customer/contact.' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      quote: updatedQuote,
      message: 'Customer updated successfully'
    })
  } catch (error) {
    console.error('Admin change quote customer error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
