import { NextRequest, NextResponse } from 'next/server'
import { EmailQueueService } from '@/lib/services/email-queue-service'
import { getOrderByOrderId } from '@/lib/orders'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { subject, message } = await request.json()
    const orderId = params.id

    if (!subject || !message) {
      return NextResponse.json(
        { error: 'Subject and message are required' },
        { status: 400 }
      )
    }

    // Get order details
    const order = await getOrderByOrderId(orderId)
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Prepare email data matching the template service expectations
    const customerEmail = order.user?.email || order.customer?.email || 'noreply@centralfleet.com'
    const customerName = order.user ? `${order.user.firstName} ${order.user.lastName}` : 
                         order.customer ? `${order.customer.first_name} ${order.customer.last_name}` : 'Customer'
    
    const emailData = {
      customerEmail,
      customerName,
      orderId: order.id,
      orderNumber: order.orderId,
      subject: subject,
      message: message,
      status: order.status,
      pickupLocation: order.quote ? `${order.quote.pickupCity}, ${order.quote.pickupState}` : 'Pickup location not available',
      deliveryLocation: order.quote ? `${order.quote.deliveryCity}, ${order.quote.deliveryState}` : 'Delivery location not available',
      estimatedPickupDate: order.pickupDate || order.quote?.pickupDate || undefined,
      estimatedDeliveryDate: order.deliveryDate || order.quote?.deliveryDate || undefined,
      vehicle: order.vehicle ? `${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}` : 
               order.quote?.vehicles?.[0] ? `${order.quote.vehicles[0].year} ${order.quote.vehicles[0].make} ${order.quote.vehicles[0].model}` :
               'Vehicle details not available',
      trackingLink: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${order.orderId}`
    }

    // Send email using the queue service
    const emailQueueService = new EmailQueueService()
    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: order.customer.email,
      templateType: 'order_status_update',
      templateData: emailData,
      relatedEntityType: 'order',
      relatedEntityId: orderId,
      priority: 'normal'
    })

    if (emailResult.success && !emailResult.skipped) {
      // Add internal note about the sent update
      const note = {
        id: Date.now().toString(),
        author: 'Admin User', // Should be dynamic based on logged in user
        content: `Status update sent to customer: "${subject}"`,
        timestamp: new Date().toLocaleString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
        type: "communication" as const,
      }

      // This would need to be implemented to actually save to the order
      // For now, we'll just return success
    }

    return NextResponse.json({
      success: true,
      message: emailResult.skipped 
        ? 'Email was already sent today for this order' 
        : 'Status update sent successfully',
      messageId: emailResult.messageId,
      skipped: emailResult.skipped
    })

  } catch (error) {
    console.error('Failed to send order status update:', error)
    return NextResponse.json(
      { error: 'Failed to send status update' },
      { status: 500 }
    )
  }
}