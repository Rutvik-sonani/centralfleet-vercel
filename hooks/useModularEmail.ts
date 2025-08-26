import { useState } from 'react'

export interface EmailOptions {
  entityType: 'order' | 'quote' | 'invoice' | 'carrier'
  entityId: string
  action: string
  recipientEmail?: string
  subject: string
  message: string
  customData?: Record<string, any>
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
  skipped?: boolean
  reason?: string
}

export function useModularEmail() {
  const [isLoading, setIsLoading] = useState(false)
  const [lastResult, setLastResult] = useState<EmailResult | null>(null)

  const sendEmail = async (options: EmailOptions): Promise<EmailResult> => {
    setIsLoading(true)
    setLastResult(null)

    try {
      let endpoint = ''
      
      // Generate endpoint based on entity type and action
      switch (options.entityType) {
        case 'order':
          endpoint = `/api/admin/orders/${options.entityId}/send-${options.action.replace('_', '-')}`
          break
        case 'quote':
          endpoint = `/api/admin/quotes/${options.entityId}/send-${options.action.replace('_', '-')}`
          break
        case 'invoice':
          endpoint = `/api/admin/invoices/${options.entityId}/send-${options.action.replace('_', '-')}`
          break
        case 'carrier':
          endpoint = `/api/admin/carriers/${options.entityId}/send-${options.action.replace('_', '-')}`
          break
        default:
          throw new Error(`Unsupported entity type: ${options.entityType}`)
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: options.subject,
          message: options.message,
          recipientEmail: options.recipientEmail,
          ...options.customData,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        const emailResult: EmailResult = {
          success: true,
          messageId: result.messageId,
          skipped: result.skipped,
          reason: result.reason,
        }
        setLastResult(emailResult)
        return emailResult
      } else {
        const error = await response.json()
        const emailResult: EmailResult = {
          success: false,
          error: error.error || 'Unknown error',
        }
        setLastResult(emailResult)
        return emailResult
      }
    } catch (error) {
      const emailResult: EmailResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
      setLastResult(emailResult)
      return emailResult
    } finally {
      setIsLoading(false)
    }
  }

  const sendOrderUpdate = async (
    orderId: string, 
    subject: string, 
    message: string,
    customData?: Record<string, any>
  ): Promise<EmailResult> => {
    return sendEmail({
      entityType: 'order',
      entityId: orderId,
      action: 'update',
      subject,
      message,
      customData,
    })
  }

  const sendQuoteUpdate = async (
    quoteId: string, 
    subject: string, 
    message: string,
    customData?: Record<string, any>
  ): Promise<EmailResult> => {
    return sendEmail({
      entityType: 'quote',
      entityId: quoteId,
      action: 'update',
      subject,
      message,
      customData,
    })
  }

  const sendInvoiceReminder = async (
    invoiceId: string, 
    subject: string, 
    message: string,
    customData?: Record<string, any>
  ): Promise<EmailResult> => {
    return sendEmail({
      entityType: 'invoice',
      entityId: invoiceId,
      action: 'reminder',
      subject,
      message,
      customData,
    })
  }

  const sendCarrierNotification = async (
    carrierId: string, 
    action: string,
    subject: string, 
    message: string,
    customData?: Record<string, any>
  ): Promise<EmailResult> => {
    return sendEmail({
      entityType: 'carrier',
      entityId: carrierId,
      action,
      subject,
      message,
      customData,
    })
  }

  return {
    sendEmail,
    sendOrderUpdate,
    sendQuoteUpdate,
    sendInvoiceReminder,
    sendCarrierNotification,
    isLoading,
    lastResult,
  }
}