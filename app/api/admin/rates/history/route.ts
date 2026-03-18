import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

/** GET /api/admin/rates/history?carrier_id=...|rate_id=...&limit=20&page=1
 * Returns rate change history. Filter by carrier_id (carrierName) or rate_id.
 */
export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const carrierId = searchParams.get('carrier_id') || ''
    const rateIdParam = searchParams.get('rate_id') || ''
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

    const where: { carrierName?: string; rateId?: string } = {}
    if (rateIdParam.trim()) {
      where.rateId = rateIdParam.trim()
    } else if (carrierId.trim()) {
      where.carrierName = carrierId.trim()
    }
    if (Object.keys(where).length === 0) {
      return NextResponse.json({ success: true, data: { history: [], pagination: { current_page: 1, per_page: limit, total_items: 0, total_pages: 0, has_next_page: false, has_prev_page: false } } })
    }
    const [totalCount, history] = await Promise.all([
      prisma.rateChangeHistory.count({ where }),
      prisma.rateChangeHistory.findMany({
        where,
        orderBy: { changedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])

    const totalPages = Math.ceil(totalCount / limit)

    const list = history.map((h) => ({
      id: h.id,
      rateId: h.rateId,
      carrierName: h.carrierName,
      changedAt: h.changedAt.toISOString(),
      fromCity: h.fromCity,
      fromState: h.fromState,
      toCity: h.toCity,
      toState: h.toState,
      route: `${h.fromCity}, ${h.fromState} → ${h.toCity}, ${h.toState}`,
      vehicleType: h.vehicleType,
      prevBasePrice: h.prevBasePrice != null ? Number(h.prevBasePrice) : null,
      newBasePrice: Number(h.newBasePrice),
      prevFuelSurcharge: h.prevFuelSurcharge != null ? Number(h.prevFuelSurcharge) : null,
      newFuelSurcharge: Number(h.newFuelSurcharge),
      prevTotalRate: h.prevTotalRate != null ? Number(h.prevTotalRate) : null,
      newTotalRate: Number(h.newTotalRate),
      updatedBy: h.updatedBy,
    }))

    return NextResponse.json({
      success: true,
      data: {
        history: list,
        pagination: {
          current_page: page,
          per_page: limit,
          total_items: totalCount,
          total_pages: totalPages,
          has_next_page: page < totalPages,
          has_prev_page: page > 1,
        },
      },
    })
  } catch (err) {
    console.error('Rate history fetch error:', err)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch rate history', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
