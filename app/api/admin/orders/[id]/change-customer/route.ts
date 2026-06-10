import { NextRequest, NextResponse } from 'next/server'
import { changeOrderCustomer } from '@/lib/admin/orders'
import { getOrderNotes } from '@/lib/admin/order-notes'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const orderId = parseInt(id, 10)
    if (Number.isNaN(orderId)) {
      return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 })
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

    const updatedOrder = await changeOrderCustomer(
      orderId,
      resolvedUserId,
      actorId,
      actorName
    )

    if (!updatedOrder) {
      return NextResponse.json(
        { error: 'Failed to change customer. Order not found or invalid customer/contact.' },
        { status: 400 }
      )
    }

    const notes = await getOrderNotes(orderId)

    return NextResponse.json({
      success: true,
      order: { ...updatedOrder, internalNotes: notes },
      message: 'Customer updated successfully'
    })
  } catch (error) {
    console.error('Admin change order customer error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
