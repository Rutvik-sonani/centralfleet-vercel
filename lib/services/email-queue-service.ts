import { prisma } from '../prisma'
import { EmailTemplateService, type EmailAttachment } from './email-template-service'
import { createId } from '@paralleldrive/cuid2'
import { EmailLogStatus } from '@prisma/client'

// Initialize email template service
const emailTemplateService = new EmailTemplateService()

export interface EmailQueueOptions {
  recipientEmail?: string | string[]  // Support both single email and array of emails
  templateType: string
  templateData: any
  relatedEntityType?: string
  relatedEntityId?: string
  priority?: 'low' | 'normal' | 'high'
  ccEmail?: string[]
  customSubject?: string
  customContent?: string
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
  skipped?: boolean
  reason?: string
}

export class EmailQueueService {
  /**
   * Generate a unique email key based on context
   * This key is used to prevent duplicate emails
   */
  private generateEmailKey(
    templateType: string,
    recipientEmail: string,
    relatedEntityType?: string,
    relatedEntityId?: string
  ): string {
    const keyParts = [templateType, recipientEmail]
    
    if (relatedEntityType && relatedEntityId) {
      keyParts.push(relatedEntityType, relatedEntityId)
    }
    
    // Add a date component to allow the same email once per day if needed
    // For testing: include hours/minutes to allow multiple sends per day
    const dateComponent = new Date().toISOString().slice(0, 16) // YYYY-MM-DDTHH:MM
    keyParts.push(dateComponent)
    
    return keyParts.join(':')
  }

  /**
   * Queue and send an email with database-based deduplication
   */
  async queueEmail(options: EmailQueueOptions): Promise<EmailResult> {
    const {
      recipientEmail,
      templateType,
      templateData,
      relatedEntityType,
      relatedEntityId,
      priority = 'normal',
      ccEmail,
      customSubject,
      customContent
    } = options

    // Handle multiple recipients or single recipient
    const recipientEmails = Array.isArray(recipientEmail)
      ? recipientEmail
      : recipientEmail
        ? [recipientEmail]
        : []

    if (recipientEmails.length === 0) {
      return {
        success: false,
        error: 'No recipient email(s) provided'
      }
    }

    // Global kill-switch: stops all outbound mail from this service without removing callers.
    // Set SKIP_ALL_EMAILS=true in .env (see .env email section).
    if (process.env.SKIP_ALL_EMAILS === 'true') {
      console.log(`[EMAIL QUEUE] SKIP_ALL_EMAILS: skip send (${templateType})`)
      return {
        success: true,
        skipped: true,
        reason: 'SKIP_ALL_EMAILS'
      }
    }

    console.log(`[EMAIL QUEUE] Received options:`, {
      recipientEmails,
      ccEmail,
      customSubject,
      templateType
    })

    // Generate unique email key for each recipient
    const emailKey = this.generateEmailKey(
      templateType,
      recipientEmails.join(','), // Join multiple emails for the key
      relatedEntityType,
      relatedEntityId
    )

    console.log(`[EMAIL QUEUE] Processing email: ${emailKey}`)
    console.log(`[EMAIL QUEUE] Email options:`, {
      recipientEmails,
      ccEmail,
      templateType,
      customSubject
    })

    try {
      // Attempt to create email log entry (atomic operation)
      const emailLog = await prisma.emailLog.create({
        data: {
          id: createId(),
          emailKey,
          recipientEmail: recipientEmails[0], // Store first recipient as primary for backward compatibility
          templateType,
          relatedEntityType,
          relatedEntityId,
          status: EmailLogStatus.PENDING,
          attempts: 1,
          emailData: {
            ...templateData,
            ccEmail: ccEmail,
            customSubject,
            customContent,
            recipientEmails: recipientEmails, // Store all recipients for processing
          },
        }
      })

      console.log(`[EMAIL QUEUE] Email reserved: ${emailKey}`)
      console.log(`[EMAIL QUEUE] Stored emailData:`, {
        recipientEmails,
        ccEmail,
        customSubject,
        customContent
      })

      // Send the email
      return await this.sendEmail(emailLog.id, templateData)

    } catch (error: any) {
      // Check if it's a unique constraint violation
      if (error.code === 'P2002' && error.meta?.target?.includes('email_key')) {
        console.log(`[EMAIL QUEUE] Email already sent/queued: ${emailKey}`)
        return {
          success: true,
          skipped: true,
          reason: 'Email already processed for this key'
        }
      }

      console.error(`[EMAIL QUEUE] Error queuing email: ${emailKey}`, error)
      return {
        success: false,
        error: error.message || 'Unknown error queuing email'
      }
    }
  }

