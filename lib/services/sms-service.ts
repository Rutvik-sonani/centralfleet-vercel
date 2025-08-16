import { NotificationPreferences } from '@/lib/types/notification-preferences'

export interface SMSRecipient {
  phone: string
  firstName?: string
  lastName?: string
}

export interface SMSNotificationData {
  recipient: SMSRecipient
  message: string
  notificationType: keyof NotificationPreferences
  orderId?: string
  invoiceId?: string
}

// SMS service configuration
const SMS_CONFIG = {
  fromNumber: process.env.SMS_FROM_NUMBER || '+1234567890',
  serviceName: 'Central Fleet'
}

// Mock SMS service - replace with actual SMS service (Twilio, AWS SNS, etc.)
class SMSService {
  private isEnabled = process.env.SMS_SERVICE_ENABLED === 'true'

  async sendSMS(data: SMSNotificationData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.isEnabled) {
      console.log('[SMS SERVICE] SMS service disabled, skipping SMS:', {
        to: data.recipient.phone,
        message: data.message,
        type: data.notificationType
      })
      return { success: true, messageId: 'mock-sms-id' }
    }

    try {
      // TODO: Replace with actual SMS service implementation
      // Example for Twilio:
      // const message = await client.messages.create({
      //   body: data.message,
      //   from: SMS_CONFIG.fromNumber,
      //   to: data.recipient.phone
      // })
      // return { success: true, messageId: message.sid }

      console.log('[SMS SERVICE] Mock SMS sent:', {
        to: data.recipient.phone,
        from: SMS_CONFIG.fromNumber,
        message: data.message,
        type: data.notificationType,
        orderId: data.orderId,
        invoiceId: data.invoiceId
      })

      return { 
        success: true, 
        messageId: `mock-sms-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` 
      }

    } catch (error) {
      console.error('[SMS SERVICE] Failed to send SMS:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  // SMS message templates for different notification types
  getMessage(type: keyof NotificationPreferences, data: any): string {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'centralfleet.com'
    const firstName = data.recipient.firstName || 'there'
    
    switch (type) {
      case 'smsCriticalUpdates':
        return `🚨 URGENT: Hi ${firstName}, critical update for order ${data.orderId}: ${data.message}. View details: ${baseUrl}/orders/${data.orderId} - ${SMS_CONFIG.serviceName}`

      case 'smsQuoteExpiration':
        return `⏰ Hi ${firstName}, your quote for ${data.orderId} expires on ${data.expirationDate}. Amount: $${data.amount}. Review now: ${baseUrl}/orders/${data.orderId} - ${SMS_CONFIG.serviceName}`

      case 'smsPaymentOverdue':
        return `💳 PAYMENT OVERDUE: Hi ${firstName}, Invoice ${data.invoiceId} for $${data.amount} is overdue (Due: ${data.dueDate}). Pay now: ${baseUrl}/invoices/${data.invoiceId} - ${SMS_CONFIG.serviceName}`

      case 'smsEmergency':
        return `🚨 EMERGENCY: Hi ${firstName}, ${data.message}. Contact us immediately at ${data.contactPhone || '(555) 123-4567'} - ${SMS_CONFIG.serviceName}`

      default:
        return `Hi ${firstName}, you have a new notification from ${SMS_CONFIG.serviceName}. Check your dashboard: ${baseUrl}`
    }
  }

  // Format phone number to E.164 format
  formatPhoneNumber(phone: string): string {
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, '')
    
    // If it's a 10-digit US number, add +1
    if (digits.length === 10) {
      return `+1${digits}`
    }
    
    // If it already has country code but no +, add it
    if (digits.length === 11 && digits.startsWith('1')) {
      return `+${digits}`
    }
    
    // If it already has +, return as is
    if (phone.startsWith('+')) {
      return phone
    }
    
    // Otherwise, assume it's already properly formatted
    return `+${digits}`
  }

  // Validate phone number format
  isValidPhoneNumber(phone: string): boolean {
    const formatted = this.formatPhoneNumber(phone)
    // Basic validation for E.164 format
    return /^\+[1-9]\d{1,14}$/.test(formatted)
  }
}

export const smsService = new SMSService()
export default smsService