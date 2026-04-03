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
    const userId = parseInt(id, 10)
    const body = await request.json().catch(() => ({}))
    const organizationPrimaryUserId = parseInt(String(body?.organizationPrimaryUserId || ''), 10)

    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      )
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        portalStatus: true,
        passwordHash: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Don't allow giving access to admin users (they should always have access)
    if (user.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Admin users cannot be managed this way' },
        { status: 403 }
      )
    }

    let targetMembership: { id: number; organizationId: number; portalStatus?: string } | null = null
    if (!Number.isNaN(organizationPrimaryUserId)) {
      const org = await (prisma as any).organization.findFirst({
        where: { id: organizationPrimaryUserId },
        select: { id: true }
      })
      if (!org) {
        return NextResponse.json(
          { success: false, error: 'Organization not found for this customer' },
          { status: 404 }
        )
      }
      targetMembership = await (prisma as any).organizationMembership.findFirst({
        where: { userId, organizationId: org.id },
        select: { id: true, organizationId: true, portalStatus: true }
      })

      if (!targetMembership) {
        console.log(`No Membership found for User ID: ${userId} and Organization ID: ${org.id}. Creating new membership.`)
        targetMembership = await (prisma as any).organizationMembership.create({
          data: {
            userId,
            organizationId: org.id,
            role: 'MEMBER',
            portalStatus: 'ACTIVE',
            updatedAt: new Date()
          },
          select: { id: true, organizationId: true }
        })
      }
    } else {
      const memberships = await (prisma as any).organizationMembership.findMany({
        where: { userId },
        select: { id: true, organizationId: true, portalStatus: true },
        take: 2
      })
      if (memberships.length === 1) {
        targetMembership = memberships[0]
      }
    }

    if (!targetMembership) {
      return NextResponse.json(
        { success: false, error: 'Specify organizationPrimaryUserId for per-organization access changes' },
        { status: 400 }
      )
    }

    const activeMembershipsCount = await (prisma as any).organizationMembership.count({
      where: {
        userId,
        portalStatus: 'ACTIVE'
      }
    })
    const hasExistingActiveOrgAccess = activeMembershipsCount > 0
    const hasPassword = Boolean(user.passwordHash && user.passwordHash.trim().length > 0)

    await (prisma as any).organizationMembership.update({
      where: { id: targetMembership.id },
      data: {
        portalStatus: 'ACTIVE',
        updatedAt: new Date()
      }
    })

    const message =
      hasExistingActiveOrgAccess && hasPassword
        ? `Portal access granted for ${user.firstName} ${user.lastName} in organization #${targetMembership.organizationId}. Existing password kept; no password email sent.`
        : `Portal access granted for ${user.firstName} ${user.lastName} in organization #${targetMembership.organizationId}`

    return NextResponse.json({
      success: true,
      message
    })

  } catch (error) {
    console.error('Error giving access:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}