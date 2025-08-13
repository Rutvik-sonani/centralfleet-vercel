import { NextRequest, NextResponse } from 'next/server'
import { getOrdersByUserId, getOrderSummary } from '@/lib/orders'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const status = searchParams.get('status')
    const quote = searchParams.get('quote')
    const summary = searchParams.get('summary')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }
    
    const userIdNum = parseInt(userId)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }
    
    if (summary === 'true') {
      const summaryData = await getOrderSummary(userIdNum, {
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
    
    const result = await getOrdersByUserId(userIdNum, status || undefined, {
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