import { prisma } from './prisma'
import { OrganizationRole } from '@prisma/client'

export interface OrganizationInfo {
  organizationId: number
  organizationName: string
  organizationRole: OrganizationRole
  userIds: number[]
  totalUsers: number
}

export interface OrganizationUser {
  id: number
  email: string
  firstName: string
  lastName: string
  organizationRole: OrganizationRole
  createdAt: Date
  lastLogin?: Date
  isEmailVerified: boolean
}

/**
 * Get all user IDs that belong to the same organization as the given user
 * This is the core function for organization-scoped data access
 */
export async function getOrganizationUserIds(userId: number): Promise<number[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        parentUser: true, 
        organizationUsers: { select: { id: true } } 
      }
    })
    
    if (!user) {
      console.warn(`User ${userId} not found`)
      return [userId] // Fallback to just the user ID
    }
    
    // If user is organization owner (no parent)
    if (!user.parentUserId) {
      const userIds = [user.id, ...user.organizationUsers.map(u => u.id)]
      console.log(`Organization owner ${userId} has access to users: ${userIds}`)
      return userIds
    }
    
    // If user is organization member, get all users in the organization
    const parentUser = await prisma.user.findUnique({
      where: { id: user.parentUserId },
      include: { organizationUsers: { select: { id: true } } }
    })
    
    if (!parentUser) {
      console.warn(`Parent user ${user.parentUserId} not found for user ${userId}`)
      return [userId]
    }
    
    const userIds = [user.parentUserId, ...parentUser.organizationUsers.map(u => u.id)]
    console.log(`Organization member ${userId} has access to users: ${userIds}`)
    return userIds
  } catch (error) {
    console.error('Error getting organization user IDs:', error)
    return [userId] // Fallback to just the user ID
  }
}

/**
 * Get detailed organization information for a user
 */
export async function getOrganizationInfo(userId: number): Promise<OrganizationInfo | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        parentUser: {
          select: {
            id: true,
            organizationName: true,
            organizationUsers: {
              select: { id: true }
            }
          }
        },
        organizationUsers: { 
          select: { id: true } 
        } 
      }
    })
    
    if (!user) return null
    
    // If user is organization owner
    if (!user.parentUserId) {
      return {
        organizationId: user.id,
        organizationName: user.organizationName || `${user.firstName}'s Organization`,
        organizationRole: user.organizationRole,
        userIds: [user.id, ...user.organizationUsers.map(u => u.id)],
        totalUsers: 1 + user.organizationUsers.length
      }
    }
    
    // If user is organization member
    if (user.parentUser) {
      return {
        organizationId: user.parentUser.id,
        organizationName: user.organizationName || `Organization`,
        organizationRole: user.organizationRole,
        userIds: [user.parentUser.id, ...user.parentUser.organizationUsers.map(u => u.id)],
        totalUsers: 1 + user.parentUser.organizationUsers.length
      }
    }
    
    return null
  } catch (error) {
    console.error('Error getting organization info:', error)
    return null
  }
}

/**
 * Get all users in the same organization
 */
export async function getOrganizationUsers(userId: number): Promise<OrganizationUser[]> {
  try {
    const userIds = await getOrganizationUserIds(userId)
    
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        organizationRole: true,
        createdAt: true,
        lastLogin: true,
        isEmailVerified: true
      },
      orderBy: [
        { organizationRole: 'asc' }, // OWNER first, then ADMIN, then MEMBER
        { firstName: 'asc' }
      ]
    })
    
    return users
  } catch (error) {
    console.error('Error getting organization users:', error)
    return []
  }
}

/**
 * Check if a user has permission to perform an action based on their organization role
 */
export async function hasOrganizationPermission(
  userId: number, 
  requiredRoles: OrganizationRole[]
): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationRole: true }
    })
    
    if (!user) return false
    
    return requiredRoles.includes(user.organizationRole)
  } catch (error) {
    console.error('Error checking organization permission:', error)
    return false
  }
}

/**
 * Check if a user can manage organization users (create, update, delete)
 */
export async function canManageOrganizationUsers(userId: number): Promise<boolean> {
  return hasOrganizationPermission(userId, ['OWNER', 'ADMIN'])
}

/**
 * Check if a user can view organization data (quotes, orders, invoices)
 */
