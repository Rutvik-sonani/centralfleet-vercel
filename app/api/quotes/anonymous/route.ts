import { NextRequest, NextResponse } from 'next/server'
import { createQuote } from '@/lib/quotes'
import { getUserByEmail, createUserWithoutPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { emailTemplateService } from '@/lib/services/email-template-service'
import { getAppBaseUrl } from '@/lib/app-base-url'
import { notifyCustomerInquiryWebhook } from '@/lib/services/inquiry-webhook-service'
import crypto from 'crypto'

interface AnonymousQuoteData {
  // Contact information
  firstName: string
  lastName: string
  email: string
  phone?: string
  company: string
  
  // Quote data (same as existing quote API)
  pickup_address: string
  pickup_city: string
  pickup_state: string
  pickup_zip: string
  pickup_date?: string
  pickup_contact_name?: string
  pickup_contact_phone?: string
  pickup_contact_email?: string
  pickup_instructions?: string
  
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_zip: string
  delivery_date?: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  delivery_contact_email?: string
  delivery_instructions?: string
  
  special_instructions?: string
  
  vehicles: {
    vin?: string
    year: number
    make: string
    model: string
    type?: string
    condition: 'running' | 'non-running'
    transport_type: 'open' | 'enclosed'
  }[]
}

/**
 * Create email verification token for user
 */
async function createEmailVerificationToken(userId: number, email: string): Promise<string> {
  // Generate secure random token
  const token = crypto.randomBytes(32).toString('hex')
  
  // Set expiration to 24 hours from now
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + 24)
  
  await prisma.emailVerificationToken.create({
    data: {
      token,
      userId,
      email,
      expiresAt,
      isUsed: false
    }
  })
  
  return token
}

