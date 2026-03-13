import { prisma } from '@/lib/prisma'
import { EmailQueueService } from './email-queue-service'

export interface MissedDeliveryOrder {
  id: number
  orderId: string
  carrierName: string | null
  carrierEmail: string | null
  estimatedDeliveryDate: Date | null
  actualDeliveryDate: Date | null
  status: string
  quote: {
    pickupCity: string | null
    pickupState: string | null
    deliveryCity: string | null
    deliveryState: string | null
    vehicles: Array<{
      year: number
      make: string
      model: string
    }>
  }
}

export interface MissedDeliveryResult {
  processed: number
  emailsSent: number
  errors: Array<{ orderId: string; error: string }>
  skipped: number
}

/**
 * Find orders where carriers have missed their estimated delivery dates
 * Criteria:
 * 1. Order status is IN_TRANSIT (picked up but not yet delivered)
 * 2. Estimated delivery date has passed
 * 3. Actual delivery date is null (not delivered yet)
 * 4. Carrier email is available
 * 5. Email carrier flag is enabled
 */
export async function findMissedDeliveryOrders(): Promise<MissedDeliveryOrder[]> {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0) // Start of today

    const orders = await prisma.order.findMany({
      where: {
        status: 'IN_TRANSIT',
        estimatedDeliveryDate: {
          lt: today // Estimated delivery date is before today
        },
        actualDeliveryDate: null, // Not actually delivered yet
        emailCarrierOnStatusChange: true, // Carrier email notifications enabled
        AND: [
          {
            carrierEmail: {
              not: null
            }
          },
          {
            carrierEmail: {
              not: ''
            }
          }
        ]
      },
      include: {
        quote: {
          include: {
            vehicles: true
          }
        }
      },
      orderBy: {
        estimatedDeliveryDate: 'asc'
      }
    })

    return orders.map(order => ({
      id: order.id,
      orderId: order.orderId,
      carrierName: order.carrierName,
      carrierEmail: order.carrierEmail,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      actualDeliveryDate: order.actualDeliveryDate,
      status: order.status,
      quote: {
        pickupCity: order.quote.pickupCity,
        pickupState: order.quote.pickupState,
        deliveryCity: order.quote.deliveryCity,
        deliveryState: order.quote.deliveryState,
        vehicles: order.quote.vehicles.map(v => ({
          year: v.year,
          make: v.make,
          model: v.model
        }))
      }
    }))
  } catch (error) {
    console.error('Error finding missed delivery orders:', error)
    return []
  }
}

/**
 * Send missed delivery notification emails to carriers
 */
