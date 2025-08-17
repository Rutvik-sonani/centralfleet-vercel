import { NextRequest, NextResponse } from 'next/server'
import { getCarrierMessages, createCarrierMessage } from '@/lib/admin/carrier-messages'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const { searchParams } = new URL(request.url)
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Parse filters
    const filters = {
      contact_id: searchParams.get('contact_id') || undefined,
      thread_id: searchParams.get('thread_id') || undefined,
      message_type: (searchParams.get('message_type') as 'email' | 'sms' | 'internal' | 'notification') || undefined,
      status: (searchParams.get('status') as 'sent' | 'delivered' | 'read' | 'failed') || undefined,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined,
      sort_by: (searchParams.get('sort_by') as 'created_at' | 'updated_at') || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0
    }
    
    const { messages, total, threads, statistics } = await getCarrierMessages(carrierId, filters)
    
    return NextResponse.json({
      success: true,
      messages,
      total,
      threads,
      statistics,
      filters
    })
  } catch (error) {
    console.error('Get carrier messages error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Validate required fields for message creation
    const requiredFields = ['message_type', 'subject', 'content', 'recipient_contact_id']
    
    const missingFields = requiredFields.filter(field => !data[field])
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          missing_fields: missingFields
        },
        { status: 400 }
      )
    }
    
    const messageData = {
      carrierId,
      message_type: data.message_type,
      subject: data.subject,
      content: data.content,
      recipient_contact_id: data.recipient_contact_id,
      sender_id: data.sender_id || 'system', // Would come from auth context
      thread_id: data.thread_id,
      priority: data.priority || 'normal',
      scheduled_at: data.scheduled_at ? new Date(data.scheduled_at) : undefined,
      attachments: data.attachments || [],
      tags: data.tags || []
    }
    
    const message = await createCarrierMessage(messageData)
    
    if (!message) {
      return NextResponse.json(
        { error: 'Failed to create message' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Message sent successfully',
      data: message
    }, { status: 201 })
  } catch (error) {
    console.error('Create carrier message error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    const { message_id, action } = data
    
    if (!message_id || !action) {
      return NextResponse.json(
        { error: 'Message ID and action are required' },
        { status: 400 }
      )
    }
    
    // Handle different message actions
    let result: any
    
    switch (action) {
      case 'mark_read':
        result = await markMessageAsRead(message_id)
        break
      case 'mark_unread':
        result = await markMessageAsUnread(message_id)
        break
      case 'archive':
        result = await archiveMessage(message_id)
        break
      case 'unarchive':
        result = await unarchiveMessage(message_id)
        break
      case 'delete':
        result = await deleteMessage(message_id)
        break
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }
    
    return NextResponse.json({
      success: true,
      message: `Message ${action} successfully`,
      result
    })
  } catch (error) {
    console.error('Update carrier message error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper functions for message actions (these would be implemented in the service layer)
async function markMessageAsRead(messageId: string) {
  // Implementation would update message status in database
  return { messageId, status: 'read', updatedAt: new Date().toISOString() }
}

async function markMessageAsUnread(messageId: string) {
  return { messageId, status: 'unread', updatedAt: new Date().toISOString() }
}

async function archiveMessage(messageId: string) {
  return { messageId, archived: true, updatedAt: new Date().toISOString() }
}

async function unarchiveMessage(messageId: string) {
  return { messageId, archived: false, updatedAt: new Date().toISOString() }
}

async function deleteMessage(messageId: string) {
  return { messageId, deleted: true, updatedAt: new Date().toISOString() }
}