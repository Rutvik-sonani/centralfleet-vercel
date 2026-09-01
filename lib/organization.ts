import { prisma } from './prisma'
import { CustomerStatus, OrganizationRole, PortalStatus } from '@prisma/client'

const ORG_NAME_MAX_LEN = 255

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
  lastLogin?: Date | null
  isEmailVerified: boolean
}

/**
 * Ensure a customer has a primary Organization (by primaryUserId) and an ACTIVE OWNER membership.
 * Idempotent: safe for register-invite, anonymous quote signup, and set-password backfill.
 */
export async function ensurePrimaryCustomerOrganization(
  userId: number,
  organizationDisplayName: string
): Promise<{ organizationId: number } | null> {
  try {
    const name =
      organizationDisplayName.trim().slice(0, ORG_NAME_MAX_LEN) || 'Organization'

    let organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: userId },
      select: { id: true },
    })

    if (!organization) {
      organization = await (prisma as any).organization.create({
        data: {
          name,
          primaryUserId: userId,
        },
        select: { id: true },
      })
    }

    await (prisma as any).organizationMembership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId,
        },
      },
      update: {
        role: OrganizationRole.OWNER,
        portalStatus: PortalStatus.ACTIVE,
      },
      create: {
        organizationId: organization.id,
        userId,
        role: OrganizationRole.OWNER,
        portalStatus: PortalStatus.ACTIVE,
      },
    })

    return { organizationId: organization.id }
  } catch (error) {
    console.error('ensurePrimaryCustomerOrganization failed:', error)
    return null
  }
}

export interface SignupOrganizationProvisionResult {
  organizationId: number
  organizationRole: OrganizationRole
  joinedExisting: boolean
}

/**
 * Resolve an organization by company name (Organization.name, then legacy User.company links).
 */
export async function findOrganizationByCompanyName(
  companyName: string
): Promise<{ id: number; name: string } | null> {
  const normalized = companyName.trim()
  if (!normalized) return null

  const byOrgName = await (prisma as any).organization.findFirst({
    where: {
      name: { equals: normalized, mode: 'insensitive' },
      status: 'ACTIVE',
    },
    select: { id: true, name: true },
  })
  if (byOrgName) return byOrgName

  const peerUser = await prisma.user.findFirst({
    where: { company: { equals: normalized, mode: 'insensitive' } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  })
  if (!peerUser) return null

  const ownedOrg = await (prisma as any).organization.findFirst({
    where: { primaryUserId: peerUser.id },
    select: { id: true, name: true },
  })
  if (ownedOrg) return ownedOrg

  const membership = await (prisma as any).organizationMembership.findFirst({
    where: {
      portalStatus: 'ACTIVE',
      user: { company: { equals: normalized, mode: 'insensitive' } },
    },
    select: {
      organization: { select: { id: true, name: true } },
    },
  })
  return membership?.organization ?? null
}

/**
 * Set which organization is active in the portal for multi-org users.
 */
export async function setUserActiveOrganization(
  userId: number,
  organizationId: number
): Promise<void> {
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { notificationPreferences: true },
  })

  const nextPrefs = {
    ...((currentUser?.notificationPreferences || {}) as Record<string, unknown>),
    activeOrganizationId: String(organizationId),
  }

  await prisma.user.update({
    where: { id: userId },
    data: { notificationPreferences: nextPrefs as any },
  })
}

/**
 * Signup: join existing company org as MEMBER, or create org + OWNER membership.
 * Does not remove other organization memberships (multi-org).
 */
