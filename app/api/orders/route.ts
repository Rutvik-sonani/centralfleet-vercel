import { NextRequest, NextResponse } from 'next/server'
import { getOrdersByUserId, getOrderSummary } from '@/lib/orders'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const status = searchParams.get('status')
    const summary = searchParams.get('summary')
    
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
      const summaryData = await getOrderSummary(userIdNum)
      return NextResponse.json({
        success: true,
        summary: summaryData
      })
    }
    
    const orders = await getOrdersByUserId(userIdNum, status || undefined)
    
    return NextResponse.json({
      success: true,
      orders
    })
  } catch (error) {
    console.error('Get orders error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}