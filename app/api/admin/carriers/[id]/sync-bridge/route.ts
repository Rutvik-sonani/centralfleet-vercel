import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { syncCarrierBridgeNow } from '@/lib/services/carrier-webhook-service'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: carrierId } = await params

    if (!carrierId?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Carrier ID is required' },
        { status: 400 }
      )
    }

    const carrier = await prisma.carrier.findFirst({
      where: { id: carrierId, deletedAt: null },
      select: { id: true },
    })

    if (!carrier) {
      return NextResponse.json(
        { success: false, error: 'Carrier not found' },
        { status: 404 }
      )
    }

    const result = await syncCarrierBridgeNow({ carrierId: carrier.id })

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to sync carrier to the new app.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error syncing carrier to new app:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
