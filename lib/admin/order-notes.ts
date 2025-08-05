import { prisma } from '../prisma'

export interface OrderNoteData {
  id: string
  content: string
  type: string
  authorName: string
  activityType?: string
  oldValue?: string
  newValue?: string
  createdAt: string
  timestamp: string
  author: string
}

export interface CreateOrderNoteParams {
  orderId: number
  content: string
  type?: string
  authorId?: number
  authorName?: string
  activityType?: string
  oldValue?: string
  newValue?: string
  isInternal?: boolean
  priority?: string
}

export async function createOrderNote(params: CreateOrderNoteParams): Promise<OrderNoteData | null> {
  try {
    const note = await prisma.orderNote.create({
      data: {
        orderId: params.orderId,
        content: params.content,
        type: params.type || 'MANUAL',
        authorId: params.authorId,
        authorName: params.authorName || 'System',
        activityType: params.activityType,
        oldValue: params.oldValue,
        newValue: params.newValue,
        isInternal: params.isInternal ?? true,
        priority: params.priority
      }
    })

    return transformOrderNote(note)
  } catch (error) {
    console.error('Error creating order note:', error)
    return null
  }
}

export async function getOrderNotes(orderId: number): Promise<OrderNoteData[]> {
  try {
    const notes = await prisma.orderNote.findMany({
      where: {
        orderId
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return notes.map(transformOrderNote)
  } catch (error) {
    console.error('Error getting order notes:', error)
    return []
  }
}

export async function deleteOrderNote(noteId: string): Promise<boolean> {
  try {
    await prisma.orderNote.delete({
      where: {
        id: noteId
      }
    })
    return true
  } catch (error) {
    console.error('Error deleting order note:', error)
    return false
  }
}

// Activity logging functions
export async function logOrderCreation(orderId: number, orderNumber: string, quoteId?: string): Promise<void> {
  await createOrderNote({
    orderId,
    content: `Order created from accepted quote ${quoteId || 'N/A'}.`,
    type: 'ORDER_CREATION',
    authorName: 'System',
    activityType: 'order_creation',
    newValue: orderNumber
  })
}

export async function logStatusChange(
  orderId: number,
  oldStatus: string,
  newStatus: string,
  authorId?: number,
  authorName?: string
): Promise<void> {
  const statusLabels: Record<string, string> = {
    'pending': 'Order Received',
    'confirmed': 'Confirmed',
    'in_transit': 'In Transit',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled'
  }

  const oldLabel = statusLabels[oldStatus] || oldStatus
  const newLabel = statusLabels[newStatus] || newStatus

  await createOrderNote({
    orderId,
    content: `Status changed from ${oldLabel} to ${newLabel}`,
    type: 'STATUS_CHANGE',
    authorId,
    authorName: authorName || 'System',
    activityType: 'status_change',
    oldValue: oldStatus,
    newValue: newStatus
  })
}

export async function logDispatch(
  orderId: number,
  carrierName: string,
  authorId?: number,
  authorName?: string
): Promise<void> {
  await createOrderNote({
    orderId,
    content: `Order dispatched to ${carrierName}. Invoice sent to customer.`,
    type: 'DISPATCH',
    authorId,
    authorName: authorName || 'System',
    activityType: 'dispatch',
    newValue: carrierName
  })
}

export async function logCustomerCall(
  orderId: number,
  authorId: number,
  authorName: string,
  callNotes: string
): Promise<void> {
  await createOrderNote({
    orderId,
    content: callNotes,
    type: 'CUSTOMER_CALL',
    authorId,
    authorName,
    activityType: 'customer_call'
  })
}

export async function logPickupComplete(
  orderId: number,
  pickupDate: string,
  pickupTime?: string,
  notes?: string
): Promise<void> {
  const content = `Vehicle picked up successfully on ${pickupDate}${pickupTime ? ` at ${pickupTime}` : ''}${notes ? `. Notes: ${notes}` : ''}`
  
  await createOrderNote({
    orderId,
    content,
    type: 'PICKUP_COMPLETE',
    authorName: 'System',
    activityType: 'pickup_complete',
    newValue: pickupDate
  })
}

export async function logDeliveryComplete(
  orderId: number,
  deliveryDate: string,
  deliveryTime?: string,
  notes?: string
): Promise<void> {
  const content = `Vehicle delivered successfully on ${deliveryDate}${deliveryTime ? ` at ${deliveryTime}` : ''}${notes ? `. Notes: ${notes}` : ''}`
  
  await createOrderNote({
    orderId,
    content,
    type: 'DELIVERY_COMPLETE',
    authorName: 'System',
    activityType: 'delivery_complete',
    newValue: deliveryDate
  })
}

// Helper function to transform database note to frontend format
function transformOrderNote(note: any): OrderNoteData {
  return {
    id: note.id,
    content: note.content,
    type: note.type,
    authorName: note.authorName,
    activityType: note.activityType,
    oldValue: note.oldValue,
    newValue: note.newValue,
    createdAt: note.createdAt.toISOString(),
    timestamp: formatTimestamp(note.createdAt),
    author: note.authorName
  }
}

// Helper function to format timestamp for display
function formatTimestamp(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }
  
  return date.toLocaleDateString('en-US', options).replace(' at', ' at')
}