export async function canViewOrganizationData(userId: number): Promise<boolean> {
  return hasOrganizationPermission(userId, ['OWNER', 'ADMIN', 'MEMBER'])
}

/**
 * Get the organization owner ID for a given user
 */
export async function getOrganizationOwnerId(userId: number): Promise<number | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        id: true,
        parentUserId: true,
        organizationRole: true 
      }
    })
    
    if (!user) return null
    
    // If user is organization owner
    if (user.organizationRole === 'OWNER' && !user.parentUserId) {
      return user.id
    }
    
    // If user is organization member, return parent user ID
    return user.parentUserId
  } catch (error) {
    console.error('Error getting organization owner ID:', error)
    return null
  }
}

/**
 * Create a new organization user
 */
export async function createOrganizationUser(data: {
  parentUserId: number
  email: string
  firstName: string
  lastName: string
  organizationRole?: OrganizationRole
  organizationName: string
}): Promise<OrganizationUser | null> {
  try {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        company: data.organizationName,
        role: 'CUSTOMER', // Default role in the system
        organizationRole: data.organizationRole || 'MEMBER',
        organizationName: data.organizationName,
        parentUserId: data.parentUserId,
        isEmailVerified: false // Will need to verify email
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        organizationRole: true,
        createdAt: true,
        lastLogin: true,
        isEmailVerified: true
      }
    })
    
    console.log(`Created organization user: ${user.email} (ID: ${user.id})`)
    return user
  } catch (error) {
    console.error('Error creating organization user:', error)
    return null
  }
}

/**
 * Update organization user role
 */
export async function updateOrganizationUserRole(
  userId: number, 
  newRole: OrganizationRole
): Promise<boolean> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { organizationRole: newRole }
    })
    
    console.log(`Updated user ${userId} role to ${newRole}`)
    return true
  } catch (error) {
    console.error('Error updating organization user role:', error)
    return false
  }
}

/**
 * Remove user from organization (soft delete - set to inactive)
 */
export async function removeOrganizationUser(userId: number): Promise<boolean> {
  try {
    // Don't allow removing organization owners
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationRole: true, parentUserId: true }
    })
    
    if (!user) return false
    
    if (user.organizationRole === 'OWNER' && !user.parentUserId) {
      throw new Error('Cannot remove organization owner')
    }
    
    // For now, we'll set the user as inactive by clearing their parent relationship
    // In production, you might want to actually delete the user or use a status field
    await prisma.user.update({
      where: { id: userId },
      data: { 
        parentUserId: null,
        organizationRole: 'OWNER', // Reset to default
        organizationName: null
      }
    })
    
    console.log(`Removed user ${userId} from organization`)
    return true
  } catch (error) {
    console.error('Error removing organization user:', error)
    return false
  }
}

/**
 * Validate that a user belongs to the same organization as the context user
 */
export async function validateOrganizationAccess(
  contextUserId: number, 
  targetUserId: number
): Promise<boolean> {
  try {
    const organizationUserIds = await getOrganizationUserIds(contextUserId)
    return organizationUserIds.includes(targetUserId)
  } catch (error) {
    console.error('Error validating organization access:', error)
    return false
  }
}

/**
 * Get organization statistics
 */
export async function getOrganizationStats(userId: number): Promise<{
  totalUsers: number
  totalQuotes: number
  totalOrders: number
  totalInvoices: number
  organizationName: string
} | null> {
  try {
    const organizationUserIds = await getOrganizationUserIds(userId)
    const organizationInfo = await getOrganizationInfo(userId)
    
    if (!organizationInfo) return null
    
    const [totalQuotes, totalOrders, totalInvoices] = await Promise.all([
      prisma.quote.count({
        where: { userId: { in: organizationUserIds } }
      }),
      prisma.order.count({
        where: { userId: { in: organizationUserIds } }
      }),
      prisma.invoice.count({
        where: { userId: { in: organizationUserIds } }
      })
    ])
    
    return {
      totalUsers: organizationInfo.totalUsers,
      totalQuotes,
      totalOrders,
      totalInvoices,
      organizationName: organizationInfo.organizationName
    }
  } catch (error) {
    console.error('Error getting organization stats:', error)
    return null
  }
}