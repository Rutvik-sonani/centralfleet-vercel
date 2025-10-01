import { NextRequest, NextResponse } from 'next/server'
import { getOrderById, getOrderByOrderId, updateOrderStatus, updateOrderVehicle, updateOrderRoute, getOrderWithEnhancedDetails } from '@/lib/orders'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const enhanced = searchParams.get('enhanced') === 'true'
    
    let order
    
    // Check if id is an order_id string (starts with ORD-) or numeric id
    if (id.startsWith('ORD-')) {
      if (enhanced) {
        order = await getOrderWithEnhancedDetails(id, 'orderId')
      } else {
        order = await getOrderByOrderId(id)
      }
    } else {
      const numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid order ID' },
          { status: 400 }
        )
      }
      if (enhanced) {
        order = await getOrderWithEnhancedDetails(numericId, 'id')
      } else {
        order = await getOrderById(numericId)
      }
    }
    
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Get draft invoice if no regular invoices exist
    let draftInvoice = null
    if (!order.invoices || order.invoices.length === 0) {
      try {
        const { getDraftInvoiceByOrderId } = await import('@/lib/invoices')
        draftInvoice = await getDraftInvoiceByOrderId(order.id)
      } catch (error) {
        console.error('Error fetching draft invoice:', error)
        // Don't fail the request if draft invoice fetch fails
      }
    }
    
    return NextResponse.json({
      success: true,
      order: {
        ...order,
        draftInvoice
      }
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
    
    let updatedOrder
    
    // Handle different update actions
    if (data.action === 'update_vehicle') {
      // Update vehicle information
      updatedOrder = await updateOrderVehicle(numericId, data.vehicleData)
    } else if (data.action === 'update_route') {
      // Update route information
      updatedOrder = await updateOrderRoute(numericId, data.routeData)
    } else {
      // Default to updating order status and other fields
      updatedOrder = await updateOrderStatus(numericId, data)
    }
    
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