export async function sendMissedDeliveryNotifications(): Promise<MissedDeliveryResult> {
  const result: MissedDeliveryResult = {
    processed: 0,
    emailsSent: 0,
    errors: [],
    skipped: 0
  }

  try {
    console.log('Starting missed delivery date notification process...')
    
    const missedDeliveryOrders = await findMissedDeliveryOrders()
    result.processed = missedDeliveryOrders.length

    console.log(`Found ${missedDeliveryOrders.length} orders with missed delivery dates`)

    if (missedDeliveryOrders.length === 0) {
      console.log('No orders found with missed delivery dates')
      return result
    }

    const emailQueueService = new EmailQueueService()

    for (const order of missedDeliveryOrders) {
      try {
        // Validate carrier email
        if (!order.carrierEmail || !order.carrierEmail.includes('@')) {
          console.log(`Skipping order ${order.orderId} - invalid carrier email: ${order.carrierEmail}`)
          result.skipped++
          continue
        }

        // Calculate days overdue
        const daysOverdue = order.estimatedDeliveryDate 
          ? Math.ceil((Date.now() - order.estimatedDeliveryDate.getTime()) / (1000 * 60 * 60 * 24))
          : 0

        // Prepare email data
        const vehicleDetails = order.quote.vehicles
          .map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim())
          .join(', ')

        const pickupLocation = `${order.quote.pickupCity || 'Unknown'}, ${order.quote.pickupState || 'Unknown'}`
        const deliveryLocation = `${order.quote.deliveryCity || 'Unknown'}, ${order.quote.deliveryState || 'Unknown'}`

        const emailData = {
          carrierEmail: order.carrierEmail,
          carrierName: order.carrierName || 'Carrier',
          orderId: order.orderId,
          vehicleDetails: vehicleDetails,
          pickupLocation: pickupLocation,
          deliveryLocation: deliveryLocation,
          estimatedDeliveryDate: order.estimatedDeliveryDate?.toLocaleDateString() || 'Not specified',
          daysOverdue: daysOverdue,
          carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/orders/${order.orderId}`
        }

        // Send email using the queue service
        const emailResult = await emailQueueService.queueEmail({
          recipientEmail: order.carrierEmail,
          templateType: 'carrier_missed_delivery',
          templateData: emailData,
          relatedEntityType: 'order',
          relatedEntityId: order.orderId,
          priority: daysOverdue > 3 ? 'high' : 'normal' // High priority for orders overdue by more than 3 days
        })

        if (emailResult.success && !emailResult.skipped) {
          result.emailsSent++
          console.log(`Missed delivery notification sent to ${order.carrierName} for order ${order.orderId} (${daysOverdue} days overdue)`)
          
          // Create order note for the sent email
          try {
            await prisma.orderNote.create({
              data: {
                orderId: order.id,
                content: `[AUTOMATED] Missed delivery notification sent to carrier: ${order.carrierName || 'Unknown'} (${order.carrierEmail}). Order is ${daysOverdue} days overdue.`,
                type: 'SYSTEM_UPDATE',
                authorId: null,
                authorName: 'System (Cron Job)',
                isInternal: true
              }
            })
          } catch (noteError) {
            console.error('Failed to create order note for missed delivery notification:', noteError)
          }
        } else if (emailResult.skipped) {
          result.skipped++
          console.log(`Missed delivery notification skipped for order ${order.orderId}: ${emailResult.reason}`)
        } else {
          result.errors.push({
            orderId: order.orderId,
            error: emailResult.error || 'Unknown error'
          })
          console.error(`Failed to send missed delivery notification for order ${order.orderId}: ${emailResult.error}`)
        }

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        result.errors.push({
          orderId: order.orderId,
          error: errorMessage
        })
        console.error(`Error processing missed delivery notification for order ${order.orderId}:`, error)
      }
    }

    console.log('Missed delivery notification process completed:', {
      processed: result.processed,
      emailsSent: result.emailsSent,
      skipped: result.skipped,
      errors: result.errors.length
    })

    return result

  } catch (error) {
    console.error('Error in missed delivery notification process:', error)
    result.errors.push({
      orderId: 'SYSTEM',
      error: error instanceof Error ? error.message : 'Unknown system error'
    })
    return result
  }
}

/**
 * Send missed delivery notification for a single order
 * Used for manual resend functionality
 * Accepts either numeric ID or orderId string
 */
export async function sendMissedDeliveryNotificationForOrder(orderIdentifier: string | number): Promise<MissedDeliveryResult> {
  const result: MissedDeliveryResult = {
    processed: 0,
    emailsSent: 0,
    errors: [],
    skipped: 0
  }

  try {
    console.log(`Processing missed delivery notification for single order: ${orderIdentifier}`)

    // Try to find order by numeric ID first, then by orderId string
    let order = null
    const numericId = typeof orderIdentifier === 'string' ? parseInt(orderIdentifier) : orderIdentifier
    
    if (!isNaN(numericId)) {
      // Try by numeric ID first
      order = await prisma.order.findUnique({
        where: { id: numericId },
        include: {
          quote: {
            include: {
              vehicles: true
            }
          }
        }

      })
    }
    
    // If not found by numeric ID, try by orderId string
    if (!order && typeof orderIdentifier === 'string') {
      order = await prisma.order.findUnique({
        where: { orderId: orderIdentifier },
        include: {
          quote: {
            include: {
              vehicles: true
            }
          }
        }
      })
    }

    if (!order) {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: 'Order not found'
      })
      return result
    }

    // Validate order meets criteria
    if (order.status !== 'IN_TRANSIT') {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: 'Order is not in IN_TRANSIT status'
      })
      return result
    }

    if (!order.estimatedDeliveryDate) {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: 'Order has no estimated delivery date'
      })
      return result
    }

    if (order.actualDeliveryDate) {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: 'Order has already been delivered'
      })
      return result
    }

    if (!order.carrierEmail || !order.carrierEmail.includes('@')) {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: 'Invalid or missing carrier email'
      })
      return result
    }

    result.processed = 1

    // Calculate days overdue
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const estimatedDate = new Date(order.estimatedDeliveryDate)
    const daysOverdue = Math.ceil((today.getTime() - estimatedDate.getTime()) / (1000 * 60 * 60 * 24))

    // Prepare email data
    const vehicleDetails = order.quote.vehicles
      .map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim())
      .join(', ')

    const pickupLocation = `${order.quote.pickupCity || 'Unknown'}, ${order.quote.pickupState || 'Unknown'}`
    const deliveryLocation = `${order.quote.deliveryCity || 'Unknown'}, ${order.quote.deliveryState || 'Unknown'}`

    const emailData = {
      carrierEmail: order.carrierEmail,
      carrierName: order.carrierName || 'Carrier',
      orderId: order.orderId,
      vehicleDetails: vehicleDetails,
      pickupLocation: pickupLocation,
      deliveryLocation: deliveryLocation,
      estimatedDeliveryDate: order.estimatedDeliveryDate.toLocaleDateString(),
      daysOverdue: daysOverdue,
      carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/orders/${order.orderId}`,
      carrierUpdateLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/update-dates/${order.orderId}`,
      carrierConfirmDeliveryLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/confirm-delivery/${order.orderId}`
    }

    const emailQueueService = new EmailQueueService()

    // Send email using the queue service
    const emailResult = await emailQueueService.queueEmail({
      recipientEmail: order.carrierEmail,
      templateType: 'carrier_missed_delivery',
      templateData: emailData,
      relatedEntityType: 'order',
      relatedEntityId: order.orderId,
      priority: daysOverdue > 3 ? 'high' : 'normal'
    })

    if (emailResult.success && !emailResult.skipped) {
      result.emailsSent++
      console.log(`Missed delivery notification sent to ${order.carrierName} for order ${order.orderId} (${daysOverdue} days overdue) - Manual resend`)
      
      // Create order note for the manually sent email
      try {
        await prisma.orderNote.create({
          data: {
            orderId: order.id,
            content: `[MANUAL] Missed delivery notification sent to carrier: ${order.carrierName || 'Unknown'} (${order.carrierEmail}). Order is ${daysOverdue} days overdue.`,
            type: 'SYSTEM_UPDATE',
            authorId: null,
            authorName: 'Admin (Manual)',
            isInternal: true
          }
        })
      } catch (noteError) {
        console.error('Failed to create order note for manual missed delivery notification:', noteError)
      }
    } else if (emailResult.skipped) {
      result.skipped++
      console.log(`Missed delivery notification skipped for order ${order.orderId}: ${emailResult.reason}`)
    } else {
      result.errors.push({
        orderId: orderIdentifier.toString(),
        error: emailResult.error || 'Unknown error'
      })
      console.error(`Failed to send missed delivery notification for order ${orderIdentifier}: ${emailResult.error}`)
    }

    return result

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    result.errors.push({
      orderId: orderIdentifier.toString(),
      error: errorMessage
    })
    console.error(`Error processing missed delivery notification for order ${orderIdentifier}:`, error)
    return result
  }
}

/**
 * Background job scheduler - call this from a cron job or scheduled task
 */
export async function scheduleMissedDeliveryNotifications(): Promise<MissedDeliveryResult> {
  console.log('Starting missed delivery notification background job...')

  const result = await sendMissedDeliveryNotifications()

  console.log('Missed delivery notification job completed:', {
    processed: result.processed,
    emailsSent: result.emailsSent,
    skipped: result.skipped,
    errors: result.errors.length
  })

  if (result.errors.length > 0) {
    console.error('Missed delivery notification errors:', result.errors)
  }

  return result
}
