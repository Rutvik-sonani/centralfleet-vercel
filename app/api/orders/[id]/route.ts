import { NextRequest, NextResponse } from 'next/server'
import { getOrderById, getOrderByOrderId, updateOrderStatus } from '@/lib/orders'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    let order
    
    // Check if id is an order_id string (starts with ORD-) or numeric id
    if (id.startsWith('ORD-')) {
      order = await getOrderByOrderId(id)
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid order ID' },
          { status: 400 }
        )
      }
      order = await getOrderById(numericId)
    }
    
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      order
    })
  } catch (error) {
    console.error('Get order error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()
    
    let numericId: number
    
    // Check if id is an order_id string (starts with ORD-) or numeric id
    if (id.startsWith('ORD-')) {
      // First, get the order to find its numeric ID
      const order = await getOrderByOrderId(id)
      if (!order) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        )
      }
      numericId = order.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid order ID' },
          { status: 400 }
        )
      }
    }
    
    const updatedOrder = await updateOrderStatus(numericId, data)
    
    if (!updatedOrder) {
      return NextResponse.json(
        { error: 'Failed to update order or order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      order: updatedOrder
    })
  } catch (error) {
    console.error('Update order error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}