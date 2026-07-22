import { NextRequest, NextResponse } from 'next/server'
import { getOrderByOrderId, updateOrderStatus } from '@/lib/orders'

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.ORDER_CANCEL_API_TOKEN?.trim()
  if (!secret) return false

  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return false

  return authHeader.slice(7).trim() === secret
}

export async function POST(request: NextRequest) {
  if (!process.env.ORDER_CANCEL_API_TOKEN?.trim()) {
    return NextResponse.json(
      { error: 'Cancel API is not configured' },
      { status: 503 }
    )
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const orderNumber = String(body?.order_number ?? '').trim()

    if (!orderNumber) {
      return NextResponse.json(
        { error: 'order_number is required' },
        { status: 400 }
      )
    }

    const order = await getOrderByOrderId(orderNumber)
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (order.status?.toLowerCase() === 'cancelled') {
      return NextResponse.json(
        { error: 'Order is already cancelled' },
        { status: 400 }
      )
    }

    const updatedOrder = await updateOrderStatus(order.id, { status: 'cancelled' })
    if (!updatedOrder) {
      return NextResponse.json(
        { error: 'Failed to cancel order' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Order cancelled successfully',
      order: {
        order_number: updatedOrder.orderId,
        status: updatedOrder.status,
      },
    })
  } catch (error) {
    console.error('Cancel order API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
