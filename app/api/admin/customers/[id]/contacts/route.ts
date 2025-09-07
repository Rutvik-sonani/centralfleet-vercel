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

    const contact = await updateCustomerContact(parseInt(contactId), contactData)
    
    if (!contact) {
      return NextResponse.json(
        { success: false, error: 'Failed to update contact' },
        { status: 500 }
      )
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