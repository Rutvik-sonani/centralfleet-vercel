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

    // Don't allow giving access to admin users (they should always have access)
    if (user.role === 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Admin users cannot be managed this way' },
        { status: 403 }
      )
    }

    // Check if user portal status is already active
    if (user.portalStatus === 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: 'User already has portal access' },
        { status: 400 }
      )
    }

    // Give access by setting portalStatus to ACTIVE
    await prisma.user.update({
      where: { id: userId },
      data: {
        portalStatus: 'ACTIVE',
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: `Portal access granted successfully for ${user.firstName} ${user.lastName}`
    })

  } catch (error) {
    console.error('Error giving access:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}