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

    // Don't allow activating admin users
    if (customer.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot activate admin users' },
        { status: 403 }
      )
    }

    // Get all user IDs to activate (main customer + organization users)
    const allUserIds = [customerId, ...customer.organizationUsers.map(user => user.id)]

    // Update the main customer status to active
    await prisma.user.update({
      where: { id: customerId },
      data: {
        status: 'ACTIVE',
        portalStatus: 'ACTIVE',
        updatedAt: new Date()
      }
    })

    // Activate all organization users
    const activatedUsers = await prisma.user.updateMany({
      where: {
        id: { in: customer.organizationUsers.map(user => user.id) }
      },
      data: {
        portalStatus: 'ACTIVE',
        updatedAt: new Date()
      }
    })

    // Log the activation for audit purposes
    console.log(`Organization activated: Customer ${customer.email} (ID: ${customerId}) and ${activatedUsers.count} organization users at ${new Date().toISOString()}`)

    // Create system note
    await prisma.customerNote.create({
      data: {
        customerId,
        content: `Customer organization activated (${activatedUsers.count + 1} users)`,
        type: 'SYSTEM_UPDATE',
        authorName: 'System',
        activityType: 'status_change',
        oldValue: 'INACTIVE',
        newValue: 'ACTIVE',
        isInternal: true
      }
    })

    return NextResponse.json({
      success: true,
      message: `Organization activated successfully. ${activatedUsers.count + 1} users activated.`,
      details: {
        mainCustomer: {
          id: customer.id,
          email: customer.email,
          name: `${customer.firstName} ${customer.lastName}`
        },
        activatedUsers: activatedUsers.count,
        totalUsers: activatedUsers.count + 1
      }
    })

  } catch (error) {
    console.error('Error activating organization:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
