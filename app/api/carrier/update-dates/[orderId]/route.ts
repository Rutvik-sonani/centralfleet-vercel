import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createOrderNote } from '@/lib/admin/order-notes'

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
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true
          }
        },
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

    const toDateOnly = (d: Date | string | null | undefined): string | null =>
      d ? new Date(d).toISOString().split('T')[0] : null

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

    // Log estimated date changes for "original vs updated" display on admin timeline
    if (newPickupDate) {
      const oldVal = toDateOnly(order.estimatedPickupDate)
      const newVal = toDateOnly(newPickupDate)
      if (oldVal !== newVal) {
        await createOrderNote({
          orderId: order.id,
          content: `Carrier updated estimated pickup date from ${oldVal || 'TBD'} to ${newVal}.`,
          type: 'SYSTEM_UPDATE',
          authorName: 'Carrier (Date Update)',
          activityType: 'estimated_pickup_update',
          oldValue: oldVal ?? undefined,
          newValue: newVal ?? undefined,
          isInternal: true
        })
      }
    }
    const oldDeliveryVal = toDateOnly(order.estimatedDeliveryDate)
    const newDeliveryVal = toDateOnly(deliveryDate)
    if (oldDeliveryVal !== newDeliveryVal) {
      await createOrderNote({
        orderId: order.id,
        content: `Carrier updated estimated delivery date from ${oldDeliveryVal || 'TBD'} to ${newDeliveryVal}.`,
        type: 'SYSTEM_UPDATE',
        authorName: 'Carrier (Date Update)',
        activityType: 'estimated_delivery_update',
        oldValue: oldDeliveryVal ?? undefined,
        newValue: newDeliveryVal ?? undefined,
        isInternal: true
      })
    }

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
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true
          }
        },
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

    const fallbackContactName = `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() || null
    const fallbackContactPhone = order.user?.phone || null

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
            vin: v.vin,
            type: v.type,
            transportType: v.transportType,
            condition: v.condition
          })),
          pickupCity: order.quote.pickupCity,
          pickupState: order.quote.pickupState,
          deliveryCity: order.quote.deliveryCity,
          deliveryState: order.quote.deliveryState,
          pickupAddress: order.quote.pickupAddress,
          deliveryAddress: order.quote.deliveryAddress,
          pickupContactName: order.quote.pickupContactName || fallbackContactName,
          pickupContactPhone: order.quote.pickupContactPhone || fallbackContactPhone,
          deliveryContactName: order.quote.deliveryContactName || fallbackContactName,
          deliveryContactPhone: order.quote.deliveryContactPhone || fallbackContactPhone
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

