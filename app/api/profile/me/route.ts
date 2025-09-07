import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { defaultNotificationPreferences } from '@/lib/types/notification-preferences'

export async function GET(request: NextRequest) {
  try {
    console.log('Profile API: Getting user profile...')
    
    // Get authenticated user using proper auth system
    const { user } = await getAuth()
    console.log('Profile API: Auth result:', user ? { id: user.id, email: user.email } : 'No user')

    if (!user) {
      console.log('Profile API: Authentication failed - no user')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user addresses using Prisma
    const addresses = await prisma.address.findMany({
      where: { userId: parseInt(user.id) },
      select: {
        id: true,
        name: true,
        address: true,
        isMain: true,
        isPersonal: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true
      },
      orderBy: [
        { isMain: 'desc' },
        { isPersonal: 'desc' },
        { createdAt: 'asc' }
      ]
    })

    console.log('Profile API: User found successfully with', addresses.length, 'addresses')
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        address: user.address,
        company: user.company,
        customerType: user.customerType,
        taxId: user.contactPerson, // Return taxId from contactPerson field
        role: user.role,
        organizationRole: user.organizationRole, // Add organization role
        organizationId: user.organizationId, // Add organization ID
        organizationName: user.organizationName, // Add organization name
        billingAddress: user.billingAddress, // Include billing address
        notificationPreferences: user.notificationPreferences || defaultNotificationPreferences,
        created_at: user.created_at,
        updated_at: user.updated_at,
        addresses: addresses
      }
    })

  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}