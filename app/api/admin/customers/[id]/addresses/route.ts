import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/customers/[id]/addresses - Get customer addresses
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Get customer addresses
    const addresses = await prisma.address.findMany({
      where: { userId: customerId },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        isPersonal: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: [
        { isMain: 'desc' },
        { isPersonal: 'desc' },
        { createdAt: 'asc' }
      ]
    })

    return NextResponse.json({
      success: true,
      addresses: addresses.map(addr => ({
        id: addr.id.toString(),
        label: addr.name,
        address: addr.address,
        isMain: addr.isMain,
        placeDetails: addr.placeDetails
      }))
    })

  } catch (error) {
    console.error('Error fetching customer addresses:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/admin/customers/[id]/addresses - Add customer address
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const addressData = await request.json()
    
    // Validate required fields
    if (!addressData.label?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address label is required' },
        { status: 400 }
      )
    }

    if (!addressData.address?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address is required' },
        { status: 400 }
      )
    }

    // If setting as main address, unset other main addresses
    if (addressData.isMain) {
      await prisma.address.updateMany({
        where: { 
          userId: customerId,
          isMain: true 
        },
        data: { isMain: false }
      })
    }

    // Create new address
    const newAddress = await prisma.address.create({
      data: {
        userId: customerId,
        name: addressData.label.trim(),
        address: addressData.address.trim(),
        isMain: addressData.isMain || false,
        isPersonal: false, // Admin-created addresses are not personal
        contactPerson: addressData.contactPerson || null,
        contactPhone: addressData.contactPhone || null,
        placeDetails: addressData.placeDetails || null
      },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        isPersonal: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true,
        createdAt: true,
        updatedAt: true
      }
    })

    // Create system note
    await prisma.customerNote.create({
      data: {
        customerId,
        content: `New address added: ${newAddress.name} (${newAddress.address})`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'profile_update',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      address: {
        id: newAddress.id.toString(),
        label: newAddress.name,
        address: newAddress.address,
        isMain: newAddress.isMain,
        placeDetails: newAddress.placeDetails
      }
    })

  } catch (error) {
    console.error('Error adding customer address:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/customers/[id]/addresses - Update customer address
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const { addressId, ...addressData } = body
    
    // Validate required fields
    if (!addressId) {
      return NextResponse.json(
        { success: false, error: 'Address ID is required' },
        { status: 400 }
      )
    }

    if (!addressData.label?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address label is required' },
        { status: 400 }
      )
    }

    if (!addressData.address?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Address is required' },
        { status: 400 }
      )
    }

    // If setting as main address, unset other main addresses
    if (addressData.isMain) {
      await prisma.address.updateMany({
        where: { 
          userId: customerId,
          isMain: true,
          id: { not: addressId }
        },
        data: { isMain: false }
      })
    }

    // Get current address for comparison
    const currentAddress = await prisma.address.findUnique({
      where: { id: addressId }
    })

    // Update address
    const updatedAddress = await prisma.address.update({
      where: { 
        id: addressId,
        userId: customerId 
      },
      data: {
        name: addressData.label.trim(),
        address: addressData.address.trim(),
        isMain: addressData.isMain || false,
        contactPerson: addressData.contactPerson || null,
        contactPhone: addressData.contactPhone || null,
        placeDetails: addressData.placeDetails || null
      },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        isPersonal: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true,
        createdAt: true,
        updatedAt: true
      }
    })

    // Create per-field system notes
    if (currentAddress) {
      const fieldLabels: Record<string, string> = {
        name: 'Label',
        address: 'Address',
        isMain: 'Main Address',
        contactPerson: 'Contact Person',
        contactPhone: 'Contact Phone'
      }

      const formatValue = (val: any): string => {
        if (val === null || val === undefined || val === '') return '(empty)'
        return String(val)
      }

      const updates: any = {
        name: addressData.label.trim(),
        address: addressData.address.trim(),
        isMain: addressData.isMain || false,
        contactPerson: addressData.contactPerson || null,
        contactPhone: addressData.contactPhone || null
      }

      const notePromises = []
      for (const [key, label] of Object.entries(fieldLabels)) {
        const oldVal = formatValue((currentAddress as any)[key])
        const newVal = formatValue(updates[key])
        
        if (oldVal !== newVal) {
          notePromises.push(prisma.customerNote.create({
            data: {
              customerId,
              content: `Address "${updatedAddress.name}" updated: ${label} changed from "${oldVal}" to "${newVal}"`,
              type: 'SYSTEM_UPDATE',
              authorName: 'System',
              activityType: 'profile_update',
              oldValue: oldVal,
              newValue: newVal,
              isInternal: true
            }
          }))
        }
      }
      await Promise.all(notePromises)
    }

    return NextResponse.json({
      success: true,
      address: {
        id: updatedAddress.id.toString(),
        label: updatedAddress.name,
        address: updatedAddress.address,
        isMain: updatedAddress.isMain,
        placeDetails: updatedAddress.placeDetails
      }
    })

  } catch (error) {
    console.error('Error updating customer address:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/customers/[id]/addresses - Delete customer address
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { searchParams } = new URL(request.url)
    const addressId = searchParams.get('addressId')
    
    if (!addressId) {
      return NextResponse.json(
        { success: false, error: 'Address ID is required' },
        { status: 400 }
      )
    }

    // Find address for name in note
    const address = await prisma.address.findUnique({
      where: { id: addressId }
    })

    // Delete address
    await prisma.address.delete({
      where: { 
        id: addressId,
        userId: customerId 
      }
    })

    // Create system note
    if (address) {
      await prisma.customerNote.create({
        data: {
          customerId,
          content: `Address deleted: ${address.name} (${address.address})`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'profile_update',
          isInternal: true
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Address deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting customer address:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}