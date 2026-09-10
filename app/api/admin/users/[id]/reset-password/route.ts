import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { getAppBaseUrl } from '@/lib/app-base-url'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const userId = parseInt(id, 10)
    
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      )
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Don't allow resetting admin passwords
    if (user.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot reset admin user password' },
        { status: 403 }
      )
    }

    // Generate a password reset token
    const resetToken = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
    
    // Create password reset token in database (reusing EmailVerificationToken table)
    await prisma.emailVerificationToken.create({
      data: {
        token: resetToken,
        userId: userId,
        email: user.email,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        isUsed: false
      }
    })

    // Create reset password link
    const baseUrl = getAppBaseUrl()
    const resetLink = `${baseUrl}/auth/reset-password/${resetToken}`

    // Send password reset email using email queue service
    console.log('About to queue password reset email for:', user.email)
    try {
      if (!emailQueueService || typeof emailQueueService.queueEmail !== 'function') {
        throw new Error('emailQueueService not properly imported or initialized')
      }
      
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: user.email.toLowerCase(),
        templateType: 'password_reset',
        templateData: {
          customerEmail: user.email.toLowerCase(),
          customerName: `${user.firstName} ${user.lastName}`,
          resetLink: resetLink
        },
        relatedEntityType: 'user',
        relatedEntityId: userId.toString(),
        priority: 'high'
      })

      if (!emailResult.success) {
        console.error('Failed to queue password reset email:', emailResult.error)
        return NextResponse.json({
          success: false,
          message: 'Failed to send password reset email'
        }, { status: 500 })
      }
      if (!emailResult.skipped && user.role === 'CUSTOMER') {
        await prisma.customerNote.create({
          data: {
            customerId: userId,
            content: `Password reset email sent to ${user.email}.`,
            type: 'COMMUNICATION',
            authorName: 'System',
            activityType: 'email_sent',
            isInternal: true
          }
        })
      }
    } catch (emailError) {
      console.error('Email queue service error:', emailError)
      return NextResponse.json({
        success: false,
        message: 'Failed to send password reset email'
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Password reset link sent to ${user.email}`
    })

  } catch (error) {
    console.error('Error resetting password:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}