import { NextRequest, NextResponse } from 'next/server'
import { updateOrderStatus, updateOrderCarrier, deleteOrder } from '@/lib/admin/orders'
import { getOrderById } from '@/lib/orders'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const order = await getOrderById(orderId)
    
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
    console.error('Admin get order error:', error)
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
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const data = await request.json()
    const { action, status, carrier_data, tracking_data } = data
    
    let updatedOrder = null
    
    if (action === 'update_status') {
      if (!status) {
        return NextResponse.json(
          { error: 'Status is required' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      updatedOrder = await updateOrderStatus(orderId, status, tracking_data)
    } else if (action === 'update_carrier') {
      if (!carrier_data || !carrier_data.carrier_name) {
        return NextResponse.json(
          { error: 'Carrier information is required' },
          { status: 400 }
        )
      }
      
      updatedOrder = await updateOrderCarrier(orderId, carrier_data)
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }
    
    if (!updatedOrder) {
      return NextResponse.json(
        { error: 'Failed to update order or order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: `Order ${action.replace('_', ' ')} successfully`
    })
  } catch (error) {
    console.error('Admin update order error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const orderId = parseInt(id)
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      )
    }
    
    const deleted = await deleteOrder(orderId)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete order or order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Order deleted successfully'
    })
  } catch (error) {
    console.error('Admin delete order error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}