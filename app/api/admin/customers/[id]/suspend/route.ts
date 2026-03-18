import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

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

    const body = await request.json()
    const { reason } = body

    if (!reason || !reason.trim()) {
      return NextResponse.json(
        { success: false, error: 'Suspension reason is required' },
        { status: 400 }
      )
    }

    // Find the customer and all their organization users
    const customer = await prisma.user.findFirst({
      where: { id: customerId, deletedAt: null },
      include: {
        organizationUsers: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            portalStatus: true
          }
        }
      }
    })

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      )
    }

    // Don't allow suspending admin users
    if (customer.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot suspend admin users' },
        { status: 403 }
      )
    }

    // Get all user IDs to suspend (main customer + organization users)
    const allUserIds = [customerId, ...customer.organizationUsers.map(user => user.id)]

    // Update the main customer status to suspended
    await prisma.user.update({
      where: { id: customerId },
      data: {
        status: 'SUSPENDED',
        portalStatus: 'SUSPENDED',
        updatedAt: new Date()
      }
    })

    // Deactivate all organization users
    const deactivatedUsers = await prisma.user.updateMany({
      where: {
        id: { in: customer.organizationUsers.map(user => user.id) }
      },
      data: {
        portalStatus: 'SUSPENDED',
        updatedAt: new Date()
      }
    })

    // Log the suspension for audit purposes
    console.log(`Organization suspended: Customer ${customer.email} (ID: ${customerId}) and ${deactivatedUsers.count} organization users at ${new Date().toISOString()}. Reason: ${reason}`)

    // Create system note
    await prisma.customerNote.create({
      data: {
        customerId,
        content: `Customer organization suspended: ${reason}`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'status_change',
        oldValue: 'ACTIVE',
        newValue: 'SUSPENDED',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      message: `Organization suspended successfully. ${deactivatedUsers.count + 1} users deactivated.`,
      details: {
        mainCustomer: {
          id: customer.id,
          email: customer.email,
          name: `${customer.firstName} ${customer.lastName}`
        },
        deactivatedUsers: deactivatedUsers.count,
        totalUsers: deactivatedUsers.count + 1,
        reason: reason
      }
    })

  } catch (error) {
    console.error('Error suspending organization:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
