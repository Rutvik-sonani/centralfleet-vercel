import { NextRequest, NextResponse } from 'next/server'
import { updateOrderStatus, updateOrderCarrier, deleteOrder } from '@/lib/admin/orders'
import { getOrderById } from '@/lib/orders'
import { getOrderNotes } from '@/lib/admin/order-notes'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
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

    // Get order notes
    const notes = await getOrderNotes(orderId)
    
    return NextResponse.json({
      success: true,
      order: {
        ...order,
        internalNotes: notes
      }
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
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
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
    const { action, status, carrier_data, tracking_data, content, author_id, author_name, dispatch_instructions, orderData } = data
    
    let updatedOrder = null
    
    if (action === 'add_note') {
      if (!content || !content.trim()) {
        return NextResponse.json(
          { error: 'Note content is required' },
          { status: 400 }
        )
      }

      // Create note directly with Prisma
      const note = await prisma.orderNote.create({
        data: {
          orderId,
          content: content.trim(),
          type: 'MANUAL',
          authorId: author_id,
          authorName: author_name || 'Admin',
          isInternal: true
        }
      })

      // Transform note for frontend
      const transformedNote = {
        id: note.id,
        content: note.content,
        type: note.type,
        authorName: note.authorName,
        timestamp: note.createdAt.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long', 
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        }),
        author: note.authorName,
        createdAt: note.createdAt.toISOString()
      }
      
      return NextResponse.json({
        success: true,
        note: transformedNote,
        message: 'Note added successfully'
      })
    } else if (action === 'update_status') {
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
      
      updatedOrder = await updateOrderStatus(orderId, status, tracking_data, author_id, author_name, dispatch_instructions)
    } else if (action === 'update_carrier') {
      if (!carrier_data || !carrier_data.carrier_name) {
        return NextResponse.json(
          { error: 'Carrier information is required' },
          { status: 400 }
        )
      }
      
      updatedOrder = await updateOrderCarrier(orderId, carrier_data)
    } else if (action === 'update_order') {
      if (!orderData) {
        return NextResponse.json(
          { error: 'Order data is required' },
          { status: 400 }
        )
      }
      
      // Update order with new data
      updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          customerPrice: orderData.customerPrice ? parseFloat(orderData.customerPrice) : null,
          carrierCost: orderData.carrierCost ? parseFloat(orderData.carrierCost) : null,
          margin: orderData.margin ? parseFloat(orderData.margin) : null,
          marginPercentage: orderData.marginPercent ? parseFloat(orderData.marginPercent) : null,
          ...(orderData.pickupDate && { estimatedPickupDate: new Date(orderData.pickupDate) }),
          ...(orderData.deliveryDate && { estimatedDeliveryDate: new Date(orderData.deliveryDate) }),
        },
        include: {
          vehicle: true,
          user: true,
          quote: true,
          assignedCarrierQuote: true,
        }
      })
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
    console.error('Error details:', {
      message: error.message,
      stack: error.stack
    })
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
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