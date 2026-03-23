import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { 
  canManageOrganizationUsers,
  updateOrganizationUserRole,
  removeOrganizationUser,
  validateOrganizationAccess,
  getOrganizationInfo
} from '@/lib/organization'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const targetUserId = parseInt(params.id)
    if (isNaN(targetUserId)) {
      return NextResponse.json(
        { error: 'Invalid user ID in request' },
        { status: 400 }
      )
    }

    // Check if user can manage organization users
    const canManage = await canManageOrganizationUsers(userId)
    if (!canManage) {
      return NextResponse.json(
        { error: 'Insufficient permissions. Only organization owners and admins can update users.' },
        { status: 403 }
      )
    }

    // Validate that target user is in the same organization
    const hasAccess = await validateOrganizationAccess(userId, targetUserId)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'User not found in your organization' },
        { status: 404 }
      )
    }

    const data = await request.json()
    
    // Only allow updating organizationRole for now
    if (data.organizationRole) {
      if (!['OWNER', 'ADMIN', 'MEMBER'].includes(data.organizationRole)) {
        return NextResponse.json(
          { error: 'Invalid organization role' },
          { status: 400 }
        )
      }

      // Prevent users from changing their own role to prevent lockout
      if (userId === targetUserId) {
        return NextResponse.json(
          { error: 'Cannot change your own role' },
          { status: 400 }
        )
      }

      const success = await updateOrganizationUserRole(userId, targetUserId, data.organizationRole)
      if (!success) {
        return NextResponse.json(
          { error: 'Failed to update user role' },
          { status: 500 }
        )
      }

      const actorOrgInfo = await getOrganizationInfo(userId)
      if (!actorOrgInfo) {
        return NextResponse.json(
          { error: 'Organization not found' },
          { status: 404 }
        )
      }

      // Get updated user info
      const updatedUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
          lastLogin: true,
          isEmailVerified: true,
          organizationMemberships: {
            where: { organizationId: actorOrgInfo.organizationId },
            select: { role: true }
          }
        }
      })

      console.log(`User role updated: ${updatedUser?.email} to ${data.organizationRole} by ${user.email}`)

      return NextResponse.json({
        success: true,
        user: updatedUser ? {
          ...updatedUser,
          organizationRole: updatedUser.organizationMemberships?.[0]?.role || 'MEMBER'
        } : null,
        message: 'User role updated successfully'
      })
    }

    return NextResponse.json(
      { error: 'No valid fields to update' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Update organization user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const targetUserId = parseInt(params.id)
    if (isNaN(targetUserId)) {
      return NextResponse.json(
        { error: 'Invalid user ID in request' },
        { status: 400 }
      )
    }

    // Check if user can manage organization users
    const canManage = await canManageOrganizationUsers(userId)
    if (!canManage) {
      return NextResponse.json(
        { error: 'Insufficient permissions. Only organization owners and admins can remove users.' },
        { status: 403 }
      )
    }

    // Prevent users from removing themselves
    if (userId === targetUserId) {
      return NextResponse.json(
        { error: 'Cannot remove yourself from the organization' },
        { status: 400 }
      )
    }

    // Validate that target user is in the same organization
    const hasAccess = await validateOrganizationAccess(userId, targetUserId)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'User not found in your organization' },
        { status: 404 }
      )
    }

    // Get user info before removal for logging
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { email: true }
    })

    const success = await removeOrganizationUser(userId, targetUserId)
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to remove user from organization' },
        { status: 500 }
      )
    }

    console.log(`User removed from organization: ${targetUser?.email} by ${user.email}`)

    return NextResponse.json({
      success: true,
      message: 'User removed from organization successfully'
    })
  } catch (error) {
    console.error('Remove organization user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}