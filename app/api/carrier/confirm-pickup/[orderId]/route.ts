import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params
    
    // For direct confirmation, use current date and time
    const pickupDate = new Date()

    // Find the order
    const order = await prisma.order.findUnique({
      where: { orderId: orderId },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json({
        success: false,
        message: 'Order not found'
      }, { status: 404 })
    }

    // Check if order is already picked up
    if (order.actualPickupDate) {
      return NextResponse.json({
        success: false,
        message: 'This order has already been marked as picked up'
      }, { status: 400 })
    }

    // Update the order with actual pickup date and change status to IN_TRANSIT
    const updatedOrder = await prisma.order.update({
      where: { orderId: orderId },
      data: {
        actualPickupDate: pickupDate,
        status: 'IN_TRANSIT',
        updatedAt: new Date()
      }
    })

    // Create an internal note about the pickup confirmation
    const noteContent = `[CARRIER CONFIRMATION] Vehicle pickup confirmed by carrier: ${order.carrierName || 'Unknown Carrier'}. Pickup confirmed on: ${pickupDate.toLocaleDateString()} at ${pickupDate.toLocaleTimeString()}`

    await prisma.orderNote.create({
      data: {
        orderId: order.id,
        content: noteContent,
        type: 'SYSTEM_UPDATE',
        authorId: null,
        authorName: 'Carrier (Pickup Confirmation)',
        isInternal: true
      }
    })

    // TODO: Send notification to admin/dispatch team about the pickup confirmation
    // This could be implemented as an email notification or in-app notification

    return NextResponse.json({
      success: true,
      message: 'Pickup confirmed successfully',
      data: {
        orderId: order.orderId,
        actualPickupDate: pickupDate.toISOString(),
        status: 'IN_TRANSIT',
        confirmedAt: pickupDate.toISOString()
      }
    })

  } catch (error) {
    console.error('Failed to confirm pickup:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}

// GET endpoint to retrieve order details for the confirm pickup form
export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params

    const order = await prisma.order.findUnique({
      where: { orderId: orderId },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json({
        success: false,
        message: 'Order not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: {
        id: order.id.toString(),
        orderId: order.orderId,
        status: order.status,
        estimatedPickupDate: order.estimatedPickupDate?.toISOString(),
        estimatedDeliveryDate: order.estimatedDeliveryDate?.toISOString(),
        actualPickupDate: order.actualPickupDate?.toISOString(),
        actualDeliveryDate: order.actualDeliveryDate?.toISOString(),
        carrierName: order.carrierName,
        carrierEmail: order.carrierEmail,
        quote: {
          vehicles: order.quote.vehicles.map(v => ({
            year: v.year,
            make: v.make,
            model: v.model,
            condition: v.condition
          })),
          pickupCity: order.quote.pickupCity,
          pickupState: order.quote.pickupState,
          deliveryCity: order.quote.deliveryCity,
          deliveryState: order.quote.deliveryState,
          pickupAddress: order.quote.pickupAddress,
          deliveryAddress: order.quote.deliveryAddress
        }
      }
    })

  } catch (error) {
    console.error('Failed to get order details:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
