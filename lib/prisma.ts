import { PrismaClient } from '@prisma/client'
import { EmailTemplateService } from './services/email-template-service'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Initialize email service for middleware
const emailService = new EmailTemplateService()

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  // log: ['query', 'info', 'warn', 'error'],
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
// EMAIL INTEGRATION MIDDLEWARE
// ============================================================================

// Store previous order status for comparison
const orderStatusCache = new Map<number, string>()

// Enhanced email deduplication with status tracking
interface EmailStatus {
  status: 'pending' | 'sent' | 'failed'
  timestamp: number
  attempts: number
  operation: string
}

const emailStatusCache = new Map<string, EmailStatus>()

// Helper function to generate unique email key for business logic (not operation-specific)
function generateEmailKey(type: string, entityId: string | number, status?: string): string {
  return `${type}:${entityId}:${status || 'default'}`
}

// Atomic check-and-reserve function to prevent race conditions
function reserveEmailSending(key: string, operation: string = 'unknown'): boolean {
  const existing = emailStatusCache.get(key)
  const now = Date.now()
  const fiveMinutesAgo = now - (5 * 60 * 1000)
  
  // Clean up stale entries before checking
  cleanupStaleEntries()
  
  // If email was recently sent or is currently pending, skip
  if (existing) {
    if (existing.status === 'sent' && existing.timestamp > fiveMinutesAgo) {
      console.log(`[EMAIL DEDUPLICATION] Skipping - email already sent recently for key: ${key}`)
      return false
    }
    if (existing.status === 'pending' && existing.timestamp > (now - (2 * 60 * 1000))) {
      console.log(`[EMAIL DEDUPLICATION] Skipping - email currently pending for key: ${key}`)
      return false
    }
  }
  
  // Reserve this email key immediately (synchronous - prevents race conditions)
  emailStatusCache.set(key, {
    status: 'pending',
    timestamp: now,
    attempts: existing ? existing.attempts + 1 : 1,
    operation
  })
  
  console.log(`[EMAIL DEDUPLICATION] Reserved email sending for key: ${key}, operation: ${operation}`)
  return true // Successfully reserved
}

// Mark email as successfully sent
function markEmailAsSent(key: string): void {
  const existing = emailStatusCache.get(key)
  if (existing) {
    emailStatusCache.set(key, {
      ...existing,
      status: 'sent',
      timestamp: Date.now()
    })
    console.log(`[EMAIL DEDUPLICATION] Marked email as sent for key: ${key}`)
  }
}

// Mark email as failed
function markEmailAsFailed(key: string, error?: string): void {
  const existing = emailStatusCache.get(key)
  if (existing) {
    emailStatusCache.set(key, {
      ...existing,
      status: 'failed',
      timestamp: Date.now()
    })
    console.log(`[EMAIL DEDUPLICATION] Marked email as failed for key: ${key}, error: ${error}`)
  }
}

// Clean up stale entries to prevent memory leaks and allow retries
function cleanupStaleEntries(): void {
  const now = Date.now()
  const tenMinutesAgo = now - (10 * 60 * 1000) // Stale pending threshold
  const oneHourAgo = now - (60 * 60 * 1000)    // Failed retry threshold
  const oneDayAgo = now - (24 * 60 * 60 * 1000) // Sent cleanup threshold
  
  let cleanedCount = 0
  
  for (const [key, entry] of emailStatusCache.entries()) {
    if (entry.status === 'pending' && entry.timestamp < tenMinutesAgo) {
      // Stale pending - mark as failed to allow retry
      entry.status = 'failed'
      console.log(`[EMAIL DEDUPLICATION] Marked stale pending email as failed: ${key}`)
    } else if (entry.status === 'failed' && entry.timestamp < oneHourAgo) {
      // Old failed - remove to allow retry
      emailStatusCache.delete(key)
      cleanedCount++
    } else if (entry.status === 'sent' && entry.timestamp < oneDayAgo) {
      // Old sent - clean up to save memory
      emailStatusCache.delete(key)
      cleanedCount++
    }
  }
  
  if (cleanedCount > 0) {
    console.log(`[EMAIL DEDUPLICATION] Cleaned up ${cleanedCount} old email entries`)
  }
}

