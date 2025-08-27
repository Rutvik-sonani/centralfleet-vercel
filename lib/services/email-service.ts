import { NotificationPreferences } from '@/lib/types/notification-preferences'
import { emailTemplateService } from './email-template-service'
import nodemailer from 'nodemailer'

export interface EmailTemplate {
  subject: string
  html: string
  text?: string
}

export interface EmailRecipient {
  email: string
  firstName?: string
  lastName?: string
}

export interface EmailNotificationData {
  recipient: EmailRecipient
  template: EmailTemplate
  notificationType: keyof NotificationPreferences
  orderId?: string
  invoiceId?: string
}

// Email service configuration
const EMAIL_CONFIG = {
  from: process.env.EMAIL_FROM || 'Central Fleet <noreply@centralfleet.com>',
  replyTo: process.env.EMAIL_REPLY_TO || 'support@centralfleet.com'
}

// Enhanced email service that integrates with the new template system
class EmailService {
  private isEnabled = process.env.EMAIL_SERVICE_ENABLED === 'true'

  async sendEmail(data: EmailNotificationData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.isEnabled) {
      console.log('[EMAIL SERVICE] Email service disabled, skipping email:', {
        to: data.recipient.email,
        subject: data.template.subject,
        type: data.notificationType
      })
      return { success: true, messageId: 'mock-email-id' }
    }

    try {
      // TODO: Replace with actual email service implementation
      // Example for SendGrid:
      // const msg = {
      //   to: data.recipient.email,
      //   from: EMAIL_CONFIG.from,
      //   replyTo: EMAIL_CONFIG.replyTo,
      //   subject: data.template.subject,
      //   html: data.template.html,
      //   text: data.template.text
      // }
      // const response = await sgMail.send(msg)
      // return { success: true, messageId: response[0].headers['x-message-id'] }

      console.log('[EMAIL SERVICE] Mock email sent:', {
        to: data.recipient.email,
        from: EMAIL_CONFIG.from,
        subject: data.template.subject,
        type: data.notificationType,
        orderId: data.orderId,
        invoiceId: data.invoiceId
      })

      return { 
        success: true, 
        messageId: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` 
      }

    } catch (error) {
      console.error('[EMAIL SERVICE] Failed to send email:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  // Email templates for different notification types
  getTemplate(type: keyof NotificationPreferences, data: any): EmailTemplate {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://centralfleet.com'
    
    switch (type) {
      case 'emailQuoteUpdates':
        return {
          subject: `Quote Update - ${data.orderId}`,
          html: `
            <h2>Quote Update</h2>
            <p>Hi ${data.recipient.firstName},</p>
            <p>Your quote for Order ${data.orderId} has been updated.</p>
            <p><strong>Status:</strong> ${data.status}</p>
            <p><a href="${baseUrl}/orders/${data.orderId}" style="background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Quote</a></p>
            <br>
            <p>Best regards,<br>Central Fleet Team</p>
          `,
          text: `Quote Update - ${data.orderId}\n\nHi ${data.recipient.firstName},\n\nYour quote for Order ${data.orderId} has been updated.\n\nStatus: ${data.status}\n\nView quote: ${baseUrl}/orders/${data.orderId}\n\nBest regards,\nCentral Fleet Team`
        }

      case 'emailOrderUpdates':
        return {
          subject: `Order Update - ${data.orderId}`,
          html: `
            <h2>Order Status Update</h2>
            <p>Hi ${data.recipient.firstName},</p>
            <p>Your order ${data.orderId} has been updated:</p>
            <p><strong>Status:</strong> ${data.status}</p>
            <p><strong>Message:</strong> ${data.message}</p>
            <p><a href="${baseUrl}/orders/${data.orderId}" style="background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Order</a></p>
            <br>
            <p>Best regards,<br>Central Fleet Team</p>
          `,
          text: `Order Update - ${data.orderId}\n\nHi ${data.recipient.firstName},\n\nYour order ${data.orderId} has been updated:\n\nStatus: ${data.status}\nMessage: ${data.message}\n\nTrack order: ${baseUrl}/orders/${data.orderId}\n\nBest regards,\nCentral Fleet Team`
        }

      case 'emailInvoiceNotices':
        return {
          subject: `Invoice ${data.invoiceId} - ${data.type}`,
          html: `
            <h2>Invoice ${data.type}</h2>
            <p>Hi ${data.recipient.firstName},</p>
            <p>This is regarding Invoice ${data.invoiceId}:</p>
            <p><strong>Amount:</strong> $${data.amount}</p>
            <p><strong>Due Date:</strong> ${data.dueDate}</p>
            <p><strong>Message:</strong> ${data.message}</p>
            <p><a href="${baseUrl}/invoices/${data.invoiceId}" style="background: #10B981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Invoice</a></p>
            <br>
            <p>Best regards,<br>Central Fleet Team</p>
          `,
          text: `Invoice ${data.invoiceId} - ${data.type}\n\nHi ${data.recipient.firstName},\n\nThis is regarding Invoice ${data.invoiceId}:\n\nAmount: $${data.amount}\nDue Date: ${data.dueDate}\nMessage: ${data.message}\n\nView invoice: ${baseUrl}/invoices/${data.invoiceId}\n\nBest regards,\nCentral Fleet Team`
        }

      case 'emailQuoteExpiration':
        return {
          subject: `Quote Expiring Soon - ${data.orderId}`,
          html: `
            <h2>Quote Expiring Soon</h2>
            <p>Hi ${data.recipient.firstName},</p>
            <p>Your quote for Order ${data.orderId} expires on ${data.expirationDate}.</p>
            <p><strong>Amount:</strong> $${data.amount}</p>
            <p>Please review and accept the quote before it expires.</p>
            <p><a href="${baseUrl}/orders/${data.orderId}" style="background: #F59E0B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Review Quote</a></p>
            <br>
            <p>Best regards,<br>Central Fleet Team</p>
          `,
          text: `Quote Expiring Soon - ${data.orderId}\n\nHi ${data.recipient.firstName},\n\nYour quote for Order ${data.orderId} expires on ${data.expirationDate}.\n\nAmount: $${data.amount}\n\nPlease review and accept the quote before it expires.\n\nReview quote: ${baseUrl}/orders/${data.orderId}\n\nBest regards,\nCentral Fleet Team`
        }

      default:
        return {
          subject: 'Central Fleet Notification',
          html: `
            <h2>Notification</h2>
            <p>Hi ${data.recipient.firstName},</p>
            <p>You have a new notification from Central Fleet.</p>
            <p><a href="${baseUrl}" style="background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Visit Dashboard</a></p>
            <br>
            <p>Best regards,<br>Central Fleet Team</p>
          `,
          text: `Central Fleet Notification\n\nHi ${data.recipient.firstName},\n\nYou have a new notification from Central Fleet.\n\nVisit dashboard: ${baseUrl}\n\nBest regards,\nCentral Fleet Team`
        }
    }
  }
}

export const emailService = new EmailService()
export default emailService