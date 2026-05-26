import { PrismaClient } from '@prisma/client'
import { emailQueueService } from './services/email-queue-service'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  // log: ['query', 'info', 'warn', 'error'],
  log: ['info', 'warn', 'error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  // Add timeout configuration to prevent long-running transactions
  __internal: {
    engine: {
      queryEngineTimeout: 30000, // 30 seconds
    },
  },
})

// ============================================================================
// EMAIL INTEGRATION MIDDLEWARE - NEW DATABASE-BASED DEDUPLICATION
// ============================================================================

// Store previous order status for comparison
const orderStatusCache = new Map<number, string>()

// Bypass flag for bulk operations to prevent middleware spam
let middlewareBypass = false

// Function to temporarily disable middleware during bulk operations
export const setMiddlewareBypass = (bypass: boolean) => {
  middlewareBypass = bypass
}

type PrismaMiddleware = (params: any, next: (params: any) => Promise<any>) => Promise<any>

const usePrismaMiddleware = (middleware: PrismaMiddleware) => {
  const prismaWithMiddleware = prisma as PrismaClient & {
    $use?: (mw: PrismaMiddleware) => void
  }

  if (typeof prismaWithMiddleware.$use === 'function') {
    prismaWithMiddleware.$use(middleware)
    return
  }

  // Prisma versions without $use should not crash app startup.
  if (process.env.NODE_ENV !== 'production') {
    console.warn('[PRISMA] $use is unavailable; skipping middleware registration')
  }
}