// Quote creation middleware - send customer confirmation
prisma.$use(async (params, next) => {
  if (params.model === 'Quote' && params.action === 'create') {
    const result = await next(params)
    
    // Fire-and-forget email sending (don't block DB operation)
    if (result?.quoteId) {
      setImmediate(async () => {
        try {
          const emailKey = generateEmailKey('quote_confirmation', result.quoteId)
          
          // Atomic check-and-reserve to prevent race conditions
          if (!reserveEmailSending(emailKey, 'quote_confirmation')) {
            return // Email already handled or pending
          }
          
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
            
            const emailResult = await emailService.sendQuoteConfirmationToCustomer({
              customerEmail: quoteData.user.email,
              customerName: quoteData.user.firstName || 'Customer',
              quoteId: result.quoteId,
              pickupLocation: `${quoteData.pickupCity}, ${quoteData.pickupState}`,
              deliveryLocation: `${quoteData.deliveryCity}, ${quoteData.deliveryState}`,
              vehicleDetails: quoteData.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
              customerPortalLink: `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard`,
            })
            
            if (emailResult.success) {
              markEmailAsSent(emailKey)
              console.log(`[PRISMA MIDDLEWARE] Quote confirmation email sent successfully: ${emailResult.messageId}`)
            } else {
              markEmailAsFailed(emailKey, emailResult.error)
              console.error(`[PRISMA MIDDLEWARE] Failed to send quote confirmation email: ${emailResult.error}`)
            }
          }
        } catch (error) {
          const emailKey = generateEmailKey('quote_confirmation', result.quoteId)
          markEmailAsFailed(emailKey, error instanceof Error ? error.message : 'Unknown error')
          console.error('[PRISMA MIDDLEWARE] Error sending quote confirmation email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

// CarrierQuoteRequest creation middleware - send carrier quote request
prisma.$use(async (params, next) => {
  if (params.model === 'CarrierQuoteRequest' && params.action === 'create') {
    const result = await next(params)
    
    // Fire-and-forget email sending
    if (result?.id) {
      setImmediate(async () => {
        try {
          const emailKey = generateEmailKey('carrier_quote_request', result.id)
          
          // Atomic check-and-reserve to prevent race conditions
          if (!reserveEmailSending(emailKey, 'carrier_quote_request')) {
            return // Email already handled or pending
          }
          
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
            
            const emailResult = await emailService.sendQuoteRequestToCarrier({
              carrierEmail: requestData.carrier.contactEmail,
              carrierName: requestData.carrier.name || 'Carrier',
              quoteId: requestData.quote.quoteId,
              pickupLocation: `${requestData.quote.pickupCity}, ${requestData.quote.pickupState}`,
              deliveryLocation: `${requestData.quote.deliveryCity}, ${requestData.quote.deliveryState}`,
              vehicleDetails: requestData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
              carrierQuoteLink: `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/quotes/${requestData.id}`,
            })
            
            if (emailResult.success) {
              markEmailAsSent(emailKey)
              console.log(`[PRISMA MIDDLEWARE] Carrier quote request email sent successfully: ${emailResult.messageId}`)
            } else {
              markEmailAsFailed(emailKey, emailResult.error)
              console.error(`[PRISMA MIDDLEWARE] Failed to send carrier quote request email: ${emailResult.error}`)
            }
          }
        } catch (error) {
          const emailKey = generateEmailKey('carrier_quote_request', result.id)
          markEmailAsFailed(emailKey, error instanceof Error ? error.message : 'Unknown error')
          console.error('[PRISMA MIDDLEWARE] Error sending carrier quote request email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

// Order status change middleware - send status-based emails
prisma.$use(async (params, next) => {
  // Capture old status before update
  if (params.model === 'Order' && params.action === 'update' && params.args?.where?.id) {
    const orderId = params.args.where.id
    
    // Get current status before update
    const currentOrder = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    })
    
    if (currentOrder?.status) {
      orderStatusCache.set(orderId, currentOrder.status)
    }
  }
  
  const result = await next(params)
  
  // Check for status changes after update
  if (params.model === 'Order' && params.action === 'update' && result?.id) {
    const orderId = result.id
    const oldStatus = orderStatusCache.get(orderId)
    const newStatus = result.status
    
    // Only send email if status actually changed
    if (oldStatus && newStatus && oldStatus !== newStatus) {
      setImmediate(async () => {
        try {
          const emailKey = generateEmailKey('order_status', orderId, newStatus)
          
          // Atomic check-and-reserve to prevent race conditions
          if (!reserveEmailSending(emailKey, `order_status_${newStatus}`)) {
            orderStatusCache.delete(orderId)
            return // Email already handled or pending
          }
          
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
            },
          })
          
          if (orderData?.user?.email && orderData?.quote) {
            console.log(`[PRISMA MIDDLEWARE] Order status changed: ${oldStatus} → ${newStatus} for order ${orderId}`)
            
            let emailResult
            
            switch (newStatus) {
              case 'CONFIRMED':
                emailResult = await emailService.sendOrderConfirmationToCustomer({
                  customerEmail: orderData.user.email,
                  customerName: orderData.user.firstName || 'Customer',
                  orderId: orderData.orderId || orderId.toString(),
                  quoteId: orderData.quote.quoteId,
                  pickupLocation: `${orderData.quote.pickupCity}, ${orderData.quote.pickupState}`,
                  deliveryLocation: `${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                  vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                  estimatedPickupDate: orderData.estimatedPickupDate?.toLocaleDateString() || 'TBD',
                  estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toLocaleDateString() || 'TBD',
                  trackingLink: `${process.env.NEXT_PUBLIC_BASE_URL}/track/${orderData.orderId}`,
                })
                break
                
              case 'IN_TRANSIT':
                emailResult = await emailService.sendPickupNotificationToCustomer({
                  customerEmail: orderData.user.email,
                  customerName: orderData.user.firstName || 'Customer',
                  orderId: orderData.orderId || orderId.toString(),
                  vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                  carrierName: orderData.carrierName || 'Assigned Carrier',
                  pickupDate: orderData.actualPickupDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                  estimatedDeliveryDate: orderData.estimatedDeliveryDate?.toLocaleDateString() || 'TBD',
                  trackingInfo: orderData.trackingNumber || 'Available in customer portal',
                })
                break
                
              case 'DELIVERED':
                emailResult = await emailService.sendDeliveryConfirmationToCustomer({
                  customerEmail: orderData.user.email,
                  customerName: orderData.user.firstName || 'Customer',
                  orderId: orderData.orderId || orderId.toString(),
                  vehicleDetails: orderData.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
                  deliveryDate: orderData.actualDeliveryDate?.toLocaleDateString() || new Date().toLocaleDateString(),
                  deliveryLocation: `${orderData.quote.deliveryCity}, ${orderData.quote.deliveryState}`,
                })
                break
            }
            
            if (emailResult) {
              if (emailResult.success) {
                markEmailAsSent(emailKey)
                console.log(`[PRISMA MIDDLEWARE] Status email sent successfully: ${emailResult.messageId}`)
              } else {
                markEmailAsFailed(emailKey, emailResult.error)
                console.error(`[PRISMA MIDDLEWARE] Failed to send status email: ${emailResult.error}`)
              }
            }
          }
        } catch (error) {
          const emailKey = generateEmailKey('order_status', orderId, newStatus)
          markEmailAsFailed(emailKey, error instanceof Error ? error.message : 'Unknown error')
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

// Invoice payment confirmation middleware
prisma.$use(async (params, next) => {
  if (params.model === 'Invoice' && params.action === 'update') {
    const result = await next(params)
    
    // Check if status changed to PAID
    if (result?.status === 'PAID' && params.args?.data?.status === 'PAID') {
      setImmediate(async () => {
        try {
          const emailKey = generateEmailKey('payment_confirmation', result.invoiceId, 'PAID')
          
          // Atomic check-and-reserve to prevent race conditions
          if (!reserveEmailSending(emailKey, 'payment_confirmation')) {
            return // Email already handled or pending
          }
          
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
          
          if (invoiceData?.user?.email && invoiceData?.order?.quote) {
            console.log(`[PRISMA MIDDLEWARE] Sending payment confirmation for invoice ${result.invoiceId}`)
            
            const emailResult = await emailService.sendPaymentConfirmationToCustomer({
              customerEmail: invoiceData.user.email,
              customerName: invoiceData.user.firstName || 'Customer',
              invoiceId: result.invoiceId,
              orderId: invoiceData.order.orderId || invoiceData.order.id.toString(),
              amountPaid: `$${invoiceData.totalAmount.toFixed(2)}`,
              paymentDate: result.paidDate?.toLocaleDateString() || new Date().toLocaleDateString(),
              paymentMethod: result.paymentMethod || 'Credit Card',
              vehicleDetails: invoiceData.order.quote.vehicles.map(v => `${v.year} ${v.make} ${v.model}`).join(', '),
            })
            
            if (emailResult.success) {
              markEmailAsSent(emailKey)
              console.log(`[PRISMA MIDDLEWARE] Payment confirmation email sent successfully: ${emailResult.messageId}`)
            } else {
              markEmailAsFailed(emailKey, emailResult.error)
              console.error(`[PRISMA MIDDLEWARE] Failed to send payment confirmation email: ${emailResult.error}`)
            }
          }
        } catch (error) {
          const emailKey = generateEmailKey('payment_confirmation', result.invoiceId, 'PAID')
          markEmailAsFailed(emailKey, error instanceof Error ? error.message : 'Unknown error')
          console.error('[PRISMA MIDDLEWARE] Error sending payment confirmation email:', error)
        }
      })
    }
    
    return result
  }
  
  return next(params)
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma