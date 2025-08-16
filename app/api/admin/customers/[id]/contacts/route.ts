import { NextRequest, NextResponse } from 'next/server'
import { getCustomerContacts, addCustomerContact } from '@/lib/admin/customers'
import { requireAdmin } from '@/lib/middleware/auth'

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