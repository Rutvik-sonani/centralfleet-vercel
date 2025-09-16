import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const userId = parseInt(params.id)
    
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

    // Check if user portal status is already inactive
    if (user.portalStatus === 'INACTIVE') {
      return NextResponse.json(
        { success: false, error: 'User portal access is already revoked' },
        { status: 400 }
      )
    }

    // Revoke access by setting portalStatus to INACTIVE
    await prisma.user.update({
      where: { id: userId },
      data: {
        portalStatus: 'INACTIVE',
        updatedAt: new Date()
      }
    })

    // Log the access revocation for audit purposes
    console.log(`Portal access revoked for user ${user.email} (ID: ${userId}) at ${new Date().toISOString()}`)

    return NextResponse.json({
      success: true,
      message: `Access revoked successfully for ${user.firstName} ${user.lastName}. They will be logged out on their next request.`
    })

  } catch (error) {
    console.error('Error revoking access:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}