export async function provisionSignupOrganizationMembership(
  userId: number,
  companyName: string,
  options?: { setAsActiveOrganization?: boolean }
): Promise<SignupOrganizationProvisionResult | null> {
  try {
    const name = companyName.trim().slice(0, ORG_NAME_MAX_LEN) || 'Organization'
    const setAsActive = options?.setAsActiveOrganization !== false

    await prisma.user.update({
      where: { id: userId },
      data: { company: name },
    })

    const existingOrg = await findOrganizationByCompanyName(name)

    if (existingOrg) {
      const prior = await (prisma as any).organizationMembership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: existingOrg.id,
            userId,
          },
        },
        select: { role: true },
      })

      const role =
        prior?.role === OrganizationRole.OWNER ? OrganizationRole.OWNER : OrganizationRole.MEMBER

      await (prisma as any).organizationMembership.upsert({
        where: {
          organizationId_userId: {
            organizationId: existingOrg.id,
            userId,
          },
        },
        update: {
          role,
          portalStatus: PortalStatus.ACTIVE,
        },
        create: {
          organizationId: existingOrg.id,
          userId,
          role: OrganizationRole.MEMBER,
          portalStatus: PortalStatus.ACTIVE,
        },
      })

      if (setAsActive) {
        await setUserActiveOrganization(userId, existingOrg.id)
      }

      return {
        organizationId: existingOrg.id,
        organizationRole: role,
        joinedExisting: true,
      }
    }

    const organization = await (prisma as any).organization.create({
      data: {
        name,
        primaryUserId: userId,
      },
      select: { id: true },
    })

    await (prisma as any).organizationMembership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId,
        },
      },
      update: {
        role: OrganizationRole.OWNER,
        portalStatus: PortalStatus.ACTIVE,
      },
      create: {
        organizationId: organization.id,
        userId,
        role: OrganizationRole.OWNER,
        portalStatus: PortalStatus.ACTIVE,
      },
    })

    if (setAsActive) {
      await setUserActiveOrganization(userId, organization.id)
    }

    return {
      organizationId: organization.id,
      organizationRole: OrganizationRole.OWNER,
      joinedExisting: false,
    }
  } catch (error) {
    console.error('provisionSignupOrganizationMembership failed:', error)
    return null
  }
}

/**
 * Get all user IDs that belong to the same organization as the given user
 * This is the core function for organization-scoped data access
 */
