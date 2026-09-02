import { NextRequest, NextResponse } from 'next/server'
import { getAuth, setAuthCookie } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const organizationId = parseInt(String(body?.organizationId), 10)
    if (!organizationId || Number.isNaN(organizationId)) {
      return NextResponse.json({ success: false, error: 'organizationId is required' }, { status: 400 })
    }

    // Ensure user belongs to target org
    const membership = await (prisma as any).organizationMembership.findFirst({
      where: {
        userId: parseInt(user.id),
        organizationId,
        portalStatus: 'ACTIVE'
      },
      select: {
        role: true,
        organization: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    if (!membership) {
      return NextResponse.json({ success: false, error: 'Organization access denied' }, { status: 403 })
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: parseInt(user.id) },
      select: { notificationPreferences: true }
    })

    const nextPrefs = {
      ...((currentUser?.notificationPreferences || {}) as any),
      activeOrganizationId: String(organizationId)
    }

    await prisma.user.update({
      where: { id: parseInt(user.id) },
      data: {
        notificationPreferences: nextPrefs as any
      }
    })

    await setAuthCookie({
      id: parseInt(user.id),
      email: user.email,
      role: user.role,
      organizationRole: membership.role,
      organizationId: membership.organization.id,
      organizationName: membership.organization.name,
    })

    return NextResponse.json({
      success: true,
      organization: {
        id: String(membership.organization.id),
        name: membership.organization.name,
        role: membership.role
      }
    })
  } catch (error) {
    console.error('Switch organization error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

