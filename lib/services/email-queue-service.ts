import { prisma } from '../prisma'
import { EmailTemplateService } from './email-template-service'
import { createId } from '@paralleldrive/cuid2'
import { EmailLogStatus } from '@prisma/client'

// Initialize email template service
const emailTemplateService = new EmailTemplateService()

export interface EmailQueueOptions {
  recipientEmail: string
  templateType: string
  templateData: any
  relatedEntityType?: string
  relatedEntityId?: string
  priority?: 'low' | 'normal' | 'high'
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
      priority = 'normal'
    } = options

    // Generate unique email key
    const emailKey = this.generateEmailKey(
      templateType,
      recipientEmail,
      relatedEntityType,
      relatedEntityId
    )

    console.log(`[EMAIL QUEUE] Processing email: ${emailKey}`)

    try {
      // Attempt to create email log entry (atomic operation)
      const emailLog = await prisma.emailLog.create({
        data: {
          id: createId(),
          emailKey,
          recipientEmail,
          templateType,
          relatedEntityType,
          relatedEntityId,
          status: EmailLogStatus.PENDING,
          attempts: 1,
          emailData: templateData,
        }
      })

      console.log(`[EMAIL QUEUE] Email reserved: ${emailKey}`)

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
          emailResult = await emailTemplateService.sendOrderConfirmationToCustomer(templateData)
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
        case 'quote_ready':
          emailResult = await emailTemplateService.sendQuoteReadyToCustomer(templateData)
          break
        case 'quote_accepted':
          emailResult = await emailTemplateService.sendQuoteAcceptedToCustomer(templateData)
          break
        case 'invoice_sent':
          emailResult = await emailTemplateService.sendInvoiceToCustomer(templateData)
          break
        case 'carrier_dispatch':
          emailResult = await emailTemplateService.sendDispatchToCarrier(templateData)
          break
        case 'carrier_follow_up':
          emailResult = await emailTemplateService.sendCarrierFollowUpEmail(templateData)
          break
        case 'email_verification':
          emailResult = await emailTemplateService.sendEmailVerification(templateData)
          break
        case 'admin_invite':
          emailResult = await emailTemplateService.sendAdminInvitation(templateData)
          break
        case 'notification_quote':
          emailResult = await emailTemplateService.sendQuoteConfirmationToCustomer(templateData)
          break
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