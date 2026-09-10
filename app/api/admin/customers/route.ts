import { NextRequest, NextResponse } from 'next/server'
import { getAllCustomers, getCustomerStats, createCustomer, CustomerFilters, addCustomerContact } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'
import { getAppBaseUrl } from '@/lib/app-base-url'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'
export const revalidate = 0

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
      return NextResponse.json(
        {
          success: true,
          stats
        },
        {
          headers: {
            'Cache-Control': 'no-store, max-age=0'
          }
        }
      )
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
    
    return NextResponse.json(
      {
        success: true,
        customers,
        total,
        filters: {
          ...filters,
          limit: filters.limit,
          offset: filters.offset
        }
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    )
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
    const normalizedEmail = String(email || '').trim().toLowerCase()
    const normalizedPrimaryPhone = String(phone || '').trim()
    
    // Validate required fields
    if (!first_name || !last_name || !normalizedEmail) {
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
    if (!emailRegex.test(normalizedEmail)) {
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
    
    console.log('Admin creating customer with passwordless/link flow...')
    console.log('Customer data:', { first_name, last_name, email: normalizedEmail, company, customer_type })

    // Reuse user by email when it already exists; otherwise create.
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser?.role === 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          error: 'This email belongs to an admin user. Use a different email or change role explicitly.',
        },
        { status: 409 }
      )
    }

    const linkedExistingUser = Boolean(existingUser)

    const userRecord = existingUser
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            firstName: first_name.trim(),
            lastName: last_name.trim(),
            phone: normalizedPrimaryPhone || existingUser.phone,
            company: company.trim(),
            role: 'CUSTOMER',
            deletedAt: null,
          },
        })
      : await prisma.user.create({
          data: {
            email: normalizedEmail,
            firstName: first_name.trim(),
            lastName: last_name.trim(),
            phone: normalizedPrimaryPhone || null,
            company: company.trim(),
            role: 'CUSTOMER',
            isEmailVerified: false,
          },
        })

    const newUser = {
      ...userRecord,
      id: userRecord.id.toString(),
    }

    console.log(linkedExistingUser ? 'Linked existing user:' : 'Created new user:', newUser.id)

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

    // Sync customer contact to Zoho Books (create if missing, otherwise update).
    try {
      const latestUser = await prisma.user.findUnique({
        where: { id: parseInt(newUser.id) },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          company: true,
          phone: true,
          billingAddress: true,
          zohoContactId: true,
          zohoBillingAddressId: true,
          role: true,
        },
      })

      if (latestUser && latestUser.role === 'CUSTOMER') {
        if (latestUser.zohoContactId) {
          const zohoUpdate = await zohoBooksService.updateContactFromUser(
            latestUser.zohoContactId,
            {
              firstName: latestUser.firstName,
              lastName: latestUser.lastName,
              email: latestUser.email,
              company: latestUser.company,
              phone: latestUser.phone,
              billingAddress: (latestUser.billingAddress as any) || undefined,
            }
          )

          if (zohoUpdate.billingAddressId && zohoUpdate.billingAddressId !== latestUser.zohoBillingAddressId) {
            await prisma.user.update({
              where: { id: latestUser.id },
              data: { zohoBillingAddressId: zohoUpdate.billingAddressId },
            })
          }
          if (zohoUpdate.contactId && zohoUpdate.contactId !== latestUser.zohoContactId) {
            await prisma.user.update({
              where: { id: latestUser.id },
              data: { zohoContactId: zohoUpdate.contactId },
            })
          }
          console.log('Successfully updated Zoho customer contact:', latestUser.zohoContactId)
          await logZohoSyncEvent({
            entity: 'customer_contact_create',
            status: 'success',
            message: 'Customer synced to existing Zoho contact successfully',
            metadata: {
              userId: latestUser.id,
              email: latestUser.email,
              zohoContactId: latestUser.zohoContactId,
              mode: 'update',
            },
          })
        } else {
          const zohoCreate = await zohoBooksService.createContactFromUser({
            firstName: latestUser.firstName,
            lastName: latestUser.lastName,
            email: latestUser.email,
            company: latestUser.company,
            phone: latestUser.phone,
            billingAddress: (latestUser.billingAddress as any) || undefined,
          })

          await prisma.user.update({
            where: { id: latestUser.id },
            data: {
              zohoContactId: zohoCreate.contactId,
              zohoBillingAddressId: zohoCreate.billingAddressId,
            },
          })
          console.log('Successfully created Zoho customer contact:', zohoCreate.contactId)
          await logZohoSyncEvent({
            entity: 'customer_contact_create',
            status: 'success',
            message: 'Customer synced to new Zoho contact successfully',
            metadata: {
              userId: latestUser.id,
              email: latestUser.email,
              zohoContactId: zohoCreate.contactId,
              mode: 'create',
            },
          })
        }
      }
    } catch (zohoError) {
      console.error('Failed to sync customer to Zoho Books (continuing):', zohoError)
      await logZohoSyncEvent({
        entity: 'customer_contact_create',
        status: 'error',
        message: 'Failed to sync customer to Zoho contact',
        metadata: {
          email: normalizedEmail,
          company: company?.trim(),
          error: zohoError instanceof Error ? zohoError.message : String(zohoError),
        },
      })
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
        const normalizedContacts = contacts.map((contact: any) => ({
          name: String(contact?.name || '').trim(),
          title: String(contact?.title || '').trim(),
          email: String(contact?.email || '').trim().toLowerCase(),
          phone: String(contact?.phone || '').trim(),
          isPrimary: Boolean(contact?.isPrimary),
          role: contact?.role,
        }))
        console.log('Contacts data:', JSON.stringify(normalizedContacts, null, 2))
        
        // Add contacts at organization level. This supports multi-org membership
        // for an existing user with the same email.
        const contactPromises = normalizedContacts.map(async (contact, index) => {
          console.log(`Processing contact ${index + 1}:`, {
            name: contact.name,
            email: contact.email,
            isPrimary: contact.isPrimary
          })
          
          // Skip if this contact is the same as the primary user we just created
          if (contact.email === newUser.email?.toLowerCase()) {
            // Keep primary user profile in sync with the submitted primary contact details.
            // This ensures primary phone/name are reflected in customer details.
            const [contactFirstName, ...contactLastNameParts] = contact.name.split(' ')
            const contactLastName = contactLastNameParts.join(' ').trim()
            await prisma.user.update({
              where: { id: Number(newUser.id) },
              data: {
                firstName: contactFirstName || first_name.trim(),
                lastName: contactLastName || last_name.trim(),
                phone: contact.phone || normalizedPrimaryPhone || null,
              },
            })
            return null
          }

          const addedContact = await addCustomerContact(parseInt(newUser.id), contact)
          if (!addedContact) return null

          return {
            id: addedContact.id,
            name: addedContact.name,
            email: addedContact.email,
            isPrimary: addedContact.isPrimary
          }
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
        email: normalizedEmail,
        expiresAt
      }
    })

    console.log('Verification token created:', verificationToken)

    // Send admin invitation email using email queue service
    const baseUrl = getAppBaseUrl()
    const verificationUrl = `${baseUrl}/auth/verify-email/${verificationToken}`
    
    try {
      const emailResult = await emailQueueService.queueEmail({
        recipientEmail: normalizedEmail,
        templateType: 'admin_invite',
        templateData: {
          customerEmail: normalizedEmail,
          customerName: `${first_name} ${last_name}`,
          companyName: company,
          verificationLink: verificationUrl
        },
        relatedEntityType: 'user',
        relatedEntityId: newUser.id,
        priority: 'high'
      })
      
      console.log('Admin invitation email queued:', emailResult)
      if (emailResult.success && !emailResult.skipped) {
        await prisma.customerNote.create({
          data: {
            customerId: parseInt(newUser.id),
            content: `Invitation email sent to ${normalizedEmail} for account setup.`,
            type: 'SYSTEM_UPDATE',
            authorName: 'System',
            activityType: 'email_sent',
            isInternal: true,
          }
        })
      }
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
      message: linkedExistingUser
        ? 'Customer organization created and existing user linked successfully.'
        : 'Customer created successfully! An invitation email has been sent to complete registration.',
      invitationSent: true,
      linkedExistingUser,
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