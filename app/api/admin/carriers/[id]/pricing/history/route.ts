import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: carrierId } = await params
    if (!carrierId) {
      return NextResponse.json({ error: 'Carrier ID required' }, { status: 400 })
    }

    const list = await prisma.carrierFuelSurchargeHistory.findMany({
      where: { carrierId },
      orderBy: { effectiveDate: 'desc' },
      include: {
        updatedByUser: { select: { firstName: true, lastName: true } },
      },
    })

    const history = list.map((h) => ({
      id: h.id,
      fuel_surcharge_type: h.fuelSurchargeType,
      fuel_surcharge: h.fuelSurcharge != null ? Number(h.fuelSurcharge) : null,
      effective_date: h.effectiveDate.toISOString().split('T')[0],
      notes: h.notes,
      updated_by_name: h.updatedByUser
        ? `${h.updatedByUser.firstName || ''} ${h.updatedByUser.lastName || ''}`.trim()
        : null,
      created_at: h.createdAt.toISOString(),
    }))

    return NextResponse.json({ success: true, history })
  } catch (error) {
    console.error('Carrier pricing history GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
