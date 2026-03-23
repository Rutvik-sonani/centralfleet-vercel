import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { 
  getOrganizationUsers, 
  createOrganizationUser, 
  canManageOrganizationUsers,
  getOrganizationInfo,
  getOrganizationOwnerId
} from '@/lib/organization'

export async function GET(request: NextRequest) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    // Get organization users (all organization members can see other members)
    const organizationUsers = await getOrganizationUsers(userId)
    const organizationInfo = await getOrganizationInfo(userId)

    return NextResponse.json({
      success: true,
      users: organizationUsers,
      organization: organizationInfo
    })
  } catch (error) {
    console.error('Get organization users error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    // Check if user can manage organization users
    const canManage = await canManageOrganizationUsers(userId)
    if (!canManage) {
      return NextResponse.json(
        { error: 'Insufficient permissions. Only organization owners and admins can create users.' },
        { status: 403 }
      )
    }

    const data = await request.json()
    
    // Validate required fields
    const requiredFields = ['email', 'firstName', 'lastName']
    for (const field of requiredFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }

    // Get organization info
    const organizationInfo = await getOrganizationInfo(userId)
    if (!organizationInfo) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      )
    }

    // Create organization user
    const ownerUserId = await getOrganizationOwnerId(userId)
    if (!ownerUserId) {
      return NextResponse.json(
        { error: 'Organization owner not found' },
        { status: 404 }
      )
    }

    const newUser = await createOrganizationUser({
      parentUserId: ownerUserId,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      organizationRole: data.organizationRole || 'MEMBER',
      organizationName: organizationInfo.organizationName
    })

    if (!newUser) {
      return NextResponse.json(
        { error: 'Failed to create user. Email may already be in use.' },
        { status: 400 }
      )
    }

    console.log(`Organization user created: ${newUser.email} by ${user.email}`)

    return NextResponse.json({
      success: true,
      user: newUser,
      message: 'Organization user created successfully'
    })
  } catch (error: any) {
    console.error('Create organization user error:', error)
    
    // Handle specific Prisma errors
    if (error.code === 'P2002' && error.meta?.target?.includes('email')) {
      return NextResponse.json(
        { error: 'Email address is already registered' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}