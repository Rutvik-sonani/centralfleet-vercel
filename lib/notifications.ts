import { prisma } from './prisma'
import { Prisma } from '@prisma/client'
import { NotificationPreferences, defaultNotificationPreferences } from '@/lib/types/notification-preferences'
import emailService from '@/lib/services/email-service'
import smsService from '@/lib/services/sms-service'
import { emailQueueService } from './services/email-queue-service'
import { getOrganizationUserIds } from './organization'

export interface Notification {
  id: number
  notificationId: string
  userId: number
  type: 'order_update' | 'payment' | 'quote' | 'delivery' | 'system' | 'reminder'
  title: string
  message: string
  isRead: boolean
  isImportant: boolean
  relatedOrderId?: string
  relatedInvoiceId?: string
  actionUrl?: string
  createdAt: Date
  updatedAt: Date
}

export interface CreateNotificationData {
  userId: number
  type: 'order_update' | 'payment' | 'quote' | 'delivery' | 'system' | 'reminder'
  title: string
  message: string
  isImportant?: boolean
  relatedOrderId?: string
  relatedInvoiceId?: string
  actionUrl?: string
}

export interface NotificationFilters {
  type?: string
  status?: string
  limit?: number
  offset?: number
  search?: string
}

// Helper function to generate unique notification ID
async function generateNotificationId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  
  // Find the highest notification number for today
  const lastNotification = await prisma.notification.findFirst({
    where: {
      notificationId: {
        startsWith: `NOT-${today}-`
      }
    },
    orderBy: {
      notificationId: 'desc'
    }
  })
  
  let counter = 1
  if (lastNotification) {
    const lastNumber = parseInt(lastNotification.notificationId.slice(-4))
    counter = lastNumber + 1
  }
  
  return `NOT-${today}-${counter.toString().padStart(4, '0')}`
}

export async function createNotification(data: CreateNotificationData): Promise<Notification> {
  const notificationId = await generateNotificationId()
  
  const notification = await prisma.notification.create({
    data: {
      notificationId,
      userId: data.userId,
      type: data.type.toUpperCase() as any,
      title: data.title,
      message: data.message,
      isRead: false,
      isImportant: data.isImportant || false,
      relatedOrderId: data.relatedOrderId,
      relatedInvoiceId: data.relatedInvoiceId,
      actionUrl: data.actionUrl
    }
  })
  
  return transformNotification(notification)
}

