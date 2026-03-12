import { NextRequest, NextResponse } from 'next/server'
import { getCustomerContacts, addCustomerContact, updateCustomerContact } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'
import { emailQueueService } from '@/lib/services/email-queue-service'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const customerId = parseInt(params.id)
    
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
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const customerId = parseInt(params.id)
    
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
      contact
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
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const customerId = parseInt(params.id)
    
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

    // Get current contact for comparison
    const currentContact = await prisma.customerContact.findUnique({
      where: { id: parseInt(contactId) }
    })

    const contact = await updateCustomerContact(parseInt(contactId), contactData)
    
    if (!contact || !currentContact) {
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
      const oldVal = formatValue((currentContact as any)[key])
      const newVal = formatValue(contactData[key])
      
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
      contact
    })

  } catch (error) {
    console.error('Error updating customer contact:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}