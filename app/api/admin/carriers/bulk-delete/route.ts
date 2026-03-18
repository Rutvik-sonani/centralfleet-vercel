import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const ids = Array.isArray(body?.ids) ? body.ids.map(String).filter(Boolean) : []
    if (ids.length === 0) {
      return NextResponse.json({ success: false, error: 'ids[] is required' }, { status: 400 })
    }

    const { user } = await getAuth()
    const deletedById = user?.id ? parseInt(String(user.id), 10) : undefined
    const deletedByIdVal = Number.isNaN(deletedById as number) ? null : (deletedById as number)
    const now = new Date()

    const [carriersRes, ratesRes] = await prisma.$transaction([
      prisma.carrier.updateMany({
        where: { id: { in: ids }, deletedAt: null } as any,
        data: { deletedAt: now, deletedById: deletedByIdVal } as any,
      }),
      prisma.rate.updateMany({
        where: { carrierId: { in: ids }, deletedAt: null } as any,
        data: { deletedAt: now, deletedById: deletedByIdVal } as any,
      }),
    ])

    return NextResponse.json({
      success: true,
      deleted_carriers: carriersRes.count,
      deleted_rates: ratesRes.count,
    })
  } catch (error) {
    console.error('Bulk delete carriers error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

