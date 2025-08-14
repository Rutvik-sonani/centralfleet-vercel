import { NextRequest, NextResponse } from 'next/server'
import { getCarrierContact, updateCarrierContact, deleteCarrierContact } from '@/lib/admin/carrier-contacts'
import { requireAdmin } from '@/lib/middleware/auth'

// GET /api/admin/carriers/[id]/contacts/[contactId] - Get specific contact
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId, contactId } = await params
    
    if (!carrierId || !contactId) {
      return NextResponse.json(
        { error: 'Carrier ID and Contact ID are required' },
        { status: 400 }
      )
    }
    
    const contact = await getCarrierContact(carrierId, contactId)
    
    if (!contact) {
      return NextResponse.json(
        { error: 'Contact not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      contact
    })
  } catch (error) {
    console.error('Get carrier contact error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/carriers/[id]/contacts/[contactId] - Update specific contact
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId, contactId } = await params
    const data = await request.json()
    
    if (!carrierId || !contactId) {
      return NextResponse.json(
        { error: 'Carrier ID and Contact ID are required' },
        { status: 400 }
      )
    }
    
    // Validate email format if provided
    if (data.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(data.email)) {
        return NextResponse.json(
          { error: 'Invalid email format' },
          { status: 400 }
        )
      }
    }
    
    const updateData = {
      name: data.name,
      title: data.role || data.title,
      email: data.email,
      phone: data.phone,
      mobile: data.mobile || data.phone,
      type: data.isPrimary ? 'primary' : (data.type || 'secondary'),
      notes: data.notes
    }
    
    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData]
      }
    })
    
    const contact = await updateCarrierContact(carrierId, contactId, updateData)
    
    if (!contact) {
      return NextResponse.json(
        { error: 'Contact not found or update failed' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Contact updated successfully',
      contact
    })
  } catch (error) {
    console.error('Update carrier contact error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/carriers/[id]/contacts/[contactId] - Delete specific contact
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id: carrierId, contactId } = await params
    
    if (!carrierId || !contactId) {
      return NextResponse.json(
        { error: 'Carrier ID and Contact ID are required' },
        { status: 400 }
      )
    }
    
    const success = await deleteCarrierContact(carrierId, contactId)
    
    if (!success) {
      return NextResponse.json(
        { error: 'Contact not found or deletion failed' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Contact deleted successfully'
    })
  } catch (error) {
    console.error('Delete carrier contact error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}