import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { getOrganizationStats } from '@/lib/organization'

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

    const stats = await getOrganizationStats(userId)
    if (!stats) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      stats
    })
  } catch (error) {
    console.error('Get organization stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}