// Enhanced function that creates notification and handles email/SMS delivery
export async function createNotificationWithDelivery(
  data: CreateNotificationData,
  deliveryData?: {
    emailData?: any
    smsData?: any
    skipDelivery?: boolean
  }
): Promise<{
  notification: Notification
  emailDelivered?: boolean
  smsDelivered?: boolean
  deliveryErrors?: string[]
}> {
  // Create the notification record
  const notification = await createNotification(data)
  
  // Disable external email delivery for generic order updates.
  // We still persist the in-app notification, but avoid sending the
  // templated order_status_update email to reduce noise.
  if (data.type === 'order_update') {
    return { notification }
  }

  if (deliveryData?.skipDelivery) {
    return { notification }
  }

  // Get user with notification preferences
  const user = await prisma.user.findUnique({
    where: { id: data.userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      notificationPreferences: true
    }
  })

  if (!user) {
    console.warn(`[NOTIFICATION] User ${data.userId} not found for notification delivery`)
    return { notification }
  }

  const preferences = (user.notificationPreferences as unknown as NotificationPreferences) || defaultNotificationPreferences
  const deliveryErrors: string[] = []
  let emailDelivered = false
  let smsDelivered = false

  // Determine which delivery methods to use based on notification type
  const deliveryMethods = getDeliveryMethodsForNotification(data.type, preferences)

  // Send email if enabled for this notification type
  if (deliveryMethods.email && user.email) {
    try {
      // Use new email queue service for deduplication
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: user.email,
        templateType: data.type === 'order_update' ? 'order_status_update' : `notification_${data.type}`,
        relatedEntityType: 'notification',
        relatedEntityId: notification.notificationId,
        templateData: {
          customerEmail: user.email,
          customerName: `${user.firstName} ${user.lastName}`,
          orderId: data.relatedOrderId || 'N/A',
          orderNumber: data.relatedOrderId || 'N/A',
          subject: data.title,
          message: data.message,
          status: deliveryData?.emailData?.status || (data.message.includes('cancelled') ? 'Cancelled' : 'Updated'),
          pickupLocation: deliveryData?.emailData?.pickupLocation || 'TBD',
          deliveryLocation: deliveryData?.emailData?.deliveryLocation || 'TBD',
          estimatedPickupDate: deliveryData?.emailData?.estimatedPickupDate || 'TBD',
          estimatedDeliveryDate: deliveryData?.emailData?.estimatedDeliveryDate || 'TBD',
          vehicle: deliveryData?.emailData?.vehicle || 'Vehicle',
          trackingLink: data.relatedOrderId ? `${process.env.NEXT_PUBLIC_BASE_URL}/orders/${data.relatedOrderId}` : undefined
        }
      })

      if (emailResult.success && !emailResult.skipped) {
        emailDelivered = true
        console.log(`[NOTIFICATION] Email sent for notification ${notification.notificationId}:`, emailResult.messageId)
      } else if (emailResult.skipped) {
        console.log(`[NOTIFICATION] Email delivery skipped due to deduplication for notification ${notification.notificationId}`)
      } else {
        deliveryErrors.push(`Email delivery failed: ${emailResult.error}`)
      }
    } catch (error) {
      deliveryErrors.push(`Email delivery error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  // Send SMS if enabled for this notification type
  if (deliveryMethods.sms && user.phone) {
    try {
      const smsMessage = smsService.getMessage(deliveryMethods.smsPreference as keyof NotificationPreferences, {
        recipient: { firstName: user.firstName },
        orderId: data.relatedOrderId,
        invoiceId: data.relatedInvoiceId,
        message: data.message,
        ...deliveryData?.smsData
      })

      const smsResult = await smsService.sendSMS({
        recipient: {
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName
        },
        message: smsMessage,
        notificationType: deliveryMethods.smsPreference as keyof NotificationPreferences,
        orderId: data.relatedOrderId,
        invoiceId: data.relatedInvoiceId
      })

      if (smsResult.success) {
        smsDelivered = true
        console.log(`[NOTIFICATION] SMS sent for notification ${notification.notificationId}:`, smsResult.messageId)
      } else {
        deliveryErrors.push(`SMS delivery failed: ${smsResult.error}`)
      }
    } catch (error) {
      deliveryErrors.push(`SMS delivery error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  return {
    notification,
    emailDelivered,
    smsDelivered,
    deliveryErrors: deliveryErrors.length > 0 ? deliveryErrors : undefined
  }
}

// Helper function to determine delivery methods based on notification type and user preferences
function getDeliveryMethodsForNotification(
  notificationType: string, 
  preferences: NotificationPreferences
): { 
  email: boolean
  sms: boolean
  emailPreference?: keyof NotificationPreferences
  smsPreference?: keyof NotificationPreferences
} {
  switch (notificationType.toLowerCase()) {
    case 'quote':
      return {
        email: preferences.emailQuoteUpdates,
        sms: preferences.smsQuoteExpiration,
        emailPreference: 'emailQuoteUpdates',
        smsPreference: 'smsQuoteExpiration'
      }
    
    case 'order_update':
      return {
        email: preferences.emailOrderUpdates,
        sms: preferences.smsCriticalUpdates,
        emailPreference: 'emailOrderUpdates',
        smsPreference: 'smsCriticalUpdates'
      }
    
    case 'payment':
      return {
        email: preferences.emailInvoiceNotices,
        sms: preferences.smsPaymentOverdue,
        emailPreference: 'emailInvoiceNotices',
        smsPreference: 'smsPaymentOverdue'
      }
    
    case 'delivery':
      return {
        email: preferences.emailOrderUpdates,
        sms: preferences.smsCriticalUpdates,
        emailPreference: 'emailOrderUpdates',
        smsPreference: 'smsCriticalUpdates'
      }
    
    case 'reminder':
      return {
        email: preferences.emailQuoteExpiration,
        sms: preferences.smsQuoteExpiration,
        emailPreference: 'emailQuoteExpiration',
        smsPreference: 'smsQuoteExpiration'
      }
    
    case 'system':
      return {
        email: preferences.emailOrderUpdates, // Use general email updates for system notifications
        sms: preferences.smsEmergency,
        emailPreference: 'emailOrderUpdates',
        smsPreference: 'smsEmergency'
      }
    
    default:
      return {
        email: false,
        sms: false
      }
  }
}

export async function getNotificationsByUserId(
  userId: number, 
  filters: NotificationFilters = {}
): Promise<{ notifications: Notification[], total: number }> {
  try {
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    const whereClause: Prisma.NotificationWhereInput = {
      userId: { in: organizationUserIds }
    }
    
    // Apply filters
    if (filters.type && filters.type !== 'all') {
      whereClause.type = filters.type.toUpperCase() as any
    }
    
    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'unread') {
        whereClause.isRead = false
      } else if (filters.status === 'read') {
        whereClause.isRead = true
      } else if (filters.status === 'important') {
        whereClause.isImportant = true
      }
    }
    
    // Apply search filter
    if (filters.search) {
      whereClause.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { message: { contains: filters.search, mode: 'insensitive' } }
      ]
    }
    
    // Get total count for pagination
    const total = await prisma.notification.count({
      where: whereClause
    })
    
    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc'
      },
      take: filters.limit || undefined,
      skip: filters.offset || undefined
    })
    
    return {
      notifications: notifications.map(transformNotification),
      total
    }
  } catch (error) {
    console.error('Error getting notifications by user ID:', error)
    return { notifications: [], total: 0 }
  }
}

export async function getNotificationById(id: number): Promise<Notification | null> {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id }
    })
    
    if (!notification) return null
    
    return transformNotification(notification)
  } catch (error) {
    console.error('Error getting notification by ID:', error)
    return null
  }
}

