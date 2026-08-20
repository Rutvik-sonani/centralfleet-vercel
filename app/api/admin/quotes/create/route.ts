import { NextRequest, NextResponse } from 'next/server'
import { createQuote } from '@/lib/quotes'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notifyAdminInquiryWebhook } from '@/lib/services/inquiry-webhook-service'

export async function POST(request: NextRequest) {
  try {
    console.log('Admin API: Quote creation request received')
    const data = await request.json()
    console.log('Admin API: Request data:', JSON.stringify(data, null, 2))

    // Get authenticated admin user
    console.log('Admin API: Getting authentication...')
    const { user } = await getAuth()
    console.log('Admin API: Auth result:', user ? { id: user.id, email: user.email, role: user.role } : 'No user')

    if (!user) {
      console.log('Admin API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (user.role !== 'ADMIN') {
      console.log('Admin API: Access denied - user is not admin')
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Validate that selected_user_id is provided
    if (!data.selected_user_id) {
      return NextResponse.json(
        { error: 'selected_user_id is required for admin quote creation' },
        { status: 400 }
      )
    }

    const selectedUserId = parseInt(data.selected_user_id)
    if (isNaN(selectedUserId)) {
      return NextResponse.json(
        { error: 'Invalid selected_user_id' },
        { status: 400 }
      )
    }
    console.log('Admin API: Creating quote for user ID:', selectedUserId)

    const requestedOrgId = parseInt(String(data.organization_id ?? ''), 10)
    let organizationId: number | undefined = undefined

    if (!Number.isNaN(requestedOrgId) && requestedOrgId > 0) {
      const orgMember = await (prisma as any).organizationMembership.findFirst({
        where: { organizationId: requestedOrgId, userId: selectedUserId },
        select: { organizationId: true },
      })
      if (orgMember?.organizationId) {
        organizationId = orgMember.organizationId
      } else {
        const ownedOrg = await (prisma as any).organization.findFirst({
          where: { id: requestedOrgId, primaryUserId: selectedUserId },
          select: { id: true },
        })
        if (ownedOrg?.id) {
          organizationId = ownedOrg.id
        }
      }
    }

    if (!organizationId) {
      const primaryOrg = await (prisma as any).organization.findFirst({
        where: { primaryUserId: selectedUserId },
        select: { id: true }
      })
      if (primaryOrg?.id) {
        organizationId = primaryOrg.id
      } else {
        const membership = await (prisma as any).organizationMembership.findFirst({
          where: { userId: selectedUserId },
          select: { organizationId: true }
        })
        if (membership?.organizationId) {
          organizationId = membership.organizationId
        }
      }
    }

    // Normalize and validate data
    const normalizedData = { ...data }
    
    // Remove admin-specific fields from the quote data
    delete normalizedData.selected_user_id
    delete normalizedData.organization_id
    
    // Fix pickup state and zip if they're in wrong format
    if (normalizedData.pickup_state && normalizedData.pickup_state.includes(' ')) {
      const parts = normalizedData.pickup_state.split(' ')
      normalizedData.pickup_state = parts[0] // Take first part as state
      if (parts.length > 1 && normalizedData.pickup_zip === 'USA') {
        normalizedData.pickup_zip = parts[1] // Take second part as zip
      }
    }
    
    // Fix delivery zip if it's "USA"
    if (normalizedData.delivery_zip === 'USA') {
      normalizedData.delivery_zip = '' // Clear invalid zip
    }
    
    // Fix pickup zip if it's "USA"
    if (normalizedData.pickup_zip === 'USA') {
      normalizedData.pickup_zip = '' // Clear invalid zip
    }
    
    // Validate required fields
    const requiredFields = [
      'pickup_address', 'pickup_city',
      'delivery_address', 'delivery_city', 'vehicles'
    ]
    
    for (const field of requiredFields) {
      if (!normalizedData[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }
    
    // Validate vehicles array
    if (!Array.isArray(normalizedData.vehicles) || normalizedData.vehicles.length === 0) {
      return NextResponse.json(
        { error: 'At least one vehicle is required' },
        { status: 400 }
      )
    }
    
    // Validate each vehicle
    for (const vehicle of normalizedData.vehicles) {
      if (!vehicle.year || !vehicle.make || !vehicle.model || !vehicle.type) {
        return NextResponse.json(
          { error: 'Vehicle year, make, model, and type are required' },
          { status: 400 }
        )
      }
    }
    
    console.log('Admin API: Creating quote with normalized data for user:', selectedUserId)
    console.log('Admin API: Quote data:', JSON.stringify({ ...normalizedData, user_id: selectedUserId, organization_id: organizationId }, null, 2))
    
    const quote = await createQuote({ ...normalizedData, user_id: selectedUserId, organization_id: organizationId })
    
    if (!quote) {
      console.error('Admin API: Quote creation returned null')
      return NextResponse.json(
        { error: 'Failed to create quote - database operation failed' },
        { status: 500 }
      )
    }
    
    console.log('Admin API: Quote created successfully:', quote.quote_id, 'for user:', selectedUserId)

    notifyAdminInquiryWebhook({
      customerUserId: selectedUserId,
      organizationId,
      quote,
      requestData: { ...normalizedData, user_id: selectedUserId, organization_id: organizationId },
    })
    
    return NextResponse.json({
      success: true,
      quote,
      message: `Quote created successfully for user ID ${selectedUserId}`
    })
  } catch (error) {
    console.error('Admin create quote error:', error)
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` },
      { status: 500 }
    )
  }
}