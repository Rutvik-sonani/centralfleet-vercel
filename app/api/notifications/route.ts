import { NextRequest, NextResponse } from 'next/server'
import { getNotificationsByUserId, createNotification, markNotificationAsRead, deleteNotification, markAllNotificationsAsRead } from '@/lib/notifications'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const type = searchParams.get('type')
    const status = searchParams.get('status')
    const limit = searchParams.get('limit')
    const search = searchParams.get('search')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }
    
    const userIdNum = parseInt(userId)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }
    
    const notifications = await getNotificationsByUserId(userIdNum, {
      type,
      status,
      limit: limit ? parseInt(limit) : undefined,
      search
    })
    
    return NextResponse.json({
      success: true,
      notifications
    })
  } catch (error) {
    console.error('Get notifications error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }
    
    const userIdNum = parseInt(userId)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }
    
    const body = await request.json()
    const { type, title, message, isImportant = false, relatedOrderId, relatedInvoiceId, actionUrl } = body
    
    if (!type || !title || !message) {
      return NextResponse.json(
        { error: 'type, title, and message are required' },
        { status: 400 }
      )
    }
    
    const notification = await createNotification({
      userId: userIdNum,
      type,
      title,
      message,
      isImportant,
      relatedOrderId,
      relatedInvoiceId,
      actionUrl
    })
    
    return NextResponse.json({
      success: true,
      notification
    })
  } catch (error) {
    console.error('Create notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const userId = searchParams.get('user_id')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }
    
    const userIdNum = parseInt(userId)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }
    
    if (action === 'mark_all_read') {
      await markAllNotificationsAsRead(userIdNum)
      return NextResponse.json({ success: true })
    }
    
    const body = await request.json()
    const { notificationId, isRead } = body
    
    if (!notificationId) {
      return NextResponse.json(
        { error: 'notificationId is required' },
        { status: 400 }
      )
    }
    
    const notification = await markNotificationAsRead(notificationId, isRead !== false)
    
    return NextResponse.json({
      success: true,
      notification
    })
  } catch (error) {
    console.error('Update notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const notificationId = searchParams.get('id')
    
    if (!notificationId) {
      return NextResponse.json(
        { error: 'id is required' },
        { status: 400 }
      )
    }
    
    await deleteNotification(parseInt(notificationId))
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}