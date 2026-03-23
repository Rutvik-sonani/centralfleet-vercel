import { NextRequest, NextResponse } from 'next/server'
import { getAllCustomers, getCustomerStats, createCustomer, CustomerFilters } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'
import { createUserWithoutPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { emailQueueService } from '@/lib/services/email-queue-service'
import crypto from 'crypto'

// GET /api/admin/customers - List customers with filtering and stats
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getCustomerStats()
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Parse filters
    const filters: CustomerFilters = {
      status: searchParams.get('status') || undefined,
      customer_type: (searchParams.get('customer_type') as 'individual' | 'business') || undefined,
      search: searchParams.get('search') || undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined
    }
    
    const { customers, total } = await getAllCustomers(filters)
    
    return NextResponse.json({
      success: true,
      customers,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get customers error:', error)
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

// POST /api/admin/customers - Create a new customer
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    const { first_name, last_name, email, phone, company, customer_type, billingAddress, addresses, contacts, additional_data } = data
    
    // Validate required fields
    if (!first_name || !last_name || !email) {
      return NextResponse.json(
        { 
          success: false,
          error: 'First name, last name, and email are required' 
        },
        { status: 400 }
      )
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid email format' 
        },
        { status: 400 }
      )
    }
    
    // Validate company name is required
    if (!company || company.trim() === '') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Company name is required' 
        },
        { status: 400 }
      )
    }
    
    // Check if company name is already in use
    const existingCompany = await prisma.user.findFirst({
      where: {
        company: {
          equals: company.trim(),
          mode: 'insensitive'
        }
      }
    })
    
    if (existingCompany) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Company name is already registered. Please choose a different company name.' 
        },
        { status: 400 }
      )
    }
    
    // Validate customer type is required
    if (!customer_type || customer_type.trim() === '') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Customer type is required' 
        },
        { status: 400 }
      )
    }
    
    console.log('Admin creating customer with passwordless flow...')
    console.log('Customer data:', { first_name, last_name, email, company, customer_type })

    // Create new user without password using existing function
    const newUser = await createUserWithoutPassword({
      email: email.toLowerCase(),
      firstName: first_name.trim(),
      lastName: last_name.trim(),
      company: company.trim(),
      role: 'CUSTOMER'
    })

    if (!newUser) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Failed to create customer. Email might already be in use.' 
        },
        { status: 400 }
      )
    }

    console.log('User created successfully without password:', newUser.id)

    // Ensure organization + primary membership are created for this customer
    const createdOrganization = await (prisma as any).organization.create({
      data: {
        name: company.trim(),
        primaryUserId: parseInt(newUser.id),
      },
      select: { id: true }
    })

    await (prisma as any).organizationMembership.create({
      data: {
        organizationId: createdOrganization.id,
        userId: parseInt(newUser.id),
        role: 'OWNER'
      }
    })

    // Store billing address if provided
    if (billingAddress && billingAddress.address) {
      try {
        // Sanitize and format billing address data
        const sanitizedBillingAddress = {
          fullName: billingAddress.fullName?.trim() || `${first_name.trim()} ${last_name.trim()}`,
          address: billingAddress.address.trim(),
          city: billingAddress.city?.trim() || '',
          province: billingAddress.province?.trim() || '',
          postalCode: billingAddress.postalCode?.trim() || '',
          country: billingAddress.country?.trim() || 'US',
          placeDetails: billingAddress.placeDetails || null
        }

        // Update user with billing address
        await prisma.user.update({
          where: { id: parseInt(newUser.id) },
          data: {
            billingAddress: sanitizedBillingAddress
          }
        })

        console.log('Billing address stored successfully for user:', newUser.id)
      } catch (billingError) {
        console.error('Failed to store billing address:', billingError)
        // Don't fail the entire operation if billing address storage fails
      }
    }

    // Store company addresses if provided
    if (addresses && Array.isArray(addresses) && addresses.length > 0) {
      try {
        console.log('Storing company addresses for user:', newUser.id)
        
        // Create addresses in the database
        const addressPromises = addresses.map((addr, index) => 
          prisma.address.create({
            data: {
              userId: parseInt(newUser.id),
              name: addr.label || `Address ${index + 1}`,
              address: addr.address,
              isMain: addr.isPrimary || false,
              isPersonal: false, // Company addresses are not personal
              contactPerson: null,
              contactPhone: null,
              placeDetails: addr.placeDetails || null
            }
          })
        )

        await Promise.all(addressPromises)
        console.log('Company addresses stored successfully for user:', newUser.id)
      } catch (addressError) {
        console.error('Failed to store company addresses:', addressError)
        // Don't fail the entire operation if address storage fails
      }
    }

    // Store contacts as additional users if provided
    if (contacts && Array.isArray(contacts) && contacts.length > 0) {
      try {
        console.log('Storing contact users for customer:', newUser.id)
        console.log('Contacts data:', JSON.stringify(contacts, null, 2))
        
        // Create contact users in the database
        const contactPromises = contacts.map(async (contact, index) => {
          console.log(`Processing contact ${index + 1}:`, {
            name: contact.name,
            email: contact.email,
            isPrimary: contact.isPrimary
          })
          
          // Skip if this contact is the same as the primary user we just created
          if (contact.email?.toLowerCase() === newUser.email?.toLowerCase()) {
            return null
          }

          // Create contact user
          const contactUser = await createUserWithoutPassword({
            email: contact.email.toLowerCase(),
            firstName: contact.name.split(' ')[0] || contact.name,
            lastName: contact.name.split(' ').slice(1).join(' ') || '',
            company: company.trim(), // Same company as main customer
            role: 'CUSTOMER'
          })

          if (contactUser) {
            // Map contact role into a persisted JSON field.
            // The old implementation stored this via `User.organizationRole` + `parentUserId`, which no longer exists in the current schema.
            let organizationRole: 'ADMIN' | 'MEMBER' = 'MEMBER'
            if (contact.role && String(contact.role).toLowerCase().includes('admin')) {
              organizationRole = 'ADMIN'
            }

            // Update user with contact info (no billing address for contacts)
            await prisma.user.update({
              where: { id: parseInt(contactUser.id) },
              data: {
                // Store contact info in additional data
                notificationPreferences: {
                  isContactUser: true,
                  isPrimaryContact: contact.isPrimary || false,
                  contactTitle: contact.title || 'Contact',
                  contactRole: organizationRole,
                }
              }
            })

            // Add org membership for this contact user
            await (prisma as any).organizationMembership.create({
              data: {
                organizationId: createdOrganization.id,
                userId: parseInt(contactUser.id),
                role: organizationRole
              }
            })

            return {
              id: contactUser.id,
              name: contact.name,
              email: contact.email,
              isPrimary: contact.isPrimary
            }
          }
          
          return null
        })

        const results = await Promise.all(contactPromises)
        const validResults = results.filter(r => r !== null)
        console.log('Contact users stored successfully for customer:', newUser.id)
        console.log('Stored contact users:', validResults)
      } catch (contactError) {
        console.error('Failed to store contact users:', contactError)
        console.error('Contact error details:', contactError instanceof Error ? contactError.message : String(contactError))
        // Don't fail the entire operation if contact storage fails
      }
    }

    // Generate secure verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 72) // Token expires in 72 hours for admin invites

    // Save verification token
    await prisma.emailVerificationToken.create({
      data: {
        token: verificationToken,
        userId: parseInt(newUser.id),
        email: email.toLowerCase(),
        expiresAt
      }
    })

    console.log('Verification token created:', verificationToken)

    // Send admin invitation email using email queue service
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const verificationUrl = `${baseUrl}/auth/verify-email/${verificationToken}`
    
    try {
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: email.toLowerCase(),
        templateType: 'admin_invite',
        templateData: {
          customerEmail: email.toLowerCase(),
          customerName: `${first_name} ${last_name}`,
          companyName: company,
          verificationLink: verificationUrl
        },
        relatedEntityType: 'user',
        relatedEntityId: newUser.id,
        priority: 'high'
      })
      
      console.log('Admin invitation email queued:', emailResult)
    } catch (emailError) {
      console.error('Failed to queue admin invitation email:', emailError)
      // Don't fail the creation if email fails
    }

    const customerResponse = {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      company: newUser.company,
      role: newUser.role
    }

    return NextResponse.json({
      success: true,
      customer: customerResponse,
      message: 'Customer created successfully! An invitation email has been sent to complete registration.',
      invitationSent: true
    }, { status: 201 })
    
  } catch (error) {
    console.error('Admin create customer error:', error)
    
    // Handle unique constraint violation (email already exists)
    if (error instanceof Error && error.message.includes('Unique constraint failed')) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Email address is already in use' 
        },
        { status: 400 }
      )
    }
    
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