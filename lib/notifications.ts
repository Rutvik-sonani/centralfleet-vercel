import { prisma } from './prisma'
import { Prisma } from '@prisma/client'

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

export async function getNotificationsByUserId(
  userId: number, 
  filters: NotificationFilters = {}
): Promise<{ notifications: Notification[], total: number }> {
  try {
    const whereClause: Prisma.NotificationWhereInput = {
      userId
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
    await prisma.notification.updateMany({
      where: { 
        userId,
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

// Helper functions to create specific types of notifications
export async function createOrderUpdateNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = false
): Promise<Notification> {
  return createNotification({
    userId,
    type: 'order_update',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/orders/${orderId}`
  })
}

export async function createPaymentNotification(
  userId: number,
  orderId: string,
  invoiceId: string,
  title: string,
  message: string,
  isImportant: boolean = true
): Promise<Notification> {
  return createNotification({
    userId,
    type: 'payment',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    relatedInvoiceId: invoiceId,
    actionUrl: `/invoices/${invoiceId}`
  })
}

export async function createQuoteNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = false
): Promise<Notification> {
  return createNotification({
    userId,
    type: 'quote',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/quotes/${orderId}`
  })
}

export async function createDeliveryNotification(
  userId: number,
  orderId: string,
  title: string,
  message: string,
  isImportant: boolean = true
): Promise<Notification> {
  return createNotification({
    userId,
    type: 'delivery',
    title,
    message,
    isImportant,
    relatedOrderId: orderId,
    actionUrl: `/orders/${orderId}`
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