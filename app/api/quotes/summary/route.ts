import { NextRequest, NextResponse } from 'next/server'
import { getQuoteSummaryByOrganization } from '@/lib/quotes'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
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
    
    const summaryData = await getQuoteSummaryByOrganization(userId)
    return NextResponse.json({
      success: true,
      summary: summaryData
    })
  } catch (error) {
    console.error('Get quotes summary error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}