export async function getOrganizationUserIds(userId: number): Promise<number[]> {
  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, notificationPreferences: true }
    })

    const preferredOrgIdRaw = (currentUser?.notificationPreferences as any)?.activeOrganizationId
    const preferredOrgId = preferredOrgIdRaw ? parseInt(String(preferredOrgIdRaw), 10) : null

    const myMemberships = await (prisma as any).organizationMembership.findMany({
      where: { userId },
      select: { organizationId: true, portalStatus: true }
    })

    if (!myMemberships?.length) {
      // Legacy fallback: users may own an organization without explicit membership rows.
      const ownedOrganizations = await (prisma as any).organization.findMany({
        where: { primaryUserId: userId },
        select: { id: true }
      })
      if (!ownedOrganizations.length) return [userId]

      const targetOwnedOrg =
        (preferredOrgId
          ? ownedOrganizations.find((org: any) => org.id === preferredOrgId)
          : null) || ownedOrganizations[0]

      const ownedOrgMembers = await (prisma as any).organizationMembership.findMany({
        where: { organizationId: targetOwnedOrg.id, portalStatus: 'ACTIVE' },
        select: { userId: true }
      })
      const ownedOrgUserIds = ownedOrgMembers.map((m: any) => m.userId)
      return ownedOrgUserIds.length ? ownedOrgUserIds : [userId]
    }

    const activeMemberships = myMemberships.filter((m: any) => m.portalStatus === 'ACTIVE')
    if (!activeMemberships.length) {
      // Legacy fallback: owner-only org with inactive/missing membership rows.
      const ownedOrganizations = await (prisma as any).organization.findMany({
        where: { primaryUserId: userId },
        select: { id: true }
      })
      if (!ownedOrganizations.length) return []

      const targetOwnedOrg =
        (preferredOrgId
          ? ownedOrganizations.find((org: any) => org.id === preferredOrgId)
          : null) || ownedOrganizations[0]

      const ownedOrgMembers = await (prisma as any).organizationMembership.findMany({
        where: { organizationId: targetOwnedOrg.id, portalStatus: 'ACTIVE' },
        select: { userId: true }
      })
      const ownedOrgUserIds = ownedOrgMembers.map((m: any) => m.userId)
      return ownedOrgUserIds.length ? ownedOrgUserIds : [userId]
    }

    const allowedOrgIds = new Set<number>(activeMemberships.map((m: any) => m.organizationId))
    const targetOrgId =
      preferredOrgId && allowedOrgIds.has(preferredOrgId)
        ? preferredOrgId
        : activeMemberships[0].organizationId

    const orgMembers = await (prisma as any).organizationMembership.findMany({
      where: { organizationId: targetOrgId, portalStatus: 'ACTIVE' },
      select: { userId: true }
    })

    const userIds = orgMembers.map((m: any) => m.userId)
    return userIds.length ? userIds : [userId]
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
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, firstName: true, company: true, notificationPreferences: true }
    })
    if (!currentUser) return null

    const preferredOrgIdRaw = (currentUser.notificationPreferences as any)?.activeOrganizationId
    const preferredOrgId = preferredOrgIdRaw ? parseInt(String(preferredOrgIdRaw), 10) : null

    const memberships = await (prisma as any).organizationMembership.findMany({
      where: { userId },
      select: {
        organizationId: true,
        role: true,
        portalStatus: true,
        organization: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    if (!memberships?.length) {
      // Legacy fallback: organization owner without explicit membership rows.
      const ownedOrganizations = await (prisma as any).organization.findMany({
        where: { primaryUserId: userId },
        select: { id: true, name: true }
      })
      if (ownedOrganizations.length) {
        const selectedOwnedOrg =
          (preferredOrgId
            ? ownedOrganizations.find((org: any) => org.id === preferredOrgId)
            : null) || ownedOrganizations[0]

        const orgMembers = await (prisma as any).organizationMembership.findMany({
          where: { organizationId: selectedOwnedOrg.id, portalStatus: 'ACTIVE' },
          select: { userId: true }
        })
        const userIds = orgMembers.map((m: any) => m.userId)

        return {
          organizationId: selectedOwnedOrg.id,
          organizationName: selectedOwnedOrg.name,
          organizationRole: 'OWNER',
          userIds: userIds.length ? userIds : [userId],
          totalUsers: userIds.length ? userIds.length : 1
        }
      }

      // No Organization row — never use user id as organizationId (breaks FKs on quotes/orders).
      return null
    }

    const activeMemberships = memberships.filter((m: any) => m.portalStatus === 'ACTIVE')
    if (!activeMemberships.length) {
      // Legacy fallback: organization owner without active membership rows.
      const ownedOrganizations = await (prisma as any).organization.findMany({
        where: { primaryUserId: userId },
        select: { id: true, name: true }
      })
      if (ownedOrganizations.length) {
        const selectedOwnedOrg =
          (preferredOrgId
            ? ownedOrganizations.find((org: any) => org.id === preferredOrgId)
            : null) || ownedOrganizations[0]

        const orgMembers = await (prisma as any).organizationMembership.findMany({
          where: { organizationId: selectedOwnedOrg.id, portalStatus: 'ACTIVE' },
          select: { userId: true }
        })
        const userIds = orgMembers.map((m: any) => m.userId)

        return {
          organizationId: selectedOwnedOrg.id,
          organizationName: selectedOwnedOrg.name,
          organizationRole: 'OWNER',
          userIds: userIds.length ? userIds : [userId],
          totalUsers: userIds.length ? userIds.length : 1
        }
      }
      return null
    }

    const preferredMembership =
      preferredOrgId
        ? activeMemberships.find((m: any) => m.organizationId === preferredOrgId)
        : null

    // If no preferred org is set, prefer the user's non-OWNER membership first.
    // This avoids defaulting to an org where the user is the organization's primary/owner
    // when they are also a member in another org.
    const fallbackMembership =
      activeMemberships.find((m: any) => m.role !== 'owner') ||
      activeMemberships.find((m: any) => m.role !== 'OWNER') ||
      activeMemberships[0]

    const selectedMembership = preferredMembership || fallbackMembership

    const orgMembers = await (prisma as any).organizationMembership.findMany({
      where: { organizationId: selectedMembership.organizationId, portalStatus: 'ACTIVE' },
      select: { userId: true }
    })
    const userIds = orgMembers.map((m: any) => m.userId)

    return {
      organizationId: selectedMembership.organization.id,
      organizationName: selectedMembership.organization.name,
      organizationRole: selectedMembership.role,
      userIds,
      totalUsers: userIds.length
    }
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
    const orgInfo = await getOrganizationInfo(userId)
    if (!orgInfo) return []

    const memberships = await (prisma as any).organizationMembership.findMany({
      where: { organizationId: orgInfo.organizationId },
      select: {
        role: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
            lastLogin: true,
            isEmailVerified: true
          }
        }
      },
      orderBy: [{ role: 'asc' }]
    })

    return memberships
      .map((m: any) => ({
        ...m.user,
        organizationRole: m.role
      }))
      .sort((a: any, b: any) => a.firstName.localeCompare(b.firstName))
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
    const info = await getOrganizationInfo(userId)
    if (!info) return false
    return requiredRoles.includes(info.organizationRole)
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
    const info = await getOrganizationInfo(userId)
    if (!info) return null

    const organization = await (prisma as any).organization.findUnique({
      where: { id: info.organizationId },
      select: { primaryUserId: true }
    })

    return organization?.primaryUserId || null
  } catch (error) {
    console.error('Error getting organization owner ID:', error)
    return null
  }
}