export async function markNotificationAsRead(
  id: number, 
  isRead: boolean = true
): Promise<Notification | null> {
  try {
    const notification = await prisma.notification.update({
      where: { id },
      data: { isRead }
    })
    
    return transformNotification(notification)
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return null
  }
}

export async function markAllNotificationsAsRead(userId: number): Promise<void> {
  try {
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    
    await prisma.notification.updateMany({
      where: { 
        userId: { in: organizationUserIds },
        isRead: false
      },
      data: { isRead: true }
    })
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
  }
}

export async function deleteNotification(id: number): Promise<void> {
  try {
    await prisma.notification.delete({
      where: { id }
    })
  } catch (error) {
    console.error('Error deleting notification:', error)
  }
}

export async function getUnreadNotificationCount(userId: number): Promise<number> {
  try {
    return await prisma.notification.count({
      where: { 
        userId,
        isRead: false
      }
    })
  } catch (error) {
    console.error('Error getting unread notification count:', error)
    return 0
  }
}

// Helper function to transform notification for consistency
function transformNotification(notification: any): Notification {
  return {
    ...notification,
    type: notification.type.toLowerCase()
  }
}

// Helper functions to create specific types of notifications with automatic delivery
export async function createOrderUpdateNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = false,
  deliveryData?: { 
    status?: string; 
    skipDelivery?: boolean;
    vehicle?: string;
    pickupLocation?: string;
    deliveryLocation?: string;
    estimatedPickupDate?: string;
    estimatedDeliveryDate?: string;
  }
): Promise<{
  notification: Notification
  emailDelivered?: boolean
  smsDelivered?: boolean
  deliveryErrors?: string[]
}> {
  return createNotificationWithDelivery({
    userId,
    type: 'order_update',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/orders/${orderId}`
  }, {
    emailData: { 
      status: deliveryData?.status, 
      message,
      vehicle: deliveryData?.vehicle,
      pickupLocation: deliveryData?.pickupLocation,
      deliveryLocation: deliveryData?.deliveryLocation,
      estimatedPickupDate: deliveryData?.estimatedPickupDate,
      estimatedDeliveryDate: deliveryData?.estimatedDeliveryDate
    },
    smsData: { message },
    skipDelivery: deliveryData?.skipDelivery
  })
}

export async function createPaymentNotification(
  userId: number,
  orderId: string,
  invoiceId: string,
  title: string,
  message: string,
  isImportant: boolean = true,
  deliveryData?: { amount?: string; dueDate?: string; type?: string; skipDelivery?: boolean }
): Promise<{
  notification: Notification
  emailDelivered?: boolean
  smsDelivered?: boolean
  deliveryErrors?: string[]
}> {
  return createNotificationWithDelivery({
    userId,
    type: 'payment',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    relatedInvoiceId: invoiceId,
    actionUrl: `/invoices/${invoiceId}`
  }, {
    emailData: { amount: deliveryData?.amount, dueDate: deliveryData?.dueDate, type: deliveryData?.type, message },
    smsData: { amount: deliveryData?.amount, dueDate: deliveryData?.dueDate },
    skipDelivery: deliveryData?.skipDelivery
  })
}

export async function createQuoteNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = false,
  deliveryData?: { amount?: string; expirationDate?: string; skipDelivery?: boolean }
): Promise<{
  notification: Notification
  emailDelivered?: boolean
  smsDelivered?: boolean
  deliveryErrors?: string[]
}> {
  return createNotificationWithDelivery({
    userId,
    type: 'quote',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/quotes/${orderId}`
  }, {
    emailData: { amount: deliveryData?.amount, expirationDate: deliveryData?.expirationDate },
    smsData: { amount: deliveryData?.amount, expirationDate: deliveryData?.expirationDate },
    skipDelivery: deliveryData?.skipDelivery
  })
}

export async function createDeliveryNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = true,
  deliveryData?: { status?: string; skipDelivery?: boolean }
): Promise<{
  notification: Notification
  emailDelivered?: boolean
  smsDelivered?: boolean
  deliveryErrors?: string[]
}> {
  return createNotificationWithDelivery({
    userId,
    type: 'delivery',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/orders/${orderId}`
  }, {
    emailData: { status: deliveryData?.status, message },
    smsData: { message },
    skipDelivery: deliveryData?.skipDelivery
  })
}

export async function createReminderNotification(
  userId: number,
  title: string,
  message: string,
  relatedOrderId?: string,
  relatedInvoiceId?: string,
  isImportant: boolean = false
): Promise<Notification> {
  const actionUrl = relatedInvoiceId 
    ? `/invoices/${relatedInvoiceId}`
    : relatedOrderId 
    ? `/orders/${relatedOrderId}`
    : undefined

  return createNotification({
    userId,
    type: 'reminder',
    title,
    message,
    isImportant,
    relatedOrderId,
    relatedInvoiceId,
    actionUrl
  })
}

export async function createSystemNotification(
  userId: number,
  title: string,
  message: string,
  actionUrl?: string,
  isImportant: boolean = false
): Promise<Notification> {
  return createNotification({
    userId,
    type: 'system',
    title,
    message,
    isImportant,
    actionUrl
  })
}