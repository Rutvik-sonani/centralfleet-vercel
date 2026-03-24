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

    // Multi-org: fetch memberships and derive active org from user prefs
    const memberships = await (prisma as any).organizationMembership.findMany({
      where: { userId: parseInt(user.id), portalStatus: 'ACTIVE' },
      select: {
        role: true,
        organization: {
          select: {
            id: true,
            name: true,
            primaryUserId: true
          }
        }
      }
    })

    const organizationsInternal = memberships.map((m: any) => ({
      id: String(m.organization.id),
      name: m.organization.name,
      role: m.role,
      primaryUserId: m.organization.primaryUserId,
      isPrimary: m.organization.primaryUserId === parseInt(user.id),
    }))

    const prefs = (user.notificationPreferences || {}) as any
    const preferredOrgId = prefs?.activeOrganizationId ? String(prefs.activeOrganizationId) : null
    const activeOrg =
      organizationsInternal.find((o: any) => o.id === preferredOrgId) ||
      organizationsInternal.find((o: any) => o.id === String(user.organizationId)) ||
      organizationsInternal[0] ||
      null
    const activeOrganizationName = activeOrg?.name || user.organizationName || user.company || ""
    const activeOrganizationScopeId = String(activeOrg?.id || user.organizationId || "")
    const addressOwnerUserId = activeOrg?.primaryUserId
      ? parseInt(String(activeOrg.primaryUserId), 10)
      : parseInt(user.id)
    const organizations = organizationsInternal.map(({ primaryUserId, ...org }: any) => org)
    const profileOwnerUser = await prisma.user.findUnique({
      where: { id: addressOwnerUserId }
    })

    // Load all active users in the selected org, then gather all their addresses.
    const activeOrgIdNum = activeOrg?.id ? parseInt(String(activeOrg.id), 10) : NaN
    const orgMemberRows =
      !Number.isNaN(activeOrgIdNum)
        ? await (prisma as any).organizationMembership.findMany({
            where: {
              organizationId: activeOrgIdNum,
              portalStatus: 'ACTIVE'
            },
            select: { userId: true }
          })
        : []
    const orgUserIds = orgMemberRows.length
      ? Array.from(new Set(orgMemberRows.map((m: any) => Number(m.userId)).filter((id: number) => !Number.isNaN(id))))
      : [addressOwnerUserId]

    const allAddresses = await prisma.address.findMany({
      where: { userId: { in: orgUserIds } },
      select: {
        id: true,
        userId: true,
        name: true,
        address: true,
        isMain: true,
        isPersonal: true,
        contactPerson: true,
        contactPhone: true,
        placeDetails: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: [{ isMain: "desc" }, { isPersonal: "desc" }, { createdAt: "asc" }],
    })
    const addresses = allAddresses

    const mappedAddresses = addresses.map((addr: any) => ({
      id: addr.id,
      userId: String(addr.userId),
      userName: `${addr.user?.firstName || ''} ${addr.user?.lastName || ''}`.trim(),
      name: addr.name,
      address: addr.address,
      isMain: addr.isMain,
      isPersonal: addr.isPersonal,
      contactPerson: addr.contactPerson,
      contactPhone: addr.contactPhone,
      placeDetails: addr.placeDetails
    }))

    console.log('Profile API: User found successfully with', mappedAddresses.length, 'addresses')
    return NextResponse.json({
      success: true,
      user: {
        // Profile data is organization-scoped and anchored to active org owner profile.
        id: String(profileOwnerUser?.id ?? user.id),
        email: profileOwnerUser?.email || user.email,
        firstName: profileOwnerUser?.firstName || user.firstName,
        lastName: profileOwnerUser?.lastName || user.lastName,
        phone: profileOwnerUser?.phone || user.phone,
        address: profileOwnerUser?.address || user.address,
        // Company is organization-scoped; surface active org name in profile payload.
        company: activeOrganizationName,
        customerType: profileOwnerUser?.customerType || user.customerType,
        taxId: profileOwnerUser?.contactPerson ?? user.contactPerson, // taxId is stored in contactPerson
        role: profileOwnerUser?.role || user.role,
        organizationRole: activeOrg?.role || user.organizationRole, // Add organization role
        organizationId: activeOrg?.id || user.organizationId, // Add organization ID
        organizationName: activeOrg?.name || user.organizationName, // Add organization name
        organizations,
        billingAddress: profileOwnerUser?.billingAddress ?? user.billingAddress, // org profile billing
        notificationPreferences: user.notificationPreferences || defaultNotificationPreferences,
        created_at: profileOwnerUser?.createdAt || user.created_at,
        updated_at: profileOwnerUser?.updatedAt || user.updated_at,
        addresses: mappedAddresses
      }
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        Pragma: 'no-cache',
        Expires: '0'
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