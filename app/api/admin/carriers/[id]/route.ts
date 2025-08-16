import { NextRequest, NextResponse } from 'next/server'
import { getCarrierById, updateCarrier, deleteCarrier } from '@/lib/admin/carriers'
import { requireAdmin } from '@/lib/middleware/auth'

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
    
    const carrier = await getCarrierById(carrierId)
    
    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      carrier
    })
  } catch (error) {
    console.error('Admin get carrier by ID error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // Validate email format if provided
    if (data.contact_email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(data.contact_email)) {
        return NextResponse.json(
          { error: 'Invalid email format' },
          { status: 400 }
        )
      }
    }
    
    // Validate status if provided
    if (data.status) {
      const validStatuses = ['active', 'inactive', 'pending', 'suspended']
      if (!validStatuses.includes(data.status)) {
        return NextResponse.json(
          { error: 'Invalid status. Must be: active, inactive, pending, or suspended' },
          { status: 400 }
        )
      }
    }
    
    const updatedCarrier = await updateCarrier(carrierId, data)
    
    if (!updatedCarrier) {
      return NextResponse.json(
        { error: 'Failed to update carrier or carrier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Carrier updated successfully',
      carrier: updatedCarrier
    })
  } catch (error) {
    console.error('Admin update carrier error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: carrierId } = await params
    const data = await request.json()
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    // For PATCH, we only update provided fields
    const updatedCarrier = await updateCarrier(carrierId, data)
    
    if (!updatedCarrier) {
      return NextResponse.json(
        { error: 'Failed to update carrier or carrier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Carrier updated successfully',
      carrier: updatedCarrier
    })
  } catch (error) {
    console.error('Admin patch carrier error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: carrierId } = await params
    
    if (!carrierId) {
      return NextResponse.json(
        { error: 'Carrier ID is required' },
        { status: 400 }
      )
    }
    
    const deleted = await deleteCarrier(carrierId)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete carrier or carrier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Carrier deleted successfully'
    })
  } catch (error) {
    console.error('Admin delete carrier error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}