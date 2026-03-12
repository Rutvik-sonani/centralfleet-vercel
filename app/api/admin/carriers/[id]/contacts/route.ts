import { NextRequest, NextResponse } from 'next/server'
import { getCarrierContacts, addCarrierContact } from '@/lib/admin/carrier-contacts'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/carriers/[id]/contacts - Get all contacts for a carrier
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    const contacts = await getCarrierContacts(carrierId)
    
    return NextResponse.json({
      success: true,
      contacts,
      total: contacts.length
    })
  } catch (error) {
    console.error('Get carrier contacts error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/admin/carriers/[id]/contacts - Add new contact to carrier
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Validate required fields
    const requiredFields = ['name', 'email']
    const missingFields = requiredFields.filter(field => !data[field])
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          missing_fields: missingFields
        },
        { status: 400 }
      )
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }
    
    const contactData = {
      carrierId,
      name: data.name,
      title: data.role || data.title || 'Contact',
      email: data.email,
      phone: data.phone || '',
      mobile: data.mobile || data.phone || '',
      type: data.isPrimary ? 'primary' : 'secondary',
      notes: data.notes || ''
    }
    
    const contact = await addCarrierContact(contactData)
    
    if (!contact) {
      return NextResponse.json(
        { error: 'Failed to create contact' },
        { status: 500 }
      )
    }
    
    // System note: contact added
    await prisma.carrierNote.create({
      data: {
        carrierId,
        content: `New contact added: ${contact.name} (${contact.email})`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'contact_added',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Contact added successfully',
      contact
    }, { status: 201 })
  } catch (error) {
    console.error('Add carrier contact error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}