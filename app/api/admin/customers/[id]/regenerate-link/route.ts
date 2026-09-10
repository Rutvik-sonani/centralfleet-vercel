import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { getAppBaseUrl } from '@/lib/app-base-url'
import crypto from 'crypto'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id } = await params
    const customerId = parseInt(id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid customer ID' 
        },
        { status: 400 }
      )
    }

    console.log('Regenerating link for customer ID:', customerId)

    // Get the customer/user data
    const user = await prisma.user.findFirst({
      where: { 
        id: customerId,
        role: 'CUSTOMER',
        deletedAt: null,
      }
    })

    if (!user) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Customer not found' 
        },
        { status: 404 }
      )
    }

    console.log('Found customer:', user.email, user.firstName, user.lastName)

    // Delete any existing verification tokens for this user
    await prisma.emailVerificationToken.deleteMany({
      where: {
        userId: customerId,
        isUsed: false
      }
    })

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 72) // Token expires in 72 hours

    // Save verification token
    await prisma.emailVerificationToken.create({
      data: {
        token: verificationToken,
        userId: customerId,
        email: user.email.toLowerCase(),
        expiresAt
      }
    })

    console.log('Created new verification token:', verificationToken)

    // Send admin invitation email using email queue service
    const baseUrl = getAppBaseUrl()
    const verificationUrl = `${baseUrl}/auth/verify-email/${verificationToken}`
    
    try {
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: user.email.toLowerCase(),
        templateType: 'admin_invite',
        templateData: {
          customerEmail: user.email.toLowerCase(),
          customerName: `${user.firstName} ${user.lastName}`,
          companyName: user.company || 'Your Company',
          verificationLink: verificationUrl
        },
        relatedEntityType: 'user',
        relatedEntityId: user.id.toString(),
        priority: 'high'
      })
      
      console.log('Password setup link regeneration email queued:', emailResult)

      if (emailResult.success) {
        // Create system note
        await prisma.customerNote.create({
          data: {
            customerId,
            content: `Password setup link regenerated and sent to ${user.email}`,
            type: 'SYSTEM_UPDATE',
            authorName: 'System',
            activityType: 'profile_update',
            isInternal: true
          }
        })

        return NextResponse.json({
          success: true,
          message: 'Password setup link has been regenerated and sent to the customer.',
          email: user.email,
          tokenExpires: expiresAt
        }, { status: 200 })
      } else {
        console.error('Failed to send email:', emailResult.error)
        return NextResponse.json(
          { 
            success: false,
            error: 'Token generated but failed to send email. Please try again.' 
          },
          { status: 500 }
        )
      }
    } catch (emailError) {
      console.error('Failed to queue regeneration email:', emailError)
      return NextResponse.json(
        { 
          success: false,
          error: 'Token generated but failed to send email. Please try again.' 
        },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Regenerate link error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}