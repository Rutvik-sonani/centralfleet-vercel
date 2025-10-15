import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params
    const body = await request.json()
    
    const { newPickupDate, newDeliveryDate, reason, notes } = body

    // Validate required fields based on what's provided
    if (!newDeliveryDate || !reason) {
      return NextResponse.json({
        success: false,
        message: 'Missing required fields: newDeliveryDate and reason are required'
      }, { status: 400 })
    }

    // If pickup date is provided, validate it
    if (newPickupDate && !newDeliveryDate) {
      return NextResponse.json({
        success: false,
        message: 'newDeliveryDate is required when newPickupDate is provided'
      }, { status: 400 })
    }

    // Validate date format
    const deliveryDate = new Date(newDeliveryDate)
    
    if (isNaN(deliveryDate.getTime())) {
      return NextResponse.json({
        success: false,
        message: 'Invalid delivery date format'
      }, { status: 400 })
    }

    // If pickup date is provided, validate it and the relationship
    if (newPickupDate) {
      const pickupDate = new Date(newPickupDate)
      
      if (isNaN(pickupDate.getTime())) {
        return NextResponse.json({
          success: false,
          message: 'Invalid pickup date format'
        }, { status: 400 })
      }

      // Validate that delivery date is on or after pickup date
      if (deliveryDate < pickupDate) {
        return NextResponse.json({
          success: false,
          message: 'Delivery date cannot be before pickup date'
        }, { status: 400 })
      }
    }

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

    // Check if order is in a state that allows updates
    if (order.status === 'DELIVERED') {
      return NextResponse.json({
        success: false,
        message: 'Cannot update dates for a delivered order'
      }, { status: 400 })
    }

    if (order.status === 'CANCELLED') {
      return NextResponse.json({
        success: false,
        message: 'Cannot update dates for a cancelled order'
      }, { status: 400 })
    }

    // Update the order with new dates
    const updateData: any = {
      estimatedDeliveryDate: deliveryDate,
      updatedAt: new Date()
    }

    // Only update pickup date if it's provided
    if (newPickupDate) {
      updateData.estimatedPickupDate = new Date(newPickupDate)
    }

    const updatedOrder = await prisma.order.update({
      where: { orderId: orderId },
      data: updateData
    })

    // Create an internal note about the date update
    let noteContent = `[CARRIER UPDATE] Date(s) updated by carrier: ${order.carrierName || 'Unknown Carrier'}.`
    
    if (newPickupDate) {
      noteContent += ` New pickup date: ${new Date(newPickupDate).toLocaleDateString()},`
    }
    
    noteContent += ` New delivery date: ${deliveryDate.toLocaleDateString()}. Reason: ${reason}${notes ? `. Notes: ${notes}` : ''}`

    await prisma.orderNote.create({
      data: {
        orderId: order.id,
        content: noteContent,
        type: 'SYSTEM_UPDATE',
        authorId: null,
        authorName: 'Carrier (Date Update)',
        isInternal: true
      }
    })

    // TODO: Send notification to admin/dispatch team about the date change
    // This could be implemented as an email notification or in-app notification

    return NextResponse.json({
      success: true,
      message: 'Dates updated successfully',
      data: {
        orderId: order.orderId,
        ...(newPickupDate && { newPickupDate: new Date(newPickupDate).toISOString() }),
        newDeliveryDate: deliveryDate.toISOString(),
        reason: reason,
        notes: notes
      }
    })

  } catch (error) {
    console.error('Failed to update carrier dates:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}

// GET endpoint to retrieve order details for the update form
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