// Quote creation middleware - send customer confirmation
usePrismaMiddleware(async (params, next) => {
  if (params.model === 'Quote' && params.action === 'create') {
    const result = await next(params)
    
    // Fire-and-forget email sending (don't block DB operation)
    if (result?.quoteId) {
      setImmediate(async () => {
        try {
          // Get complete quote data with relations
          const quoteData = await prisma.quote.findUnique({
            where: { quoteId: result.quoteId },
            include: {
              user: true,
              vehicles: true,
            },
          })
          
          if (quoteData?.user?.email) {
            console.log(`[PRISMA MIDDLEWARE] Sending quote confirmation for quote ${result.quoteId}`)
            
            const emailResult = await emailQueueService.queueEmail({
              recipientEmail: quoteData.user.email,
              templateType: 'quote_confirmation',
              relatedEntityType: 'quote',
              relatedEntityId: result.quoteId,
              templateData: {
                customerEmail: quoteData.user.email,
                customerName: quoteData.user.firstName || 'Customer',
                quoteId: result.quoteId,
                pickupLocation: `${quoteData.pickupCity}, ${quoteData.pickupState}`,
                deliveryLocation: `${quoteData.deliveryCity}, ${quoteData.deliveryState}`,
                vehicleDetails: quoteData.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
                customerPortalLink: `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard`,
              }
            })
            
            if (emailResult.success && !emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Quote confirmation email sent successfully: ${emailResult.messageId}`)
            } else if (emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Quote confirmation email skipped: ${emailResult.reason}`)
            } else {
              console.error(`[PRISMA MIDDLEWARE] Failed to send quote confirmation email: ${emailResult.error}`)
            }
          }
        } catch (error) {
          console.error('[PRISMA MIDDLEWARE] Error sending quote confirmation email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

// Quote status change middleware - send quote ready and acceptance emails
usePrismaMiddleware(async (params, next) => {
  // Skip middleware entirely if bypass is enabled (for bulk operations)
  if (middlewareBypass) {
    return next(params)
  }

  // Capture old status before update - ONLY if status field is being updated
  if (params.model === 'Quote' && params.action === 'update' && params.args?.where?.id) {
    const quoteId = params.args.where.id
    
    // Only query current status if the update includes status field changes
    if (params.args?.data?.status !== undefined) {
      // Get current quote status to compare
      const currentQuote = await prisma.quote.findUnique({
        where: { id: quoteId },
        select: { status: true },
      })
      
      const result = await next(params)
      
      // Check for status changes after update
      if (!result?.id || !currentQuote) {
        return result
      }
      if (currentQuote.status !== result.status) {
        const oldStatus = currentQuote.status
        const newStatus = result.status
        
        // Auto email on status change is disabled.
        if (false && ((oldStatus !== 'SENT' && newStatus === 'SENT') || 
            (oldStatus !== 'ACCEPTED' && newStatus === 'ACCEPTED'))) {
          
          setImmediate(async () => {
            try {
              // Get complete quote data with relations
              const quoteData = await prisma.quote.findUnique({
                where: { id: quoteId },
                include: {
                  user: true,
                  vehicles: true,
                },
              })
              
              if (quoteData?.user?.email) {
                console.log(`[PRISMA MIDDLEWARE] Quote status changed: ${oldStatus} → ${newStatus} for quote ${quoteData.quoteId}`)
                
                // Check email control flag for quote acceptance
                const shouldEmailCustomer = quoteData.emailNotificationSent === true
                console.log(`[PRISMA MIDDLEWARE] Email decision - Customer: ${shouldEmailCustomer}`)
                
                let templateType: string
                let templateData: any

                if (newStatus === 'SENT') {
                  if (!shouldEmailCustomer) {
                    console.log(`[PRISMA MIDDLEWARE] Email notification disabled for quote ${quoteData.quoteId}`)
                    return
                  }

                  // Quote Ready/Sent to Customer
                  templateType = 'quote_ready'
                  templateData = {
                    customerEmail: quoteData.user.email,
                    customerName: quoteData.user.firstName || 'Customer',
                    quoteId: quoteData.quoteId,
                    vehicleDetails: quoteData.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
                    pickupCity: quoteData.pickupCity,
                    pickupState: quoteData.pickupState,
                    deliveryCity: quoteData.deliveryCity,
                    deliveryState: quoteData.deliveryState,
                    pickupAddress: quoteData.pickupAddress,
                    deliveryAddress: quoteData.deliveryAddress,
                    price: quoteData.totalPrice ? quoteData.totalPrice.toFixed(2) : 'TBD',
                    timeline: '2–3 days', // Default, can be made dynamic
                    quoteLink: `${process.env.NEXT_PUBLIC_BASE_URL}/customer-quote/${quoteData.quoteId}/${quoteData.userId}`,
                  }

                  const emailResult = await emailQueueService.queueEmail({
                    recipientEmail: quoteData.user.email,
                    templateType,
                    relatedEntityType: 'quote',
                    relatedEntityId: quoteData.quoteId,
                    templateData
                  })

                  if (emailResult.success && !emailResult.skipped) {
                    console.log(`[PRISMA MIDDLEWARE] Quote status email sent successfully: ${emailResult.messageId}`)
                  } else if (emailResult.skipped) {
                    console.log(`[PRISMA MIDDLEWARE] Quote status email skipped: ${emailResult.reason}`)
                  } else {
                    console.error(`[PRISMA MIDDLEWARE] Failed to send quote status email: ${emailResult.error}`)
                  }

                } else if (newStatus === 'ACCEPTED') {
                  // Quote Accepted Confirmation
                  templateType = 'quote_accepted'
                  templateData = {
                    customerEmail: quoteData.user.email,
                    customerName: quoteData.user.firstName || 'Customer',
                    quoteId: quoteData.quoteId,
                    orderId: 'TBD', // Will be set when order is created
                    orderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard`,
                  }

                  if (shouldEmailCustomer) {
                  const emailResult = await emailQueueService.queueEmail({
                    recipientEmail: quoteData.user.email,
                    templateType,
                    relatedEntityType: 'quote',
                    relatedEntityId: quoteData.quoteId,
                    templateData
                  })

                    if (emailResult.success && !emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Quote status email sent successfully: ${emailResult.messageId}`)
                    } else if (emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Quote status email skipped: ${emailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send quote status email: ${emailResult.error}`)
                    }
                  } else {
                    console.log(`[PRISMA MIDDLEWARE] Email notification disabled for quote ${quoteData.quoteId}`)
                    return // Skip email sending
                  }
                 }
               }
            } catch (error) {
              console.error('[PRISMA MIDDLEWARE] Error sending quote status email:', error)
            }
          })
        }
      }
      
      return result
    }
  }
  
  return next(params)
})

// CarrierQuoteRequest creation middleware - send carrier quote request email only for CQR-* IDs (outbound quote requests)
usePrismaMiddleware(async (params, next) => {
  if (params.model === 'CarrierQuoteRequest' && params.action === 'create') {
    const result = await next(params)

    const isOutboundCarrierQuoteRequest =
      typeof result?.requestId === 'string' && result.requestId.startsWith('CQR-')

    // Fire-and-forget email sending (skip MQR- manual placeholders, REQ- webhooks, etc.)
    if (result?.id && isOutboundCarrierQuoteRequest) {
      setImmediate(async () => {
        try {
          // Get complete data with relations
          const requestData = await prisma.carrierQuoteRequest.findUnique({
            where: { id: result.id },
            include: {
              quote: {
                include: {
                  vehicles: true,
                },
              },
              carrier: true,
            },
          })
          
          if (requestData?.carrier?.contactEmail && requestData?.quote) {
            console.log(`[PRISMA MIDDLEWARE] Sending carrier quote request for quote ${requestData.quote.quoteId}`)
            const isAvailabilityRequest =
              typeof requestData.internalNotes === 'string' &&
              requestData.internalNotes.includes('[REQUEST_TYPE:AVAILABILITY_CHECK]')
            const templateType = isAvailabilityRequest ? 'carrier_availability_request' : 'carrier_quote_request'
            
            const emailResult = await emailQueueService.queueEmail({
              recipientEmail: requestData.carrier.contactEmail,
              templateType,
              relatedEntityType: 'carrier_request',
              relatedEntityId: result.id,
              templateData: {
                carrierEmail: requestData.carrier.contactEmail,
                carrierName: requestData.carrier.name || 'Carrier',
                quoteId: requestData.quote.quoteId,
                pickupCity: requestData.quote.pickupCity,
                pickupState: requestData.quote.pickupState,
                deliveryCity: requestData.quote.deliveryCity,
                deliveryState: requestData.quote.deliveryState,
                pickupAddress: requestData.quote.pickupAddress,
                deliveryAddress: requestData.quote.deliveryAddress,
                vehicleDetails: requestData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
                pickupLocation: `${requestData.quote.pickupAddress}, ${requestData.quote.pickupCity}, ${requestData.quote.pickupState}`,
                deliveryLocation: `${requestData.quote.deliveryAddress}, ${requestData.quote.deliveryCity}, ${requestData.quote.deliveryState}`,
                carrierQuoteLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-quote/${requestData.quote.quoteId}/${requestData.carrier.id}`,
                requestedAmount: requestData.requestedAmount != null ? requestData.requestedAmount.toString() : null,
                requestMessage: requestData.requestMessage || '',
              }
            })
            
            if (emailResult.success && !emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Carrier quote request email sent successfully: ${emailResult.messageId}`)
            } else if (emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Carrier quote request email skipped: ${emailResult.reason}`)
            } else {
              console.error(`[PRISMA MIDDLEWARE] Failed to send carrier quote request email: ${emailResult.error}`)
            }
          }
        } catch (error) {
          console.error('[PRISMA MIDDLEWARE] Error sending carrier quote request email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

// Order status change middleware - send status-based emails
usePrismaMiddleware(async (params, next) => {
  // Skip middleware entirely if bypass is enabled (for bulk operations)
  if (middlewareBypass) {
    return next(params)
  }

  // Capture old status before update - ONLY if status field is being updated
  if (params.model === 'Order' && params.action === 'update' && params.args?.where?.id) {
    const orderId = params.args.where.id
    
    // Only query current status if the update includes status field changes
    if (params.args?.data?.status !== undefined) {
      // Check if we already have cached status to avoid redundant queries
      if (!orderStatusCache.has(orderId)) {
        const currentOrder = await prisma.order.findUnique({
          where: { id: orderId },
          select: { status: true },
        })
        
        if (currentOrder?.status) {
          orderStatusCache.set(orderId, currentOrder.status)
        }
      }
    }
  }
  
  const result = await next(params)
  
  // Check for status changes after update - ONLY if status was updated (and not bypassed)
  if (!middlewareBypass && params.model === 'Order' && params.action === 'update' && result?.id && params.args?.data?.status !== undefined) {
    const orderId = result.id
    const oldStatus = orderStatusCache.get(orderId)
    const newStatus = result.status
    
    // Only send email if status actually changed
    if (oldStatus && newStatus && oldStatus !== newStatus) {
      setImmediate(async () => {
        try {
          // Get complete order data with relations
          const orderData = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
              user: true,
              quote: {
                include: {
                  vehicles: true,
                },
              },
              invoices: true
            },
          })
          
          // Guard against null results to satisfy TypeScript and avoid runtime errors
          if (!orderData) {
            orderStatusCache.delete(orderId)
            return
          }
          
          console.log(`[PRISMA MIDDLEWARE] Order status changed: ${oldStatus} → ${newStatus} for order ${orderId}`)
          
          // Debug: Log the email control flags
          console.log(`[PRISMA MIDDLEWARE] Email flags - Customer: ${orderData.emailCustomerOnStatusChange}, Carrier: ${orderData.emailCarrierOnStatusChange}`)
          
          // Check email control flags for customer and carrier separately.
          // Keep customer dispatch emails disabled in middleware (dispatch flow handles customer messaging elsewhere).
          // Carrier dispatch emails should honor the saved dispatch checkbox preference.
          const shouldEmailCustomer = false
          const shouldEmailCarrier = orderData.emailCarrierOnStatusChange === true
          
          console.log(`[PRISMA MIDDLEWARE] Email decisions - Customer: ${shouldEmailCustomer}, Carrier: ${shouldEmailCarrier}`)

          switch (newStatus) {
            case 'CONFIRMED':
              // Customer confirmation email
              if (orderData?.user?.email && orderData?.quote && shouldEmailCustomer) {
                setImmediate(async () => {
                  try {
                    const emailResult = await emailQueueService.queueEmail({
                      recipientEmail: orderData.user.email,
                      templateType: 'order_confirmation',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        customerEmail: orderData.user.email,
                        customerName: orderData.user.firstName || 'Customer',
                        orderId: orderData.orderId || orderId.toString(),
                        quoteId: orderData.quote.quoteId,
                        pickupCity: orderData.quote.pickupCity,
                        pickupState: orderData.quote.pickupState,
                        deliveryCity: orderData.quote.deliveryCity,
                        deliveryState: orderData.quote.deliveryState,
                        pickupAddress: orderData.quote.pickupAddress,
                        deliveryAddress: orderData.quote.deliveryAddress,
                        pickupLocation: `${orderData.quote.pickupCity}, ${orderData.quote.pickupState}`,
                        deliveryLocation: `${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        estimatedPickupDate: orderData.estimatedPickupDate?.toLocaleDateString() || 'TBD',
                        estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toLocaleDateString() || 'TBD',
                        trackingLink: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${orderData.orderId}`,
                      }
                    })
                    
                    if (emailResult.success && !emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer confirmation email sent successfully: ${emailResult.messageId}`)
                    } else if (emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer confirmation email skipped: ${emailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send customer confirmation email: ${emailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending customer confirmation email:', error)
                  }
                })
              }

              // Note: Invoice sent email removed from dispatch flow to prevent redundant emails
              // Invoice emails should be sent separately when invoices are actually generated
              
              // Carrier dispatch email
              if ((orderData.carrierEmail || orderData.carrierName) && shouldEmailCarrier) {
                setImmediate(async () => {
                  try {
                    // Validate carrier email - use fallback if not provided or invalid
                    const carrierEmail = (orderData.carrierEmail && 
                                         orderData.carrierEmail !== 'Not available' && 
                                         orderData.carrierEmail !== 'N/A' && 
                                         orderData.carrierEmail.includes('@')) 
                                         ? orderData.carrierEmail 
                                         : 'dispatch@centralfleet.com'
                    
                    const carrierEmailResult = await emailQueueService.queueEmail({
                      recipientEmail: carrierEmail,
                      templateType: 'carrier_dispatch',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        internalOrderId: orderId,
                        carrierEmail: carrierEmail,
                        carrierName: orderData.carrierName || 'Carrier',
                        orderId: orderData.orderId || orderId.toString(),
                        pickupCity: orderData.quote.pickupCity,
                        pickupState: orderData.quote.pickupState,
                        deliveryCity: orderData.quote.deliveryCity,
                        deliveryState: orderData.quote.deliveryState,
                        pickupAddress: orderData.quote.pickupAddress,
                        deliveryAddress: orderData.quote.deliveryAddress,
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        pickupLocation: `${orderData.quote.pickupAddress}, ${orderData.quote.pickupCity}, ${orderData.quote.pickupState}`,
                        deliveryLocation: `${orderData.quote.deliveryAddress}, ${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                        pickupContact: orderData.quote.pickupContactName && orderData.quote.pickupContactPhone 
                          ? `${orderData.quote.pickupContactName} (${orderData.quote.pickupContactPhone})` 
                          : 'TBD',
                        deliveryContact: orderData.quote.deliveryContactName && orderData.quote.deliveryContactPhone 
                          ? `${orderData.quote.deliveryContactName} (${orderData.quote.deliveryContactPhone})` 
                          : 'TBD',
                        carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-orders/${orderData.orderId}`,
                        dispatchInstructions: orderData.dispatchInstructions || '',
                      }
                    })
                    
                    if (carrierEmailResult.success && !carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier dispatch email sent successfully: ${carrierEmailResult.messageId}`)
                    } else if (carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier dispatch email skipped: ${carrierEmailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send carrier dispatch email: ${carrierEmailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending carrier dispatch email:', error)
                  }
                })
              }
              break
              
            case 'IN_TRANSIT':
              // Customer pickup notification
              if (orderData?.user?.email && orderData?.quote && shouldEmailCustomer) {
                setImmediate(async () => {
                  try {
                    const emailResult = await emailQueueService.queueEmail({
                      recipientEmail: orderData.user.email,
                      templateType: 'pickup_notification',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        customerEmail: orderData.user.email,
                        customerName: orderData.user.firstName || 'Customer',
                        orderId: orderData.orderId || orderId.toString(),
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        carrierName: orderData.carrierName || 'Assigned Carrier',
                        pickupDate: orderData.actualPickupDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                        estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toLocaleDateString() || 'TBD',
                        trackingInfo: orderData.trackingNumber || 'Available in customer portal',
                      }
                    })
                    
                    if (emailResult.success && !emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer pickup notification sent successfully: ${emailResult.messageId}`)
                    } else if (emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer pickup notification skipped: ${emailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send customer pickup notification: ${emailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending customer pickup notification:', error)
                  }
                })
              }

              // Carrier pickup notification
              if ((orderData.carrierEmail || orderData.carrierName) && shouldEmailCarrier) {
                setImmediate(async () => {
                  try {
                    const carrierEmail = (orderData.carrierEmail && 
                                         orderData.carrierEmail !== 'Not available' && 
                                         orderData.carrierEmail !== 'N/A' && 
                                         orderData.carrierEmail.includes('@')) 
                                         ? orderData.carrierEmail 
                                         : 'dispatch@centralfleet.com'
                    
                    const carrierEmailResult = await emailQueueService.queueEmail({
                      recipientEmail: carrierEmail,
                      templateType: 'carrier_pickup_notification',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        carrierEmail: carrierEmail,
                        carrierName: orderData.carrierName || 'Carrier',
                        orderId: orderData.orderId || orderId.toString(),
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        pickupDate: orderData.actualPickupDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                        estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toLocaleDateString() || 'TBD',
                        pickupLocation: `${orderData.quote.pickupAddress}, ${orderData.quote.pickupCity}, ${orderData.quote.pickupState}`,
                        deliveryLocation: `${orderData.quote.deliveryAddress}, ${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                        carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-orders/${orderData.orderId}`,
                      }
                    })
                    
                    if (carrierEmailResult.success && !carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier pickup notification sent successfully: ${carrierEmailResult.messageId}`)
                    } else if (carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier pickup notification skipped: ${carrierEmailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send carrier pickup notification: ${carrierEmailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending carrier pickup notification:', error)
                  }
                })
              }
              break
              
            case 'DELIVERED':
              // Customer delivery confirmation
              if (orderData?.user?.email && orderData?.quote && shouldEmailCustomer) {
                setImmediate(async () => {
                  try {
                    const emailResult = await emailQueueService.queueEmail({
                      recipientEmail: orderData.user.email,
                      templateType: 'delivery_confirmation',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        customerEmail: orderData.user.email,
                        customerName: orderData.user.firstName || 'Customer',
                        orderId: orderData.orderId || orderId.toString(),
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        deliveryDate: orderData.actualDeliveryDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                        deliveryLocation: `${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                      }
                    })
                    
                    if (emailResult.success && !emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer delivery confirmation sent successfully: ${emailResult.messageId}`)
                    } else if (emailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Customer delivery confirmation skipped: ${emailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send customer delivery confirmation: ${emailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending customer delivery confirmation:', error)
                  }
                })
              }

              // Carrier delivery confirmation
              if ((orderData.carrierEmail || orderData.carrierName) && shouldEmailCarrier) {
                setImmediate(async () => {
                  try {
                    const carrierEmail = (orderData.carrierEmail && 
                                         orderData.carrierEmail !== 'Not available' && 
                                         orderData.carrierEmail !== 'N/A' && 
                                         orderData.carrierEmail.includes('@')) 
                                         ? orderData.carrierEmail 
                                         : 'dispatch@centralfleet.com'
                    
                    const carrierEmailResult = await emailQueueService.queueEmail({
                      recipientEmail: carrierEmail,
                      templateType: 'carrier_delivery_confirmation',
                      relatedEntityType: 'order',
                      relatedEntityId: orderData.orderId || orderId.toString(),
                      templateData: {
                        carrierEmail: carrierEmail,
                        carrierName: orderData.carrierName || 'Carrier',
                        orderId: orderData.orderId || orderId.toString(),
                        vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                        deliveryDate: orderData.actualDeliveryDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                        deliveryLocation: `${orderData.quote.deliveryAddress}, ${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                        carrierOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier-orders/${orderData.orderId}`,
                      }
                    })
                    
                    if (carrierEmailResult.success && !carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier delivery confirmation sent successfully: ${carrierEmailResult.messageId}`)
                    } else if (carrierEmailResult.skipped) {
                      console.log(`[PRISMA MIDDLEWARE] Carrier delivery confirmation skipped: ${carrierEmailResult.reason}`)
                    } else {
                      console.error(`[PRISMA MIDDLEWARE] Failed to send carrier delivery confirmation: ${carrierEmailResult.error}`)
                    }
                  } catch (error) {
                    console.error('[PRISMA MIDDLEWARE] Error sending carrier delivery confirmation:', error)
                  }
                })
              }
              break
              
            default:
              console.log(`[PRISMA MIDDLEWARE] No email template for status: ${newStatus}`)
              break
          }
        } catch (error) {
          console.error('[PRISMA MIDDLEWARE] Error sending status email:', error)
        } finally {
          // Clean up cache
          orderStatusCache.delete(orderId)
        }
      })
    }
    
    // Clean up cache if no status change
    if (oldStatus && newStatus && oldStatus === newStatus) {
      orderStatusCache.delete(orderId)
    }
  }
  
  return result
})

// // Order date change middleware - send carrier notifications for pickup/delivery date updates
// prisma.$use(async (params, next) => {
//   // Skip middleware entirely if bypass is enabled (for bulk operations)
//   if (middlewareBypass) {
//     return next(params)
//   }

//   // Store old date values before update - ONLY if date fields are being updated
//   let oldPickupDate: Date | null = null
//   let oldDeliveryDate: Date | null = null
//   let oldActualPickupDate: Date | null = null
//   let oldActualDeliveryDate: Date | null = null

//   if (params.model === 'Order' && params.action === 'update' && params.args?.where?.id) {
//     const orderId = params.args.where.id
    
//     // Check if any date fields are being updated
//     const dateFields = ['estimatedPickupDate', 'estimatedDeliveryDate', 'actualPickupDate', 'actualDeliveryDate']
//     const isDateUpdate = dateFields.some(field => params.args?.data?.[field] !== undefined)
    
//     if (isDateUpdate) {
//       // Get current date values to compare
//       const currentOrder = await prisma.order.findUnique({
//         where: { id: orderId },
//         select: { 
//           estimatedPickupDate: true,
//           estimatedDeliveryDate: true,
//           actualPickupDate: true,
//           actualDeliveryDate: true,
//           emailCarrierOnStatusChange: true
//         },
//       })
      
//       if (currentOrder) {
//         oldPickupDate = currentOrder.estimatedPickupDate
//         oldDeliveryDate = currentOrder.estimatedDeliveryDate
//         oldActualPickupDate = currentOrder.actualPickupDate
//         oldActualDeliveryDate = currentOrder.actualDeliveryDate
//       }
//     }
//   }
  
//   const result = await next(params)
  
//   // Check for date changes after update - ONLY if dates were updated (and not bypassed)
//   if (!middlewareBypass && params.model === 'Order' && params.action === 'update' && result?.id) {
//     const orderId = result.id
//     const newPickupDate = result.estimatedPickupDate
//     const newDeliveryDate = result.estimatedDeliveryDate
//     const newActualPickupDate = result.actualPickupDate
//     const newActualDeliveryDate = result.actualDeliveryDate
    
//     // Check if any dates actually changed
//     const pickupDateChanged = oldPickupDate?.getTime() !== newPickupDate?.getTime()
//     const deliveryDateChanged = oldDeliveryDate?.getTime() !== newDeliveryDate?.getTime()
//     const actualPickupDateChanged = oldActualPickupDate?.getTime() !== newActualPickupDate?.getTime()
//     const actualDeliveryDateChanged = oldActualDeliveryDate?.getTime() !== newActualDeliveryDate?.getTime()
    
//     if (pickupDateChanged || deliveryDateChanged || actualPickupDateChanged || actualDeliveryDateChanged) {
//       setImmediate(async () => {
//         try {
//           // Get complete order data with relations
//           const orderData = await prisma.order.findUnique({
//             where: { id: orderId },
//             include: {
//               user: true,
//               quote: {
//                 include: {
//                   vehicles: true,
//                 },
//               },
//             },
//           })
          
//           // Guard against null results
//           if (!orderData) {
//             return
//           }

//           // Send customer notification if enabled and customer exists
//           if (orderData.user?.email) {
//             setImmediate(async () => {
//               try {
//                 // Determine which dates changed and create appropriate message
//                 const changedDates = []
//                 if (pickupDateChanged) {
//                   changedDates.push(`Pickup Date: ${oldPickupDate?.toLocaleDateString() || 'TBD'} → ${newPickupDate?.toLocaleDateString() || 'TBD'}`)
//                 }
//                 if (deliveryDateChanged) {
//                   changedDates.push(`Delivery Date: ${oldDeliveryDate?.toLocaleDateString() || 'TBD'} → ${newDeliveryDate?.toLocaleDateString() || 'TBD'}`)
//                 }
//                 if (actualPickupDateChanged) {
//                   changedDates.push(`Actual Pickup: ${oldActualPickupDate?.toLocaleDateString() || 'TBD'} → ${newActualPickupDate?.toLocaleDateString() || 'TBD'}`)
//                 }
//                 if (actualDeliveryDateChanged) {
//                   changedDates.push(`Actual Delivery: ${oldActualDeliveryDate?.toLocaleDateString() || 'TBD'} → ${newActualDeliveryDate?.toLocaleDateString() || 'TBD'}`)
//                 }
                
//                 // const customerEmailResult = {
//                 //   success: true,
//                 //   skipped: false,
//                 //   messageId: 'test@test.com'
//                 // }
//                 const customerEmailResult = await emailQueueService.queueEmail({
//                   recipientEmail: orderData.user.email,
//                   templateType: 'customer_date_update',
//                   relatedEntityType: 'order',
//                   relatedEntityId: orderData.orderId || orderId.toString(),
//                   templateData: {
//                     customerEmail: orderData.user.email,
//                     customerName: orderData.user.firstName || 'Customer',
//                     orderId: orderData.orderId || orderId.toString(),
//                     vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
//                     pickupLocation: `${orderData.quote.pickupAddress}, ${orderData.quote.pickupCity}, ${orderData.quote.pickupState}`,
//                     deliveryLocation: `${orderData.quote.deliveryAddress}, ${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
//                     updatedDates: changedDates.join('\n'),
//                     currentPickupDate: newPickupDate?.toLocaleDateString() || 'TBD',
//                     currentDeliveryDate: newDeliveryDate?.toLocaleDateString() || 'TBD',
//                     currentActualPickupDate: newActualPickupDate?.toLocaleDateString() || 'TBD',
//                     currentActualDeliveryDate: newActualDeliveryDate?.toLocaleDateString() || 'TBD',
//                     customerOrderLink: `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${orderData.orderId}`,
//                   }
//                 })
                
//                 if (customerEmailResult.success && !customerEmailResult.skipped) {
//                   console.log(`[PRISMA MIDDLEWARE] Customer date update email sent successfully: ${customerEmailResult.messageId}`)
//                 } else if (customerEmailResult.skipped) {
//                   console.log(`[PRISMA MIDDLEWARE] Customer date update email skipped: ${customerEmailResult.reason}`)
//                 } else {
//                   console.error(`[PRISMA MIDDLEWARE] Failed to send customer date update email: ${customerEmailResult.error}`)
//                 }
//               } catch (error) {
//                 console.error('[PRISMA MIDDLEWARE] Error sending customer date update email:', error)
//               }
//             })
//           }
//         } catch (error) {
//           console.error('[PRISMA MIDDLEWARE] Error processing date change notification:', error)
//         }
//       })
//     }
//   }
  
//   return result
// })


// Invoice payment confirmation middleware
usePrismaMiddleware(async (params, next) => {
  if (params.model === 'Invoice' && params.action === 'update') {
    const result = await next(params)
    
    // Check if status changed to PAID
    if (result?.status === 'PAID' && params.args?.data?.status === 'PAID') {
      setImmediate(async () => {
        try {
          // Get complete invoice data with relations
          const invoiceData = await prisma.invoice.findUnique({
            where: { invoiceId: result.invoiceId },
            include: {
              user: true,
              order: {
                include: {
                  quote: {
                    include: {
                      vehicles: true,
                    },
                  },
                },
              },
            },
          })
          
          const shouldEmailCustomer = false
          if (invoiceData?.user?.email && invoiceData?.order?.quote && shouldEmailCustomer) {
            console.log(`[PRISMA MIDDLEWARE] Sending payment confirmation for invoice ${result.invoiceId}`)
            
            const emailResult = await emailQueueService.queueEmail({
              recipientEmail: invoiceData.user.email,
              templateType: 'payment_confirmation',
              relatedEntityType: 'invoice',
              relatedEntityId: result.invoiceId,
              templateData: {
                customerEmail: invoiceData.user.email,
                customerName: invoiceData.user.firstName || 'Customer',
                invoiceId: result.invoiceId,
                orderId: invoiceData.order.orderId || invoiceData.order.id.toString(),
                amountPaid: `$${invoiceData.totalAmount.toFixed(2)}`,
                paymentDate: result.paidDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                paymentMethod: result.paymentMethod || 'Credit Card',
                vehicleDetails: invoiceData.order.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
              }
            })
            
            if (emailResult.success && !emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Payment confirmation email sent successfully: ${emailResult.messageId}`)
            } else if (emailResult.skipped) {
              console.log(`[PRISMA MIDDLEWARE] Payment confirmation email skipped: ${emailResult.reason}`)
            } else {
              console.error(`[PRISMA MIDDLEWARE] Failed to send payment confirmation email: ${emailResult.error}`)
            }
          } else {
            console.log(`[PRISMA MIDDLEWARE] Skipping payment confirmation email for invoice ${result.invoiceId} (customer email flag disabled)`)
          }
        } catch (error) {
          console.error('[PRISMA MIDDLEWARE] Error sending payment confirmation email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma