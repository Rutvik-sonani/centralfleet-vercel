import { NextRequest, NextResponse } from 'next/server'
import { createUserWithoutPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { provisionSignupOrganizationMembership } from '@/lib/organization'
import { emailQueueService } from '@/lib/services/email-queue-service'
import crypto from 'crypto'

async function storeBillingAndAddress(
  userId: number,
  billingAddress: {
    fullName: string
    address: string
    city: string
    province: string
    postalCode: string
    country: string
    placeDetails?: unknown
  }
) {
  const sanitizedBillingAddress = {
    fullName: billingAddress.fullName.trim(),
    address: billingAddress.address.trim(),
    city: billingAddress.city.trim(),
    province: billingAddress.province.trim().toUpperCase(),
    postalCode: billingAddress.postalCode.trim().toUpperCase(),
    country: billingAddress.country.trim(),
  }

  await prisma.user.update({
    where: { id: userId },
    data: { billingAddress: sanitizedBillingAddress },
  })

  await prisma.address.deleteMany({
    where: { userId, name: 'Company Address' },
  })

  await prisma.address.create({
    data: {
      userId,
      name: 'Company Address',
      address: billingAddress.address.trim(),
      isMain: true,
      placeDetails:
        billingAddress.placeDetails === undefined || billingAddress.placeDetails === null
          ? undefined
          : (billingAddress.placeDetails as object),
    },
  })
}

async function sendVerificationEmail(
  userId: number,
  email: string,
  firstName: string,
  lastName: string,
  context: { organizationId: number }
) {
  await prisma.emailVerificationToken.deleteMany({
    where: { userId, isUsed: false },
  })

  const verificationToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + 24)

  await prisma.emailVerificationToken.create({
    data: {
      token: verificationToken,
      userId,
      email: email.toLowerCase(),
      expiresAt,
    },
  })

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  const verificationUrl = `${baseUrl}/auth/verify-email/${verificationToken}`

  // Unique per signup attempt so email queue dedup (email_key) does not skip repeat signups
  const relatedEntityId =
    `u${userId}-org${context.organizationId}-${Date.now()}`.slice(0, 50)

  try {
    await emailQueueService.queueEmail({
      recipientEmail: email.toLowerCase(),
      templateType: 'email_verification',
      templateData: {
        customerEmail: email.toLowerCase(),
        customerName: `${firstName} ${lastName}`,
        verificationLink: verificationUrl,
      },
      relatedEntityType: 'user',
      relatedEntityId,
      priority: 'high',
    })
  } catch (emailError) {
    console.error('Failed to queue verification email:', emailError)
  }
}

async function sendOrganizationAccessEmail(
  email: string,
  firstName: string,
  lastName: string,
  companyName: string,
  context: { organizationId: number; userId: number }
) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  const loginUrl = `${baseUrl}/login`

  const relatedEntityId =
    `u${context.userId}-access${context.organizationId}-${Date.now()}`.slice(0, 50)

  try {
    await emailQueueService.queueEmail({
      recipientEmail: email.toLowerCase(),
      templateType: 'admin_manual_resend',
      templateData: {
        manualSubject: `Central Fleet — access to ${companyName}`,
        manualBody: [
          `Hi ${firstName} ${lastName},`,
          ``,
          `Your Central Fleet account (${email}) now has access to "${companyName}".`,
          `Sign in to switch between your organizations and continue:`,
          `${loginUrl}`,
          ``,
          `If you did not request this, contact support.`,
          ``,
          `— Central Fleet`,
        ].join('\n'),
      },
      relatedEntityType: 'user_org_access',
      relatedEntityId,
      priority: 'high',
    })
  } catch (err) {
    console.error('Failed to queue organization access email:', err)
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email, firstName, lastName, company, billingAddress } = await request.json()

    if (!email || !firstName || !lastName || !company || !billingAddress) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const trimmedCompany = company.trim()
    const trimmedFirst = firstName.trim()
    const trimmedLast = lastName.trim()

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    const isExistingAccount = Boolean(existingUser)
    const isFullyRegistered = Boolean(
      existingUser?.passwordHash && existingUser.isEmailVerified
    )

    let userId: number
    let userRecord: {
      id: number
      email: string
      firstName: string
      lastName: string
      company: string
      role: string
    }

    if (existingUser) {
      userId = existingUser.id
      userRecord = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName: trimmedFirst,
          lastName: trimmedLast,
          company: trimmedCompany,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          company: true,
          role: true,
        },
      })
    } else {
      const created = await createUserWithoutPassword({
        email: normalizedEmail,
        firstName: trimmedFirst,
        lastName: trimmedLast,
        company: trimmedCompany,
        role: 'CUSTOMER',
      })

      if (!created) {
        return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
      }

      userId = parseInt(created.id, 10)
      userRecord = {
        id: userId,
        email: created.email,
        firstName: created.firstName,
        lastName: created.lastName,
        company: created.company,
        role: created.role,
      }
    }

    const orgProvisioned = await provisionSignupOrganizationMembership(
      userId,
      trimmedCompany,
      { setAsActiveOrganization: true }
    )

    if (!orgProvisioned) {
      if (!isExistingAccount) {
        try {
          await prisma.user.delete({ where: { id: userId } })
        } catch (cleanupErr) {
          console.error('register-invite: rollback user failed', cleanupErr)
        }
      }
      return NextResponse.json(
        {
          error:
            'Could not finish setting up your company account. Please try again or contact support.',
        },
        { status: 500 }
      )
    }

    try {
      await storeBillingAndAddress(userId, billingAddress)
    } catch (addressError) {
      console.error('Failed to store address:', addressError)
    }

    if (!isFullyRegistered) {
      await sendVerificationEmail(
        userId,
        normalizedEmail,
        trimmedFirst,
        trimmedLast,
        { organizationId: orgProvisioned.organizationId }
      )
    } else {
      await sendOrganizationAccessEmail(
        normalizedEmail,
        trimmedFirst,
        trimmedLast,
        trimmedCompany,
        { organizationId: orgProvisioned.organizationId, userId }
      )
    }

    const orgAction = orgProvisioned.joinedExisting
      ? `You have been added to ${trimmedCompany}.`
      : `Organization ${trimmedCompany} has been created and you are the owner.`

    let message: string
    if (isFullyRegistered) {
      message = `${orgAction} We've sent a confirmation email with a sign-in link. You can also sign in any time; your other organizations stay available.`
    } else if (isExistingAccount) {
      message = `${orgAction} Please check your email to verify your account and set your password.`
    } else {
      message = `${orgAction} Please check your email to verify your account and set your password.`
    }

    return NextResponse.json(
      {
        success: true,
        message,
        user: {
          id: String(userRecord.id),
          email: userRecord.email,
          firstName: userRecord.firstName,
          lastName: userRecord.lastName,
          company: userRecord.company,
          role: userRecord.role,
          organizationId: orgProvisioned.organizationId,
          organizationRole: orgProvisioned.organizationRole,
          joinedExistingOrganization: orgProvisioned.joinedExisting,
          requiresSignIn: isFullyRegistered,
        },
      },
      { status: isExistingAccount ? 200 : 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