export async function POST(request: NextRequest) {
  try {
    console.log('API: Anonymous quote submission request received')
    const data: AnonymousQuoteData = await request.json()
    console.log('API: Request data:', JSON.stringify(data, null, 2))

    // Validate required contact fields (contact name and phone are now optional)
    const requiredContactFields = ['firstName', 'lastName', 'email', 'company']
    for (const field of requiredContactFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    // Validate quote data (same validation as existing quote API)
    const requiredQuoteFields = [
      'pickup_address', 'pickup_city',
      'delivery_address', 'delivery_city', 'vehicles'
    ]
    
    for (const field of requiredQuoteFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }
    
    // Validate vehicles array
    if (!Array.isArray(data.vehicles) || data.vehicles.length === 0) {
      return NextResponse.json(
        { error: 'At least one vehicle is required' },
        { status: 400 }
      )
    }
    
    // Validate each vehicle
    for (const vehicle of data.vehicles) {
      if (!vehicle.year || !vehicle.make || !vehicle.model) {
        return NextResponse.json(
          { error: 'Vehicle year, make, and model are required' },
          { status: 400 }
        )
      }
      // Landing form may omit type; QuoteVehicle allows empty default
      if (!vehicle.type) {
        vehicle.type = ''
      }
    }

    console.log('API: Input validation completed successfully')

    // Check if user already exists
    const existingUser = await getUserByEmail(data.email)
    let user = existingUser
    let userCreated = false
    let emailVerificationSent = false
    let verificationEmailSkipped = false

    if (existingUser) {
      console.log('API: User already exists with email:', data.email)
      console.log('API: User verification status:', existingUser.isEmailVerified)
      
      // User exists - we'll attach quote to existing account
      user = existingUser
      userCreated = false
      
      // Check if user needs verification email
      if (!existingUser.isEmailVerified) {
        console.log('API: User exists but not verified, will send verification email')
      } else {
        console.log('API: User already verified, will skip verification email')
        verificationEmailSkipped = true
      }
    } else {
      console.log('API: Creating new user account')
      
      // Create new user without password
      const newUser = await createUserWithoutPassword({
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        company: data.company,
        role: 'CUSTOMER'
      })
      
      if (!newUser) {
        console.error('API: Failed to create new user')
        return NextResponse.json(
          { error: 'Failed to create user account' },
          { status: 500 }
        )
      }
      
      console.log('API: New user created with ID:', newUser.id)
      user = newUser
      userCreated = true
    }

    // Create the quote
    console.log('API: Creating quote for user ID:', user.id)
    const quoteData = {
      user_id: parseInt(user.id),
      pickup_address: data.pickup_address,
      pickup_city: data.pickup_city,
      pickup_state: data.pickup_state,
      pickup_zip: data.pickup_zip,
      pickup_date: data.pickup_date,
      pickup_contact_name: data.pickup_contact_name,
      pickup_contact_phone: data.pickup_contact_phone,
      pickup_contact_email: data.pickup_contact_email,
      pickup_instructions: data.pickup_instructions,
      delivery_address: data.delivery_address,
      delivery_city: data.delivery_city,
      delivery_state: data.delivery_state,
      delivery_zip: data.delivery_zip,
      delivery_date: data.delivery_date,
      delivery_contact_name: data.delivery_contact_name,
      delivery_contact_phone: data.delivery_contact_phone,
      delivery_contact_email: data.delivery_contact_email,
      delivery_instructions: data.delivery_instructions,
      special_instructions: data.special_instructions,
      vehicles: data.vehicles
    }

    const quote = await createQuote(quoteData)
    
    if (!quote) {
      console.error('API: Quote creation failed')
      return NextResponse.json(
        { error: 'Failed to create quote' },
        { status: 500 }
      )
    }
    
    console.log('API: Quote created successfully:', quote.quoteId)

    const userId = parseInt(user.id, 10)
    const quoteOrgId =
      typeof (quote as { organizationId?: number }).organizationId === 'number'
        ? (quote as { organizationId?: number }).organizationId
        : undefined

    notifyCustomerInquiryWebhook({
      userId,
      organizationId: quoteOrgId,
      quote,
      requestData: {
        ...quoteData,
        dealer_name: data.company,
        organization_id: quoteOrgId,
        send_approval_email: false,
      },
    })

    // Handle email verification
    let verificationToken = null
    
    if (!verificationEmailSkipped) {
      try {
        console.log('API: Creating email verification token')
        verificationToken = await createEmailVerificationToken(parseInt(user.id), user.email)
        
        console.log('API: Sending verification email to:', user.email)
        const verificationLink = `${getAppBaseUrl()}/auth/verify-email/${verificationToken}`
        
        const emailResult = await emailTemplateService.sendEmailVerification({
          customerEmail: user.email,
          customerName: `${user.firstName} ${user.lastName}`,
          verificationLink: verificationLink
        })
        
        if (emailResult.success) {
          console.log('API: Verification email sent successfully:', emailResult.messageId)
          emailVerificationSent = true
        } else {
          console.error('API: Failed to send verification email:', emailResult.error)
          // Don't fail the entire request if email sending fails
          emailVerificationSent = false
        }
      } catch (emailError) {
        console.error('API: Error in email verification process:', emailError)
        // Don't fail the entire request if email verification fails
        emailVerificationSent = false
      }
    }

    // Send quote confirmation email as well
    try {
      console.log('API: Sending quote confirmation email')
      const { buildCustomerQuotePublicLink } = await import('@/lib/quote-public-link')
      const portalLink = buildCustomerQuotePublicLink(quote.quoteId, quote.userId)
      
      const confirmationResult = await emailTemplateService.sendQuoteConfirmationToCustomer({
        customerEmail: user.email,
        customerName: `${user.firstName} ${user.lastName}`,
        quoteId: quote.quoteId || '',
        pickupLocation: data.pickup_address,
        deliveryLocation: data.delivery_address,
        vehicleDetails: data.vehicles.map(v => `${v.year} ${v.make} ${v.model}${v.type ? ` ${v.type}` : ''}`.trim()).join(', '),
        customerPortalLink: portalLink
      })
      
      if (confirmationResult.success) {
        console.log('API: Quote confirmation email sent successfully')
      } else {
        console.error('API: Failed to send quote confirmation email:', confirmationResult.error)
      }
    } catch (confirmationError) {
      console.error('API: Error sending quote confirmation email:', confirmationError)
      // Don't fail the request if confirmation email fails
    }

    // Prepare comprehensive response
    const response = {
      success: true,
      quote: {
        id: quote.id,
        quoteId: quote.quoteId,
        status: quote.status
      },
      user: {
        created: userCreated,
        existing: !userCreated,
        email: user.email,
        verified: user.isEmailVerified
      },
      verification: {
        emailSent: emailVerificationSent,
        emailSkipped: verificationEmailSkipped,
        required: !user.isEmailVerified
      }
    }

    console.log('API: Anonymous quote submission completed successfully')
    console.log('API: Response summary:', {
      quoteCreated: !!quote,
      userCreated,
      verificationEmailSent: emailVerificationSent,
      verificationSkipped: verificationEmailSkipped
    })

    return NextResponse.json(response)

  } catch (error) {
    console.error('Anonymous quote submission error:', error)
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    )
  }
}