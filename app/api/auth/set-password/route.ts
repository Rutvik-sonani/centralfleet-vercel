import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { provisionSignupOrganizationMembership } from '@/lib/organization'

export async function POST(request: NextRequest) {
  try {
    const { token, password, confirmPassword } = await request.json()

    if (!token || !password || !confirmPassword) {
      return NextResponse.json(
        { error: 'Token, password, and password confirmation are required' },
        { status: 400 }
      )
    }

    // Validate password
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: 'Passwords do not match' },
        { status: 400 }
      )
    }

    // Find and validate the verification token
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!verificationToken) {
      return NextResponse.json(
        { error: 'Invalid verification token' },
        { status: 404 }
      )
    }

    // Check if token has expired
    if (new Date() > verificationToken.expiresAt) {
      return NextResponse.json(
        { error: 'Verification token has expired' },
        { status: 400 }
      )
    }

    // Check if token has already been used
    if (verificationToken.isUsed) {
      return NextResponse.json(
        { error: 'Verification token has already been used' },
        { status: 400 }
      )
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Update user with password and mark email as verified
    const updatedUser = await prisma.user.update({
      where: { id: verificationToken.userId },
      data: {
        passwordHash: hashedPassword,
        isEmailVerified: true
      }
    })

    if (updatedUser.role === 'CUSTOMER') {
      const provisioned = await provisionSignupOrganizationMembership(
        updatedUser.id,
        updatedUser.company
      )
      if (!provisioned) {
        console.error(
          'set-password: failed to provision organization for user',
          updatedUser.id
        )
      }
    }

    // Mark the verification token as used
    await prisma.emailVerificationToken.update({
      where: { token },
      data: { isUsed: true }
    })

    // Create contact in Zoho Books
    let zohoContactId: string | null = null
    try {
      console.log('Creating Zoho Books contact for user:', updatedUser.email)
      const zohoResult = await zohoBooksService.createContactFromUser({
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        company: updatedUser.company,
        phone: updatedUser.phone
      })
      
      zohoContactId = zohoResult.contactId
      console.log('Successfully created Zoho Books contact:', zohoContactId)

      // Update user with Zoho contact ID
      await prisma.user.update({
        where: { id: updatedUser.id },
        data: {
          zohoContactId: zohoContactId,
          zohoBillingAddressId: zohoResult.billingAddressId
        }
      })
      
    } catch (error) {
      // Log the error but don't fail the registration process
      console.error('Failed to create Zoho Books contact for user:', updatedUser.email, error)
      console.log('Registration will continue without Zoho integration')
    }

    const userResponse = {
      id: updatedUser.id.toString(),
      email: updatedUser.email,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      company: updatedUser.company,
      role: updatedUser.role,
      isEmailVerified: updatedUser.isEmailVerified
    }

    return NextResponse.json({
      success: true,
      message: 'Password has been set successfully! You can now log in.',
      user: userResponse
    }, { status: 200 })

  } catch (error) {
    console.error('Set password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}