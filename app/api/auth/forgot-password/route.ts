import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { getAppBaseUrl } from '@/lib/app-base-url'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Email address is required' 
        },
        { status: 400 }
      )
    }

    console.log('Processing forgot password request for:', email)

    // Find the customer/user by email
    const user = await prisma.user.findUnique({
      where: { 
        email: email.toLowerCase(),
        role: 'CUSTOMER'
      }
    })

    // Always return success to prevent email enumeration attacks
    // But only send email if user exists
    if (user) {
      console.log('Found customer:', user.email, user.firstName, user.lastName)

      // Delete any existing verification tokens for this user
      await prisma.emailVerificationToken.deleteMany({
        where: {
          userId: user.id,
          isUsed: false
        }
      })

      // Generate new verification token
      const verificationToken = crypto.randomBytes(32).toString('hex')
      const expiresAt = new Date()
      expiresAt.setHours(expiresAt.getHours() + 24) // Token expires in 24 hours

      // Save verification token
      await prisma.emailVerificationToken.create({
        data: {
          token: verificationToken,
          userId: user.id,
          email: user.email.toLowerCase(),
          expiresAt
        }
      })

      console.log('Created new password reset token:', verificationToken)

      // Send password reset email using email queue service
      const baseUrl = getAppBaseUrl()
      const resetUrl = `${baseUrl}/auth/reset-password/${verificationToken}`
      
      try {
        const emailResult = await emailQueueService.queueEmail({
          recipientEmail: user.email.toLowerCase(),
          templateType: 'password_reset',
          templateData: {
            customerEmail: user.email.toLowerCase(),
            customerName: `${user.firstName} ${user.lastName}`,
            companyName: user.company || 'Your Company',
            resetLink: resetUrl
          },
          relatedEntityType: 'user',
          relatedEntityId: user.id.toString(),
          priority: 'high'
        })
        
        console.log('Password reset email queued:', emailResult)

        if (!emailResult.success) {
          console.error('Failed to send password reset email:', emailResult.error)
        }
      } catch (emailError) {
        console.error('Failed to queue password reset email:', emailError)
        // Don't fail the request if email fails - still return success for security
      }
    } else {
      console.log('User not found for email:', email)
      // Still log the attempt but don't reveal user doesn't exist
    }

    // Always return success response to prevent email enumeration
    return NextResponse.json({
      success: true,
      message: 'If an account with that email address exists, we have sent a password reset link.'
    }, { status: 200 })

  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}