export class OrganizationPrimaryUpdateError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'OrganizationPrimaryUpdateError'
    this.status = status
  }
}

export interface SetOrganizationPrimaryResult {
  organizationId: number
  organizationName: string
  previousPrimaryUserId: number | null
  previousPrimaryName: string | null
  newPrimaryUserId: number
  newPrimaryName: string
}

/**
 * Transfer organization primary/owner to another member of the same org.
 * New primary becomes OWNER with active portal access; previous primary is demoted to ADMIN.
 */
export async function setOrganizationPrimaryUser(
  organizationIdOrPrimaryUserId: number,
  newPrimaryUserId: number
): Promise<SetOrganizationPrimaryResult> {
  if (!Number.isInteger(newPrimaryUserId) || newPrimaryUserId <= 0) {
    throw new OrganizationPrimaryUpdateError('Invalid contact user ID')
  }

  let organization = await (prisma as any).organization.findUnique({
    where: { id: organizationIdOrPrimaryUserId },
    select: { id: true, name: true, primaryUserId: true },
  })

  if (!organization) {
    organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: organizationIdOrPrimaryUserId },
      select: { id: true, name: true, primaryUserId: true },
    })
  }

  if (!organization) {
    throw new OrganizationPrimaryUpdateError('Organization not found', 404)
  }

  const newPrimaryUser = await prisma.user.findFirst({
    where: {
      id: newPrimaryUserId,
      role: 'CUSTOMER',
    },
    select: { id: true, firstName: true, lastName: true, deletedAt: true },
  })

  if (!newPrimaryUser) {
    throw new OrganizationPrimaryUpdateError('Contact not found', 404)
  }

  const membership = await (prisma as any).organizationMembership.findFirst({
    where: {
      organizationId: organization.id,
      userId: newPrimaryUserId,
    },
    select: { id: true },
  })

  if (!membership) {
    throw new OrganizationPrimaryUpdateError(
      'This contact is not a member of the organization'
    )
  }

  const previousPrimaryUserId = organization.primaryUserId || null
  let previousPrimaryName: string | null = null

  if (previousPrimaryUserId) {
    const previousPrimaryUser = await prisma.user.findUnique({
      where: { id: previousPrimaryUserId },
      select: { firstName: true, lastName: true },
    })
    previousPrimaryName = previousPrimaryUser
      ? `${previousPrimaryUser.firstName} ${previousPrimaryUser.lastName}`.trim()
      : null
  }

  const newPrimaryName = `${newPrimaryUser.firstName} ${newPrimaryUser.lastName}`.trim()

  if (previousPrimaryUserId === newPrimaryUserId) {
    return {
      organizationId: organization.id,
      organizationName: organization.name,
      previousPrimaryUserId,
      previousPrimaryName,
      newPrimaryUserId,
      newPrimaryName,
    }
  }

  await prisma.$transaction(async (tx) => {
    // Soft-deleted members still appear on the org page. Promoting one to
    // primary must restore the user, otherwise the customer page 404s.
    if (newPrimaryUser.deletedAt) {
      await tx.user.update({
        where: { id: newPrimaryUserId },
        data: {
          deletedAt: null,
          deletedById: null,
          status: CustomerStatus.ACTIVE,
          portalStatus: PortalStatus.ACTIVE,
        },
      })
    }

    await (tx as any).organization.update({
      where: { id: organization.id },
      data: { primaryUserId: newPrimaryUserId },
    })

    await (tx as any).organizationMembership.update({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: newPrimaryUserId,
        },
      },
      data: {
        role: OrganizationRole.OWNER,
        portalStatus: PortalStatus.ACTIVE,
      },
    })

    if (previousPrimaryUserId && previousPrimaryUserId !== newPrimaryUserId) {
      const previousMembership = await (tx as any).organizationMembership.findFirst({
        where: {
          organizationId: organization.id,
          userId: previousPrimaryUserId,
        },
        select: { id: true },
      })

      if (previousMembership) {
        await (tx as any).organizationMembership.update({
          where: { id: previousMembership.id },
          data: { role: OrganizationRole.ADMIN },
        })
      } else {
        await (tx as any).organizationMembership.create({
          data: {
            organizationId: organization.id,
            userId: previousPrimaryUserId,
            role: OrganizationRole.ADMIN,
            portalStatus: PortalStatus.ACTIVE,
          },
        })
      }
    }
  })

  return {
    organizationId: organization.id,
    organizationName: organization.name,
    previousPrimaryUserId,
    previousPrimaryName,
    newPrimaryUserId,
    newPrimaryName,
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
    // Resolve target organization from owner/primary user id
    let organization = await (prisma as any).organization.findFirst({
      where: { primaryUserId: data.parentUserId },
      select: { id: true }
    })

    if (!organization) {
      organization = await (prisma as any).organization.create({
        data: {
          name: data.organizationName,
          primaryUserId: data.parentUserId
        },
        select: { id: true }
      })
    }

    // Reuse existing user by email for multi-org membership
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() }
    })

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            firstName: data.firstName || existing.firstName,
            lastName: data.lastName || existing.lastName,
            company: data.organizationName || existing.company,
            role: 'CUSTOMER'
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
            lastLogin: true,
            isEmailVerified: true
          }
        })
      : await prisma.user.create({
          data: {
            email: data.email.toLowerCase(),
            firstName: data.firstName,
            lastName: data.lastName,
            company: data.organizationName,
            role: 'CUSTOMER',
            isEmailVerified: false
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
            lastLogin: true,
            isEmailVerified: true
          }
        })

    const role = data.organizationRole || 'MEMBER'
    await (prisma as any).organizationMembership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: user.id
        }
      },
      update: { role },
      create: {
        organizationId: organization.id,
        userId: user.id,
        role
      }
    })

    console.log(`Created/linked organization user: ${user.email} (ID: ${user.id})`)
    return {
      ...user,
      organizationRole: role
    } as OrganizationUser
  } catch (error) {
    console.error('Error creating organization user:', error)
    return null
  }
}

