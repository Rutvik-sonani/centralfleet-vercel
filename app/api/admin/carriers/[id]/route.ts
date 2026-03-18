import { NextRequest, NextResponse } from 'next/server'
import { getCarrierById, updateCarrier, deleteCarrier } from '@/lib/admin/carriers'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'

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
    
    // Get current carrier for comparison
    const currentCarrier = await prisma.carrier.findUnique({ where: { id: carrierId }, select: { id: true, status: true, deletedAt: true } })
    if (currentCarrier?.deletedAt) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }

    const updatedCarrier = await updateCarrier(carrierId, data)
    
    if (!updatedCarrier) {
      return NextResponse.json(
        { error: 'Failed to update carrier or carrier not found' },
        { status: 404 }
      )
    }

    // Create system notes for significant changes
    const notePromises = []
    if (data.status && currentCarrier && data.status !== currentCarrier.status) {
      notePromises.push(prisma.carrierNote.create({
        data: {
          carrierId,
          content: `Status changed from "${currentCarrier.status}" to "${data.status}"`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'status_change',
          oldValue: currentCarrier.status,
          newValue: data.status,
          isInternal: true
        }
      }))
    } else if (Object.keys(data).length > 0) {
      // General profile update note
      const changedFields = Object.keys(data).filter(k => k !== 'status').join(', ')
      if (changedFields) {
        notePromises.push(prisma.carrierNote.create({
          data: {
            carrierId,
            content: `Carrier profile updated (${changedFields})`,
            type: 'SYSTEM_UPDATE',
            authorName: 'System',
            activityType: 'profile_update',
            isInternal: true
          }
        }))
      }
    }
    if (notePromises.length > 0) await Promise.all(notePromises)
    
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

    // Get current carrier for comparison
    const currentCarrier = await prisma.carrier.findUnique({ where: { id: carrierId }, select: { id: true, status: true, deletedAt: true } })
    if (currentCarrier?.deletedAt) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }

    // For PATCH, we only update provided fields
    const updatedCarrier = await updateCarrier(carrierId, data)
    
    if (!updatedCarrier) {
      return NextResponse.json(
        { error: 'Failed to update carrier or carrier not found' },
        { status: 404 }
      )
    }

    // Create per-field system notes showing actual changes
    const notePromises: Promise<any>[] = []

    if (currentCarrier) {
      const fieldLabels: Record<string, string> = {
        name: 'Company Name',
        dot_number: 'DOT Number',
        mc_number: 'MC Number',
        business_type: 'Business Type',
        insurance_expiry: 'Insurance Expiry',
        rate_per_mile: 'Rate Per Mile',
        address: 'Address',
        equipment_types: 'Equipment Types',
        coverage_areas: 'Coverage Areas',
        contact_email: 'Contact Email',
        contact_phone: 'Contact Phone',
        status: 'Status',
      }

      const fieldMap: Record<string, string> = {
        name: 'name',
        dot_number: 'dotNumber',
        mc_number: 'mcNumber',
        business_type: 'businessType',
        insurance_expiry: 'insuranceExpiry',
        rate_per_mile: 'ratePerMile',
        address: 'address',
        equipment_types: 'equipmentTypes',
        coverage_areas: 'coverageAreas',
        contact_email: 'contactEmail',
        contact_phone: 'contactPhone',
        status: 'status',
      }

      const formatValue = (val: any): string => {
        if (val === null || val === undefined || val === '') return '(empty)'
        if (Array.isArray(val)) return val.length === 0 ? '(none)' : val.join(', ')
        return String(val)
      }

      for (const [key, label] of Object.entries(fieldLabels)) {
        if (!(key in data)) continue
        const modelKey = fieldMap[key]
        if (!modelKey) continue
        const oldVal = formatValue((currentCarrier as any)[modelKey])
        const newVal = formatValue(data[key])
        if (oldVal !== newVal) {
          notePromises.push(prisma.carrierNote.create({
            data: {
              carrierId,
              content: `${label} changed from "${oldVal}" to "${newVal}"`,
              type: 'SYSTEM_UPDATE',
              authorName: 'System',
              activityType: key === 'status' ? 'status_change' : 'profile_update',
              oldValue: oldVal,
              newValue: newVal,
              isInternal: true
            }
          }))
        }
      }
    }

    if (notePromises.length > 0) await Promise.all(notePromises)
    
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
    
    const { user } = await getAuth()
    const userId = user?.id ? parseInt(String(user.id), 10) : undefined
    const deleted = await deleteCarrier(carrierId, Number.isNaN(userId as number) ? undefined : (userId as number))
    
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