export interface CarrierMessageFilters {
  contact_id?: string
  thread_id?: string
  message_type?: 'email' | 'sms' | 'internal' | 'notification'
  status?: 'sent' | 'delivered' | 'read' | 'failed'
  date_range?: {
    start: string
    end: string
  }
  sort_by?: 'created_at' | 'updated_at'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface CarrierMessage {
  id: string
  carrierId: string
  thread_id?: string
  message_type: 'email' | 'sms' | 'internal' | 'notification'
  subject: string
  content: string
  sender: {
    id: string
    name: string
    email?: string
    type: 'admin' | 'system' | 'carrier'
  }
  recipient: {
    contact_id: string
    name: string
    email?: string
    phone?: string
  }
  status: 'draft' | 'scheduled' | 'sent' | 'delivered' | 'read' | 'failed'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  scheduled_at?: string
  sent_at?: string
  delivered_at?: string
  read_at?: string
  attachments: Array<{
    id: string
    filename: string
    url: string
    size: number
    type: string
  }>
  tags: string[]
  archived: boolean
  parent_message_id?: string
  metadata?: {
    order_id?: string
    quote_id?: string
    load_id?: string
    ip_address?: string
    user_agent?: string
  }
  createdAt: string
  updatedAt: string
}

export interface MessageThread {
  id: string
  subject: string
  participants: Array<{
    id: string
    name: string
    email?: string
    type: 'admin' | 'carrier'
  }>
  message_count: number
  last_message: {
    content: string
    sender_name: string
    created_at: string
  }
  status: 'active' | 'closed' | 'archived'
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface CarrierMessageStatistics {
  total_messages: number
  sent_messages: number
  received_messages: number
  unread_messages: number
  active_threads: number
  avg_response_time: number // in hours
  message_types: {
    email: number
    sms: number
    internal: number
    notification: number
  }
  status_breakdown: {
    sent: number
    delivered: number
    read: number
    failed: number
  }
}

export interface CreateCarrierMessageData {
  carrierId: string
  message_type: 'email' | 'sms' | 'internal' | 'notification'
  subject: string
  content: string
  recipient_contact_id: string
  sender_id: string
  thread_id?: string
  priority?: 'low' | 'normal' | 'high' | 'urgent'
  scheduled_at?: Date
  attachments?: Array<{
    filename: string
    url: string
    size: number
    type: string
  }>
  tags?: string[]
}

// Get all messages for a specific carrier
export async function getCarrierMessages(
  carrierId: string,
  filters: CarrierMessageFilters = {}
): Promise<{
  messages: CarrierMessage[]
  total: number
  threads: MessageThread[]
  statistics: CarrierMessageStatistics
}> {
  try {
    // In a real implementation, this would query a messages database table
    // For now, we'll return mock data that demonstrates the structure
    
    const mockMessages: CarrierMessage[] = [
      {
        id: 'MSG-001',
        carrierId,
        thread_id: 'THREAD-001',
        message_type: 'email',
        subject: 'Load Assignment Confirmation',
        content: 'Please confirm receipt of load assignment for Order #ORD-2025-001236. Pickup scheduled for tomorrow at 9:00 AM.',
        sender: {
          id: 'admin-001',
          name: 'Admin Team',
          email: 'admin@centralfleet.com',
          type: 'admin'
        },
        recipient: {
          contact_id: 'contact-001',
          name: 'John Smith',
          email: 'john@reliabletransport.com'
        },
        status: 'read',
        priority: 'high',
        sent_at: '2025-01-20T10:30:00Z',
        delivered_at: '2025-01-20T10:31:15Z',
        read_at: '2025-01-20T11:45:22Z',
        attachments: [],
        tags: ['load-assignment', 'urgent'],
        archived: false,
        metadata: {
          order_id: 'ORD-2025-001236'
        },
        createdAt: '2025-01-20T10:30:00Z',
        updatedAt: '2025-01-20T11:45:22Z'
      },
      {
        id: 'MSG-002',
        carrierId,
        thread_id: 'THREAD-001',
        message_type: 'email',
        subject: 'Re: Load Assignment Confirmation',
        content: 'Confirmed. We will be there at 9:00 AM sharp. Driver: Mike Johnson, Phone: (555) 987-6543',
        sender: {
          id: 'carrier-001',
          name: 'John Smith',
          email: 'john@reliabletransport.com',
          type: 'carrier'
        },
        recipient: {
          contact_id: 'admin-001',
          name: 'Admin Team',
          email: 'admin@centralfleet.com'
        },
        status: 'sent',
        priority: 'normal',
        sent_at: '2025-01-20T12:15:00Z',
        attachments: [],
        tags: ['confirmation'],
        archived: false,
        parent_message_id: 'MSG-001',
        createdAt: '2025-01-20T12:15:00Z',
        updatedAt: '2025-01-20T12:15:00Z'
      },
      {
        id: 'MSG-003',
        carrierId,
        message_type: 'sms',
        subject: 'Vehicle Delivered Successfully',
        content: 'Vehicle delivered to customer. Photo confirmation attached. Customer signature: J. Anderson',
        sender: {
          id: 'carrier-001',
          name: 'Mike Johnson',
          type: 'carrier'
        },
        recipient: {
          contact_id: 'admin-001',
          name: 'Operations Team',
          phone: '+1-555-123-0000'
        },
        status: 'delivered',
        priority: 'normal',
        sent_at: '2025-01-21T16:45:00Z',
        delivered_at: '2025-01-21T16:46:12Z',
        attachments: [
          {
            id: 'att-001',
            filename: 'delivery_photo.jpg',
            url: '/uploads/delivery_photo.jpg',
            size: 245760,
            type: 'image/jpeg'
          }
        ],
        tags: ['delivery', 'completed'],
        archived: false,
        metadata: {
          order_id: 'ORD-2025-001236',
          load_id: 'LOAD-001'
        },
        createdAt: '2025-01-21T16:45:00Z',
        updatedAt: '2025-01-21T16:46:12Z'
      }
    ]
    
    const mockThreads: MessageThread[] = [
      {
        id: 'THREAD-001',
        subject: 'Load Assignment Confirmation',
        participants: [
          {
            id: 'admin-001',
            name: 'Admin Team',
            email: 'admin@centralfleet.com',
            type: 'admin'
          },
          {
            id: 'carrier-001',
            name: 'John Smith',
            email: 'john@reliabletransport.com',
            type: 'carrier'
          }
        ],
        message_count: 2,
        last_message: {
          content: 'Confirmed. We will be there at 9:00 AM sharp...',
          sender_name: 'John Smith',
          created_at: '2025-01-20T12:15:00Z'
        },
        status: 'active',
        tags: ['load-assignment'],
        createdAt: '2025-01-20T10:30:00Z',
        updatedAt: '2025-01-20T12:15:00Z'
      }
    ]
    
    const statistics: CarrierMessageStatistics = {
      total_messages: mockMessages.length,
      sent_messages: mockMessages.filter(m => m.sender.type === 'admin').length,
      received_messages: mockMessages.filter(m => m.sender.type === 'carrier').length,
      unread_messages: mockMessages.filter(m => m.status !== 'read').length,
      active_threads: mockThreads.filter(t => t.status === 'active').length,
      avg_response_time: 2.5, // hours
      message_types: {
        email: mockMessages.filter(m => m.message_type === 'email').length,
        sms: mockMessages.filter(m => m.message_type === 'sms').length,
        internal: mockMessages.filter(m => m.message_type === 'internal').length,
        notification: mockMessages.filter(m => m.message_type === 'notification').length
      },
      status_breakdown: {
        sent: mockMessages.filter(m => m.status === 'sent').length,
        delivered: mockMessages.filter(m => m.status === 'delivered').length,
        read: mockMessages.filter(m => m.status === 'read').length,
        failed: mockMessages.filter(m => m.status === 'failed').length
      }
    }
    
    // Apply filters to mock data
    let filteredMessages = [...mockMessages]
    
    if (filters.message_type) {
      filteredMessages = filteredMessages.filter(m => m.message_type === filters.message_type)
    }
    
    if (filters.status) {
      filteredMessages = filteredMessages.filter(m => m.status === filters.status)
    }
    
    if (filters.thread_id) {
      filteredMessages = filteredMessages.filter(m => m.thread_id === filters.thread_id)
    }
    
    // Apply pagination
    const total = filteredMessages.length
    const offset = filters.offset || 0
    const limit = filters.limit || 50
    const paginatedMessages = filteredMessages.slice(offset, offset + limit)
    
    return {
      messages: paginatedMessages,
      total,
      threads: mockThreads,
      statistics
    }
  } catch (error) {
    console.error('Error getting carrier messages:', error)
    return {
      messages: [],
      total: 0,
      threads: [],
      statistics: {
        total_messages: 0,
        sent_messages: 0,
        received_messages: 0,
        unread_messages: 0,
        active_threads: 0,
        avg_response_time: 0,
        message_types: { email: 0, sms: 0, internal: 0, notification: 0 },
        status_breakdown: { sent: 0, delivered: 0, read: 0, failed: 0 }
      }
    }
  }
}

// Create a new message to a carrier
export async function createCarrierMessage(data: CreateCarrierMessageData): Promise<CarrierMessage | null> {
  try {
    // In a real implementation, this would:
    // 1. Validate carrier and contact exist
    // 2. Insert message into database
    // 3. Send actual email/SMS via service providers
    // 4. Create or update message thread
    // 5. Log the activity
    
    const message: CarrierMessage = {
      id: `MSG-${Date.now()}`,
      carrierId: data.carrierId,
      thread_id: data.thread_id || `THREAD-${Date.now()}`,
      message_type: data.message_type,
      subject: data.subject,
      content: data.content,
      sender: {
        id: data.sender_id,
        name: 'Admin User', // Would lookup from user database
        email: 'admin@centralfleet.com',
        type: 'admin'
      },
      recipient: {
        contact_id: data.recipient_contact_id,
        name: 'Carrier Contact', // Would lookup from carrier contacts
        email: 'contact@carrier.com'
      },
      status: data.scheduled_at ? 'scheduled' : 'sent',
      priority: data.priority || 'normal',
      scheduled_at: data.scheduled_at?.toISOString(),
      sent_at: data.scheduled_at ? undefined : new Date().toISOString(),
      attachments: data.attachments || [],
      tags: data.tags || [],
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    // Mock successful creation
    return message
  } catch (error) {
    console.error('Error creating carrier message:', error)
    return null
  }
}

// Get message threads for a carrier
export async function getCarrierMessageThreads(carrierId: string): Promise<MessageThread[]> {
  try {
    // Mock implementation - would query message threads from database
    return [
      {
        id: 'THREAD-001',
        subject: 'Load Assignment Discussion',
        participants: [
          { id: 'admin-001', name: 'Operations Team', email: 'ops@centralfleet.com', type: 'admin' },
          { id: 'carrier-001', name: 'John Smith', email: 'john@carrier.com', type: 'carrier' }
        ],
        message_count: 5,
        last_message: {
          content: 'Vehicle has been picked up successfully',
          sender_name: 'John Smith',
          created_at: new Date().toISOString()
        },
        status: 'active',
        tags: ['load-assignment'],
        createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        updatedAt: new Date().toISOString()
      }
    ]
  } catch (error) {
    console.error('Error getting carrier message threads:', error)
    return []
  }
}

// Send a quick message to carrier
export async function sendQuickMessage(
  carrierId: string, 
  contactId: string, 
  message: string, 
  type: 'email' | 'sms' = 'email'
): Promise<boolean> {
  try {
    const messageData: CreateCarrierMessageData = {
      carrierId,
      message_type: type,
      subject: type === 'sms' ? 'SMS Message' : 'Quick Message',
      content: message,
      recipient_contact_id: contactId,
      sender_id: 'system',
      priority: 'normal'
    }
    
    const result = await createCarrierMessage(messageData)
    return result !== null
  } catch (error) {
    console.error('Error sending quick message:', error)
    return false
  }
}