import { NextRequest, NextResponse } from 'next/server'
import { getOrdersByOrganization, getOrderSummaryByOrganization } from '@/lib/orders'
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

    const userIdNum = parseInt(user.id)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const quote = searchParams.get('quote')
    const summary = searchParams.get('summary')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')
    
    if (summary === 'true') {
      const summaryData = await getOrderSummaryByOrganization(userIdNum, {
        quote_id: quote || undefined,
        status: status || undefined,
        search: search || undefined
      })
      return NextResponse.json({
        success: true,
        summary: summaryData
      })
    }
    
    // Parse pagination parameters
    const limitNum = limit ? parseInt(limit) : undefined
    const offsetNum = offset ? parseInt(offset) : undefined
    
    const result = await getOrdersByOrganization(userIdNum, status || undefined, {
      limit: limitNum,
      offset: offsetNum,
      search: search || undefined,
      quote_id: quote || undefined
    })
    
    return NextResponse.json({
      success: true,
      orders: result.orders,
      total: result.total
    })
  } catch (error) {
    console.error('Get orders error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}