import { NextRequest, NextResponse } from 'next/server'
import { getCustomerContacts, addCustomerContact, updateCustomerContact } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const contacts = await getCustomerContacts(customerId)

    return NextResponse.json({
      success: true,
      contacts
    })

  } catch (error) {
    console.error('Error fetching customer contacts:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const contactData = await request.json()
    
    // Validate required fields
    if (!contactData.name?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Contact name is required' },
        { status: 400 }
      )
    }

    if (!contactData.email?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Contact email is required' },
        { status: 400 }
      )
    }

    // Normalize email and detect if this contact already exists as a user.
    const normalizedEmail = String(contactData.email).trim().toLowerCase()
    contactData.email = normalizedEmail

    // Prevent duplicate contacts within the same customer organization (case-insensitive).
    // This also covers primary user email and already-linked member emails.
    const organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: customerId },
      select: {
        primaryUser: { select: { email: true } },
        memberships: {
          select: {
            user: { select: { email: true } }
          }
        }
      }
    })

    const orgEmails = new Set<string>(
      [
        organization?.primaryUser?.email,
        ...(organization?.memberships?.map((m: any) => m?.user?.email) || []),
      ]
        .filter(Boolean)
        .map((email: string) => email.trim().toLowerCase())
    )

    if (orgEmails.has(normalizedEmail)) {
      return NextResponse.json(
        {
          success: false,
          error: `A contact with email "${normalizedEmail}" already exists for this Organization`
        },
        { status: 409 }
      )
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true }
    })

    const contact = await addCustomerContact(customerId, contactData)
    
    if (!contact) {
      return NextResponse.json(
        { success: false, error: 'Failed to add contact' },
        { status: 500 }
      )
    }

    // Send email notification for new contact creation
    try {
      // Get customer information for email
      const customer = await prisma.user.findUnique({
        where: { id: customerId },
        select: {
          firstName: true,
          lastName: true,
          company: true,
          email: true
        }
      })

      if (customer) {
        const customerName = customer.company || `${customer.firstName} ${customer.lastName}`
        
        // Get admin users to notify (you can customize this logic)
        const adminUsers = await prisma.user.findMany({
          where: { 
            role: 'ADMIN'
          },
          select: {
            email: true,
            firstName: true,
            lastName: true
          }
        })

        // Send email to each admin user
        for (const admin of adminUsers) {
          try {
            const emailResult = await emailQueueService.queueEmail({
              recipientEmail: admin.email.toLowerCase(),
              templateType: 'contact_added',
              templateData: {
                adminName: admin.firstName,
                customerName: customerName,
                customerId: customerId.toString(),
                contactName: contact.name,
                contactEmail: contact.email,
                contactPhone: contact.phone,
                contactRole: contact.role
              },
              relatedEntityType: 'contact',
              relatedEntityId: contact.id.toString(),
              priority: 'normal'
            })

            console.log(`Contact creation email queued for admin ${admin.email}:`, emailResult)
          } catch (emailError) {
            console.error(`Failed to queue contact creation email for admin ${admin.email}:`, emailError)
          }
        }
      }
    } catch (emailError) {
      // Don't fail the contact creation if email fails
      console.error('Failed to send contact creation notification emails:', emailError)
    }

    // System note: contact added
    await prisma.customerNote.create({
      data: {
        customerId,
        content: `New contact added: ${contact.name} (${contactData.email})`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'contact_added',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      contact,
      shouldSendSetupLink: !existingUser
    })

  } catch (error) {
    console.error('Error adding customer contact:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const customerId = parseInt(id)
    
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid customer ID' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { contactId, ...contactData } = body
    
    // Validate required fields
    if (!contactId) {
      return NextResponse.json(
        { success: false, error: 'Contact ID is required' },
        { status: 400 }
      )
    }

    if (!contactData.name?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Contact name is required' },
        { status: 400 }
      )
    }

    if (!contactData.email?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Contact email is required' },
        { status: 400 }
      )
    }

    // Normalize email for consistency/uniqueness checks
    contactData.email = String(contactData.email).trim().toLowerCase()

    // Support both organization-user IDs ("123") and primary-contact IDs ("customer-123")
    const normalizedContactId = (() => {
      if (typeof contactId === 'string' && contactId.startsWith('customer-')) {
        return parseInt(contactId.replace('customer-', ''))
      }
      return parseInt(String(contactId))
    })()

    if (isNaN(normalizedContactId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid contact ID format' },
        { status: 400 }
      )
    }

    // Get current user values for comparison notes
    const currentContact = await prisma.user.findUnique({
      where: { id: normalizedContactId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        notificationPreferences: true
      }
    })

    if (!currentContact) {
      return NextResponse.json(
        { success: false, error: 'Contact not found' },
        { status: 404 }
      )
    }

    const currentEmail = currentContact.email.trim().toLowerCase()
    const emailUnchanged = currentEmail === contactData.email
    const requestedEmail = contactData.email

    if (emailUnchanged) {
      contactData.email = currentContact.email
    } else {
      const existingUserWithEmail = await prisma.user.findFirst({
        where: {
          id: { not: normalizedContactId },
          email: { equals: requestedEmail, mode: 'insensitive' },
        },
        select: {
          id: true,
          email: true,
        },
      })

      // Another user still owns this email. Free it so this contact can use it.
      if (existingUserWithEmail) {
        await prisma.user.update({
          where: { id: existingUserWithEmail.id },
          data: {
            email: `moved+${existingUserWithEmail.id}+${existingUserWithEmail.email}`.slice(0, 255),
          },
        })
      }

      contactData.email = requestedEmail
    }

    let contact = await updateCustomerContact(normalizedContactId, contactData, customerId)

    if (!contact) {
      return NextResponse.json(
        { success: false, error: 'Failed to update contact' },
        { status: 500 }
      )
    }

    // Create per-field system notes
    const fieldLabels: Record<string, string> = {
      name: 'Name',
      email: 'Email',
      phone: 'Phone',
      role: 'Role'
    }

    const formatValue = (val: any): string => {
      if (val === null || val === undefined || val === '') return '(empty)'
      return String(val)
    }

    const notePromises = []
    for (const [key, label] of Object.entries(fieldLabels)) {
      if (!(key in contactData)) continue
      let oldVal = ''
      let newVal = ''

      if (key === 'name') {
        oldVal = formatValue(`${currentContact.firstName || ''} ${currentContact.lastName || ''}`.trim())
        newVal = formatValue(contactData.name)
      } else if (key === 'role') {
        const pref = (currentContact.notificationPreferences || {}) as any
        oldVal = formatValue(pref.contactRole)
        newVal = formatValue(contactData.role)
      } else if (key === 'email') {
        oldVal = formatValue(currentContact.email)
        newVal = formatValue(contactData.email)
      } else if (key === 'phone') {
        oldVal = formatValue(currentContact.phone)
        newVal = formatValue(contactData.phone)
      }
      
      if (oldVal !== newVal) {
        notePromises.push(prisma.customerNote.create({
          data: {
            customerId,
            content: `Contact "${contact.name}" updated: ${label} changed from "${oldVal}" to "${newVal}"`,
            type: 'SYSTEM_UPDATE',
            authorName: 'System',
            activityType: 'contact_updated',
            oldValue: oldVal,
            newValue: newVal,
            isInternal: true
          }
        }))
      }
    }

    if (notePromises.length > 0) {
      await Promise.all(notePromises)
    } else {
      // Fallback if no specific fields changed but update was called
      await prisma.customerNote.create({
        data: {
          customerId,
          content: `Contact updated: ${contact.name}`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'contact_updated',
          isInternal: true
        }
      })
    }

    return NextResponse.json({
      success: true,
      contact,
    })

  } catch (error) {
    console.error('Error updating customer contact:', error)
    // Prisma unique constraint fallback (email conflict)
    if ((error as any)?.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Could not change email because it is already in use. Try saving again to update the other fields.' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}