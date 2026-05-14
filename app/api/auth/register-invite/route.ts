import { NextRequest, NextResponse } from 'next/server'
import { getUserByEmail, createUserWithoutPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ensurePrimaryCustomerOrganization } from '@/lib/organization'
import { emailQueueService } from '@/lib/services/email-queue-service'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    console.log('Starting registration process...')
    const { email, firstName, lastName, company, billingAddress } = await request.json()
    console.log('Received data:', { email, firstName, lastName, company, billingAddress })

    if (!email || !firstName || !lastName || !company || !billingAddress) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }


    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    console.log('Checking if user exists...')
    // Check if user already exists
    const existingUser = await getUserByEmail(email.toLowerCase())
    console.log('Existing user check result:', existingUser ? 'User exists' : 'User does not exist')

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      )
    }

    console.log('Checking if company name is already in use...')
    // Check if company name is already in use
    const existingCompany = await prisma.user.findFirst({
      where: {
        company: {
          equals: company.trim(),
          mode: 'insensitive'
        }
      }
    })
    console.log('Company name check result:', existingCompany ? 'Company exists' : 'Company available')
    
    if (existingCompany) {
      return NextResponse.json(
        { error: 'Company name is already registered. Please choose a different company name.' },
        { status: 400 }
      )
    }

    console.log('Creating new user without password...')
    // Create new user without password
    const newUser = await createUserWithoutPassword({
      email: email.toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      company: company.trim(),
      role: 'CUSTOMER'
    })
    console.log('User creation result:', newUser ? 'Success' : 'Failed')

    if (!newUser) {
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      )
    }

    const userId = parseInt(newUser.id, 10)
    // Landing signup: always provision Organization + OrganizationMembership from signup data
    // (idempotent — also runs inside createUserWithoutPassword; this guarantees the API contract for this route.)
    const orgProvisioned = await ensurePrimaryCustomerOrganization(userId, company.trim())
    if (!orgProvisioned) {
      console.error('register-invite: Organization/membership setup failed for user', userId)
      try {
        await prisma.user.delete({ where: { id: userId } })
      } catch (cleanupErr) {
        console.error('register-invite: failed to roll back user after org failure', cleanupErr)
      }
      return NextResponse.json(
        {
          error:
            'Could not finish setting up your company account. Please try again or contact support.',
        },
        { status: 500 }
      )
    }

    // Store billing address in user record (same as profile page)
    if (billingAddress) {
      try {
        console.log('Storing billing address in user record...')
        
        // Sanitize and format billing address data (same as profile page)
        const sanitizedBillingAddress = {
          fullName: billingAddress.fullName.trim(),
          address: billingAddress.address.trim(),
          city: billingAddress.city.trim(),
          province: billingAddress.province.trim().toUpperCase(),
          postalCode: billingAddress.postalCode.trim().toUpperCase(),
          country: billingAddress.country.trim()
        }
        
        // Update user with billing address
        await prisma.user.update({
          where: { id: parseInt(newUser.id) },
          data: {
            billingAddress: sanitizedBillingAddress
          }
        })
        
        console.log('Billing address stored successfully in user record')
        
        // Create address record in addresses table as company primary address
        console.log('Creating company primary address record...')
        const addressRecord = await prisma.address.create({
          data: {
            userId: parseInt(newUser.id),
            name: 'Company Address',
            address: billingAddress.address.trim(),
            isMain: true, // This is the main/primary address f
            placeDetails: billingAddress.placeDetails || null
          }
        })
        
        console.log('Company primary address created successfully:', addressRecord.id)
      } catch (addressError) {
        console.error('Failed to store address:', addressError)
        // Don't fail the registration if address storage fails
      }
    }

    // Generate secure verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 24) // Token expires in 24 hours

    // Save verification token
    await prisma.emailVerificationToken.create({
      data: {
        token: verificationToken,
        userId: parseInt(newUser.id),
        email: email.toLowerCase(),
        expiresAt
      }
    })

    // Send verification email using email queue service
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const verificationUrl = `${baseUrl}/auth/verify-email/${verificationToken}`
    
    try {
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: email.toLowerCase(),
        templateType: 'email_verification',
        templateData: {
          customerEmail: email.toLowerCase(),
          customerName: `${firstName} ${lastName}`,
          verificationLink: verificationUrl
        },
        relatedEntityType: 'user',
        relatedEntityId: newUser.id,
        priority: 'high'
      })
      
      console.log('Email verification queued:', emailResult)
    } catch (emailError) {
      console.error('Failed to queue verification email:', emailError)
      // Don't fail the registration if email fails
    }

    const userResponse = {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      company: newUser.company,
      role: newUser.role
    }

    return NextResponse.json({
      success: true,
      message: 'Registration successful! Please check your email to verify your account and set your password.',
      user: userResponse
    }, { status: 201 })
    
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}