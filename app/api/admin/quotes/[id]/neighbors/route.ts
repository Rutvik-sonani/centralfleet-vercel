import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

/**
 * Returns adjacent quotes in the same order as the admin list (newest first):
 * - prevQuoteId: the quote above the current row (newer by createdAt/id)
 * - nextQuoteId: the quote below the current row (older by createdAt/id)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params

    const current = id.startsWith('QTE-')
      ? await prisma.quote.findFirst({
          where: { quoteId: id, deletedAt: null },
        })
      : await (() => {
          const numericId = parseInt(id, 10)
          if (Number.isNaN(numericId)) return Promise.resolve(null)
          return prisma.quote.findFirst({
            where: { id: numericId, deletedAt: null },
          })
        })()

    if (!current) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    const prevQuote = await prisma.quote.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { createdAt: { gt: current.createdAt } },
          {
            AND: [{ createdAt: current.createdAt }, { id: { gt: current.id } }],
          },
        ],
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { quoteId: true },
    })

    const nextQuote = await prisma.quote.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { createdAt: { lt: current.createdAt } },
          {
            AND: [{ createdAt: current.createdAt }, { id: { lt: current.id } }],
          },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { quoteId: true },
    })

    return NextResponse.json({
      success: true,
      prevQuoteId: prevQuote?.quoteId ?? null,
      nextQuoteId: nextQuote?.quoteId ?? null,
    })
  } catch (error) {
    console.error('Admin quote neighbors error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
