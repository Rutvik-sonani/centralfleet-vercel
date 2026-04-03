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
        portalStatus: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Don't allow revoking access for admin users
    if (user.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Cannot revoke access for admin users' },
        { status: 403 }
      )
    }

    let targetMembership: { id: number; organizationId: number; portalStatus: string } | null = null
    if (!Number.isNaN(organizationPrimaryUserId)) {
      const org = await (prisma as any).organization.findFirst({
        where: { primaryUserId: organizationPrimaryUserId },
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
        return NextResponse.json({
          success: true,
          message: `Portal access was already revoked (no membership exists) in organization #${org.id}`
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

    if (targetMembership.portalStatus === 'INACTIVE') {
      return NextResponse.json({
        success: true,
        message: `Portal access was already revoked in organization #${targetMembership.organizationId}`
      })
    }

    await (prisma as any).organizationMembership.update({
      where: { id: targetMembership.id },
      data: {
        portalStatus: 'INACTIVE',
        updatedAt: new Date()
      }
    })

    // Log the access revocation for audit purposes
    console.log(`Portal access revoked for user ID ${userId} at ${new Date().toISOString()}`)

    return NextResponse.json({
      success: true,
      message: `Access revoked for ${user.firstName} ${user.lastName} in organization #${targetMembership.organizationId}.`
    })

  } catch (error) {
    console.error('Error revoking access:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}