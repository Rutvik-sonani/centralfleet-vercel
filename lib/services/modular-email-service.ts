import { emailQueueService, EmailQueueOptions } from './email-queue-service'

export interface EmailContext {
  type: 'order' | 'quote' | 'invoice' | 'carrier' | 'customer'
  entityId: string
  action: string
}

export interface ModularEmailOptions {
  recipientEmail: string
  recipientName?: string
  subject: string
  message?: string
  context: EmailContext
  templateData: Record<string, any>
  priority?: 'low' | 'normal' | 'high'
}

export interface ModularEmailResult {
  success: boolean
  messageId?: string
  error?: string
  skipped?: boolean
  reason?: string
}

/**
 * Modular Email Service for handling different email scenarios across the application
 * This service provides a unified interface for sending emails in different contexts
 */
export class ModularEmailService {
  /**
   * Send a contextual email based on the scenario
   */
  async sendContextualEmail(options: ModularEmailOptions): Promise<ModularEmailResult> {
    const { recipientEmail, context, templateData, priority = 'normal' } = options

    // Generate template type based on context
    const templateType = this.generateTemplateType(context)
    
    // Prepare complete template data
    const completeTemplateData = {
      ...templateData,
      recipientName: options.recipientName,
      subject: options.subject,
      message: options.message,
    }

    try {
      const result = await emailQueueService.queueEmail({
        recipientEmail,
        templateType,
        templateData: completeTemplateData,
        relatedEntityType: context.type,
        relatedEntityId: context.entityId,
        priority
      })

      return {
        success: result.success,
        messageId: result.messageId,
        error: result.error,
        skipped: result.skipped,
        reason: result.reason
      }
    } catch (error) {
      console.error('[MODULAR EMAIL] Failed to send email:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Send order-related emails
   */
  async sendOrderEmail(
    orderId: string,
    action: 'status_update' | 'confirmation' | 'dispatch' | 'pickup' | 'delivery',
    recipientEmail: string,
    emailData: {
      subject: string
      message?: string
      [key: string]: any
    }
  ): Promise<ModularEmailResult> {
    return this.sendContextualEmail({
      recipientEmail,
      recipientName: emailData.customerName,
      subject: emailData.subject,
      message: emailData.message,
      context: {
        type: 'order',
        entityId: orderId,
        action
      },
      templateData: emailData
    })
  }

  /**
   * Send quote-related emails
   */
  async sendQuoteEmail(
    quoteId: string,
    action: 'confirmation' | 'ready' | 'accepted' | 'expired',
    recipientEmail: string,
    emailData: {
      subject: string
      message?: string
      [key: string]: any
    }
  ): Promise<ModularEmailResult> {
    return this.sendContextualEmail({
      recipientEmail,
      recipientName: emailData.customerName,
      subject: emailData.subject,
      message: emailData.message,
      context: {
        type: 'quote',
        entityId: quoteId,
        action
      },
      templateData: emailData
    })
  }

  /**
   * Send invoice-related emails
   */
  async sendInvoiceEmail(
    invoiceId: string,
    action: 'sent' | 'reminder' | 'paid',
    recipientEmail: string,
    emailData: {
      subject: string
      message?: string
      [key: string]: any
    }
  ): Promise<ModularEmailResult> {
    return this.sendContextualEmail({
      recipientEmail,
      recipientName: emailData.customerName,
      subject: emailData.subject,
      message: emailData.message,
      context: {
        type: 'invoice',
        entityId: invoiceId,
        action
      },
      templateData: emailData
    })
  }

  /**
   * Send carrier-related emails
   */
  async sendCarrierEmail(
    carrierId: string,
    action: 'quote_request' | 'dispatch' | 'reminder',
    recipientEmail: string,
    emailData: {
      subject: string
      message?: string
      [key: string]: any
    }
  ): Promise<ModularEmailResult> {
    return this.sendContextualEmail({
      recipientEmail,
      recipientName: emailData.carrierName,
      subject: emailData.subject,
      message: emailData.message,
      context: {
        type: 'carrier',
        entityId: carrierId,
        action
      },
      templateData: emailData
    })
  }

  /**
   * Generate template type based on context
   */
  private generateTemplateType(context: EmailContext): string {
    return `${context.type}_${context.action}`
  }

  /**
   * Batch send emails - useful for bulk operations
   */
  async sendBatchEmails(emails: ModularEmailOptions[]): Promise<ModularEmailResult[]> {
    const results = await Promise.allSettled(
      emails.map(email => this.sendContextualEmail(email))
    )

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        return {
          success: false,
          error: result.reason?.message || 'Unknown error',
          skipped: false
        }
      }
    })
  }
}

// Export singleton instance
export const modularEmailService = new ModularEmailService()