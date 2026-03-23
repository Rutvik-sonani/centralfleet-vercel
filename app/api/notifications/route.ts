import { NextRequest, NextResponse } from 'next/server'
import { getNotificationsByUserId, createNotification, markNotificationAsRead, deleteNotification, markAllNotificationsAsRead } from '@/lib/notifications'
import { getAuth } from '@/lib/auth'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const status = searchParams.get('status')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')
    
    // Parse pagination parameters
    const limitNum = limit ? parseInt(limit) : undefined
    const offsetNum = offset ? parseInt(offset) : undefined
    
    const result = await getNotificationsByUserId(userId, {
      type,
      status,
      limit: limitNum,
      offset: offsetNum,
      search
    })
    
    return NextResponse.json({
      success: true,
      notifications: result.notifications || result,
      total: result.total || (Array.isArray(result) ? result.length : 0)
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
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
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
      userId,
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
      data: notification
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
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    
    if (action === 'mark_all_read') {
      await markAllNotificationsAsRead(userId)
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
      data: notification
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
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const notificationId = searchParams.get('id')
    
    if (!notificationId) {
      return NextResponse.json(
        { error: 'id is required' },
        { status: 400 }
      )
    }

    const notification = await prisma.notification.findUnique({
      where: { id: parseInt(notificationId) },
      select: { userId: true }
    })
    if (!notification) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    const orgInfo = await getOrganizationInfo(userId)
    const organizationUserIds = await getOrganizationUserIds(userId)
    const hasAccess =
      (orgInfo ? organizationUserIds.includes(notification.userId) : false) ||
      notification.userId === userId
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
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