  /**
   * Send the actual email and update the log
   */
  private async sendEmail(emailLogId: string, templateData: any): Promise<EmailResult> {
    try {
      // Get the email log entry
      const emailLog = await prisma.emailLog.findUnique({
        where: { id: emailLogId }
      })

      if (!emailLog) {
        throw new Error('Email log not found')
      }

      let emailResult: any

      // Route to appropriate email method based on template type
      switch (emailLog.templateType) {
        case 'quote_confirmation':
          emailResult = await emailTemplateService.sendQuoteConfirmationToCustomer(templateData)
          break
        case 'order_confirmation':
          // Transform data for order confirmation
          const orderConfirmationData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            orderId: templateData.orderId || 'N/A',
            quoteId: templateData.quoteId || 'N/A',
            pickupLocation: templateData.pickupLocation || 'Pickup Location',
            deliveryLocation: templateData.deliveryLocation || 'Delivery Location',
            vehicleDetails: templateData.vehicleDetails || 'Vehicle',
            estimatedPickupDate: templateData.estimatedPickupDate || 'TBD',
            estimatedDeliveryDate: templateData.estimatedDeliveryDate || 'TBD',
            trackingLink: templateData.trackingLink || `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${templateData.orderId || 'unknown'}`
          }
          emailResult = await emailTemplateService.sendOrderConfirmationToCustomer(orderConfirmationData)
          break
        case 'order_status_update':
          emailResult = await emailTemplateService.sendOrderStatusUpdateToCustomer(templateData)
          break
        case 'pickup_notification':
          emailResult = await emailTemplateService.sendPickupNotificationToCustomer(templateData)
          break
        case 'delivery_confirmation':
          emailResult = await emailTemplateService.sendDeliveryConfirmationToCustomer(templateData)
          break
        case 'payment_confirmation':
          emailResult = await emailTemplateService.sendPaymentConfirmationToCustomer(templateData)
          break
        case 'carrier_quote_request':
          emailResult = await emailTemplateService.sendQuoteRequestToCarrier(templateData)
          break
        case 'carrier_availability_request':
          emailResult = await emailTemplateService.sendAvailabilityRequestToCarrier(templateData)
          break
        case 'quote_ready':
          emailResult = await emailTemplateService.sendQuoteReadyToCustomer(templateData)
          break
        case 'quote_accepted':
          emailResult = await emailTemplateService.sendQuoteAcceptedToCustomer(templateData)
          break
        case 'invoice_sent':
          // Use template #8 (Invoice Sent) with template data
          const emailData = emailLog.emailData as any
          const ccEmails = emailData?.ccEmail || []
          const recipientEmails = emailData?.recipientEmails || [emailLog.recipientEmail]

          console.log(`[EMAIL QUEUE] Invoice email data:`, {
            recipientEmails: recipientEmails,
            ccEmails: ccEmails,
            emailData: emailData
          })

          // Prepare PDF attachment if available
          const attachments = []
          if (templateData.pdfBuffer) {
            attachments.push({
              filename: `invoice-${templateData.invoiceId || 'unknown'}.pdf`,
              content: templateData.pdfBuffer,
              contentType: 'application/pdf'
            })
            console.log(`[EMAIL QUEUE] PDF attachment prepared: ${attachments[0].filename}`)
          }

          emailResult = await emailTemplateService.sendEmail({
            templateId: 'invoice_sent',
            to: recipientEmails, // Use array of recipients
            cc: ccEmails && ccEmails.length > 0 ? ccEmails : undefined,
            variables: {
              CUSTOMER_NAME: templateData.customerName || 'Customer',
              ORDER_ID: templateData.orderId || 'N/A',
              VEHICLE_DETAILS: templateData.vehicleDetails || 'Vehicle',
              PICKUP_ADDRESS: templateData.pickupAddress || 'Pickup Location',
              DELIVERY_ADDRESS: templateData.deliveryAddress || 'Delivery Location',
              AMOUNT: templateData.amount || '$0.00',
              // Keep for backward compatibility; template no longer renders link.
              INVOICE_LINK: templateData.invoiceLink || `${process.env.NEXT_PUBLIC_BASE_URL}/invoices/${templateData.orderId || 'unknown'}`
            },
            // Attach the generated invoice PDF bytes (not a URL).
            attachments: attachments
          })
          break
        case 'carrier_dispatch': {
          const internalOrderId = templateData.internalOrderId as number | undefined
          let extraAttachments: EmailAttachment[] = []
          if (typeof internalOrderId === 'number' && !Number.isNaN(internalOrderId)) {
            const { loadOrderDocumentsAsEmailAttachments } = await import(
              '@/lib/order-document-attachments'
            )
            extraAttachments = await loadOrderDocumentsAsEmailAttachments(internalOrderId)
          }
          const { internalOrderId: _omit, ...dispatchPayload } = templateData
          emailResult = await emailTemplateService.sendDispatchToCarrier({
            ...dispatchPayload,
            extraAttachments,
          })
          break
        }
        case 'carrier_pickup_notification':
          // Map to dedicated carrier pickup template
          emailResult = await emailTemplateService.sendEmail({
            templateId: 'carrier_pickup_notification',
            to: emailLog.recipientEmail,
            variables: {
              CARRIER_NAME: templateData.carrierName || 'Carrier',
              ORDER_ID: templateData.orderId || 'N/A',
              VEHICLE_DETAILS: templateData.vehicleDetails || 'Vehicle',
              PICKUP_DATE: templateData.pickupDate || new Date().toLocaleDateString(),
              ETA_DATE: templateData.estimatedDeliveryDate || 'TBD',
              PICKUP_LOCATION: templateData.pickupLocation || 'Pickup Location',
              DELIVERY_LOCATION: templateData.deliveryLocation || 'Delivery Location',
              CARRIER_ORDER_LINK: templateData.carrierOrderLink || `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/orders/${templateData.orderId || ''}`
            }
          })
          break
          case 'carrier_delivery_confirmation':
            emailResult = await emailTemplateService.sendEmail({
              templateId: 'carrier_delivery_confirmation',
              to: emailLog.recipientEmail,
              variables: {
                CARRIER_NAME: templateData.carrierName || 'Carrier',
                ORDER_ID: templateData.orderId || 'N/A',
                VEHICLE_DETAILS: templateData.vehicleDetails || 'Vehicle',
                DELIVERY_DATE: templateData.deliveryDate || new Date().toLocaleDateString(),
                DELIVERY_LOCATION: templateData.deliveryLocation || 'Delivery Location',
                CARRIER_ORDER_LINK: templateData.carrierOrderLink || `${process.env.NEXT_PUBLIC_BASE_URL}/carrier/orders/${templateData.orderId || ''}`
              }
            })
            break
          case 'customer_date_update':
            emailResult = await emailTemplateService.sendEmail({
              templateId: 'customer_date_update',
              to: emailLog.recipientEmail,
              variables: {
                CUSTOMER_NAME: templateData.customerName || 'Customer',
                ORDER_ID: templateData.orderId || 'N/A',
                VEHICLE_DETAILS: templateData.vehicleDetails || 'Vehicle',
                PICKUP_LOCATION: templateData.pickupLocation || 'Pickup Location',
                DELIVERY_LOCATION: templateData.deliveryLocation || 'Delivery Location',
                UPDATED_DATES: templateData.updatedDates || 'Date changes',
                CURRENT_PICKUP_DATE: templateData.currentPickupDate || 'TBD',
                CURRENT_DELIVERY_DATE: templateData.currentDeliveryDate || 'TBD',
                CURRENT_ACTUAL_PICKUP_DATE: templateData.currentActualPickupDate || 'TBD',
                CURRENT_ACTUAL_DELIVERY_DATE: templateData.currentActualDeliveryDate || 'TBD',
                CUSTOMER_ORDER_LINK: templateData.customerOrderLink || `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${templateData.orderId || ''}`
              }
            })
            break
        case 'carrier_follow_up':
          emailResult = await emailTemplateService.sendCarrierFollowUpEmail(templateData)
          break
        case 'carrier_missed_pickup':
          emailResult = await emailTemplateService.sendMissedPickupNotification(templateData)
          break
        case 'carrier_missed_delivery':
          emailResult = await emailTemplateService.sendMissedDeliveryNotification(templateData)
          break
        case 'email_verification':
          emailResult = await emailTemplateService.sendEmailVerification(templateData)
          break
        case 'admin_invite':
          emailResult = await emailTemplateService.sendAdminInvitation(templateData)
          break
        case 'password_reset':
          emailResult = await emailTemplateService.sendPasswordReset(templateData)
          break
        case 'notification_quote':
          emailResult = await emailTemplateService.sendQuoteConfirmationToCustomer(templateData)
          break
        case 'notification_order_update':
          // Transform notification data to match the expected format
          console.log(`[EMAIL QUEUE] Processing notification_order_update with templateData:`, JSON.stringify(templateData, null, 2))
          
          const orderUpdateData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            orderId: templateData.orderId || 'N/A',
            orderNumber: templateData.orderId || 'N/A',
            subject: templateData.template?.subject || 'Order Update',
            message: templateData.template?.html || templateData.template?.text || 'Order status has been updated.',
            status: templateData.status || 'Updated',
            pickupLocation: templateData.pickupLocation || 'TBD',
            deliveryLocation: templateData.deliveryLocation || 'TBD',
            vehicle: templateData.vehicleDetails || 'Vehicle',
            trackingLink: templateData.trackingLink
          }
          
          console.log(`[EMAIL QUEUE] Transformed orderUpdateData:`, JSON.stringify(orderUpdateData, null, 2))
          emailResult = await emailTemplateService.sendOrderStatusUpdateToCustomer(orderUpdateData)
          break
        case 'notification_payment':
          // Transform notification data for payment confirmation
          const paymentData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            invoiceId: templateData.invoiceId || 'N/A',
            orderId: templateData.orderId || 'N/A',
            amountPaid: templateData.amountPaid || '0.00',
            paymentDate: templateData.paymentDate || new Date().toLocaleDateString(),
            paymentMethod: templateData.paymentMethod || 'Credit Card',
            vehicleDetails: templateData.vehicleDetails || 'Vehicle'
          }
          emailResult = await emailTemplateService.sendPaymentConfirmationToCustomer(paymentData)
          break
        case 'notification_delivery':
          // Transform notification data for delivery confirmation
          const deliveryData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            orderId: templateData.orderId || 'N/A',
            vehicleDetails: templateData.vehicleDetails || 'Vehicle',
            deliveryDate: templateData.deliveryDate || new Date().toLocaleDateString(),
            deliveryLocation: templateData.deliveryLocation || 'Delivery Location',
            carrierName: templateData.carrierName || 'Carrier'
          }
          emailResult = await emailTemplateService.sendDeliveryConfirmationToCustomer(deliveryData)
          break
        case 'notification_system':
          // Use order status update for system notifications
          const systemData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            orderId: templateData.orderId || 'N/A',
            orderNumber: templateData.orderId || 'N/A',
            subject: templateData.template?.subject || 'System Notification',
            message: templateData.template?.html || templateData.template?.text || 'System notification.',
            status: templateData.status || 'System Update',
            pickupLocation: templateData.pickupLocation || 'TBD',
            deliveryLocation: templateData.deliveryLocation || 'TBD',
            vehicle: templateData.vehicleDetails || 'Vehicle'
          }
          emailResult = await emailTemplateService.sendOrderStatusUpdateToCustomer(systemData)
          break
        case 'notification_reminder':
          // Use quote confirmation for reminders
          const reminderData = {
            customerEmail: templateData.recipient?.email || emailLog.recipientEmail,
            customerName: templateData.recipient?.firstName || 'Customer',
            quoteId: templateData.quoteId || 'N/A',
            pickupLocation: templateData.pickupLocation || 'Pickup Location',
            deliveryLocation: templateData.deliveryLocation || 'Delivery Location',
            vehicleDetails: templateData.vehicleDetails || 'Vehicle',
            customerPortalLink: templateData.customerPortalLink || `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard`
          }
          emailResult = await emailTemplateService.sendQuoteConfirmationToCustomer(reminderData)
          break
        case 'contact_added':
          // Transform notification data for contact added
          const contactData = {
            templateId: 'contact_added',
            to: emailLog.recipientEmail,
            variables: {
              ADMIN_NAME: templateData.adminName || 'Admin',
              CUSTOMER_NAME: templateData.customerName || 'Customer',
              CUSTOMER_ID: templateData.customerId || 'N/A',
              CONTACT_NAME: templateData.contactName || 'New Contact',
              CONTACT_EMAIL: templateData.contactEmail || '',
              CONTACT_PHONE: templateData.contactPhone || '',
              CONTACT_ROLE: templateData.contactRole || '',
              CUSTOMER_LINK: `${process.env.NEXT_PUBLIC_BASE_URL}/admin/customers/${templateData.customerId || ''}`
            }
          }
          emailResult = await emailTemplateService.sendEmail(contactData)
          break
        case 'admin_manual_resend': {
          const manualSubject = (templateData as { manualSubject?: string }).manualSubject || 'Notification'
          const manualBody = (templateData as { manualBody?: string }).manualBody || ''
          const escapeHtml = (s: string) =>
            s
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
          emailResult = await emailTemplateService.sendEmail({
            templateId: 'custom_html_email',
            to: emailLog.recipientEmail,
            variables: {
              CUSTOM_SUBJECT: manualSubject,
              CUSTOM_CONTENT: `<div style="white-space:pre-wrap;font-family:system-ui,sans-serif;line-height:1.5;">${escapeHtml(manualBody)}</div>`,
            },
          })
          break
        }
        default:
          throw new Error(`Unknown template type: ${emailLog.templateType}`)
      }

      if (emailResult.success) {
        // Update email log as sent
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: EmailLogStatus.SENT,
            messageId: emailResult.messageId,
            sentAt: new Date(),
            updatedAt: new Date()
          }
        })

        console.log(`[EMAIL QUEUE] Email sent successfully: ${emailLog.emailKey} - ${emailResult.messageId}`)
        
        return {
          success: true,
          messageId: emailResult.messageId
        }
      } else {
        // Update email log as failed
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: EmailLogStatus.FAILED,
            errorMessage: emailResult.error,
            updatedAt: new Date()
          }
        })

        console.error(`[EMAIL QUEUE] Email sending failed: ${emailLog.emailKey} - ${emailResult.error}`)
        
        return {
          success: false,
          error: emailResult.error
        }
      }

    } catch (error: any) {
      console.error(`[EMAIL QUEUE] Error sending email:`, error)
      
      // Update email log as failed
      try {
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: EmailLogStatus.FAILED,
            errorMessage: error.message || 'Unknown error',
            updatedAt: new Date()
          }
        })
      } catch (updateError) {
        console.error(`[EMAIL QUEUE] Error updating failed email log:`, updateError)
      }

      return {
        success: false,
        error: error.message || 'Unknown error sending email'
      }
    }
  }

  /**
   * Retry failed emails (for manual retry or scheduled job)
   */
  async retryFailedEmails(maxAttempts: number = 3): Promise<void> {
    const failedEmails = await prisma.emailLog.findMany({
      where: {
        status: EmailLogStatus.FAILED,
        attempts: { lt: maxAttempts },
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
      }
    })

    console.log(`[EMAIL QUEUE] Retrying ${failedEmails.length} failed emails`)

    for (const emailLog of failedEmails) {
      try {
        // Update attempt count
        await prisma.emailLog.update({
          where: { id: emailLog.id },
          data: {
            attempts: emailLog.attempts + 1,
            status: EmailLogStatus.PENDING
          }
        })

        // Retry sending
        await this.sendEmail(emailLog.id, emailLog.emailData)
      } catch (error) {
        console.error(`[EMAIL QUEUE] Error retrying email ${emailLog.id}:`, error)
      }
    }
  }

  /**
   * Clean up old email logs (for scheduled cleanup)
   */
  async cleanupOldLogs(daysToKeep: number = 30): Promise<void> {
    const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000)
    
    const result = await prisma.emailLog.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
        status: EmailLogStatus.SENT
      }
    })

    console.log(`[EMAIL QUEUE] Cleaned up ${result.count} old email logs`)
  }

  /**
   * Retry a single email by ID (used by the resend functionality)
   */
  async retrySingleEmail(emailLogId: string, templateData: any): Promise<EmailResult> {
    try {
      console.log(`[EMAIL QUEUE] Retrying single email: ${emailLogId}`)
      
      // Use the existing sendEmail method to process the retry
      return await this.sendEmail(emailLogId, templateData)
      
    } catch (error: any) {
      console.error(`[EMAIL QUEUE] Error retrying single email ${emailLogId}:`, error)
      return {
        success: false,
        error: error.message || 'Unknown error retrying email'
      }
    }
  }

  /**
   * Get email statistics
   */
  async getStats(): Promise<{
    total: number
    sent: number
    failed: number
    pending: number
  }> {
    const [total, sent, failed, pending] = await Promise.all([
      prisma.emailLog.count(),
      prisma.emailLog.count({ where: { status: EmailLogStatus.SENT } }),
      prisma.emailLog.count({ where: { status: EmailLogStatus.FAILED } }),
      prisma.emailLog.count({ where: { status: EmailLogStatus.PENDING } })
    ])

    return { total, sent, failed, pending }
  }
}

// Export singleton instance
export const emailQueueService = new EmailQueueService()