/**
 * Update organization user role
 */
export async function updateOrganizationUserRole(
  contextUserId: number,
  userId: number, 
  newRole: OrganizationRole
): Promise<boolean> {
  try {
    const orgInfo = await getOrganizationInfo(contextUserId)
    if (!orgInfo) return false

    await (prisma as any).organizationMembership.updateMany({
      where: {
        organizationId: orgInfo.organizationId,
        userId
      },
      data: { role: newRole }
    })

    console.log(`Updated membership role for user ${userId} to ${newRole}`)
    return true
  } catch (error) {
    console.error('Error updating organization user role:', error)
    return false
  }
}

/**
 * Remove user from organization (soft delete - set to inactive)
 */
export async function removeOrganizationUser(contextUserId: number, userId: number): Promise<boolean> {
  try {
    const orgInfo = await getOrganizationInfo(contextUserId)
    if (!orgInfo) return false

    // Don't remove org owner through member removal flow
    const org = await (prisma as any).organization.findUnique({
      where: { id: orgInfo.organizationId },
      select: { primaryUserId: true }
    })
    if (org?.primaryUserId === userId) {
      throw new Error('Cannot remove organization owner')
    }

    await (prisma as any).organizationMembership.deleteMany({
      where: {
        organizationId: orgInfo.organizationId,
        userId
      }
    })

    console.log(`Removed user ${userId} from organization ${orgInfo.organizationId}`)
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