import { NextRequest, NextResponse } from 'next/server'
import { getInvoicesByUserId, getInvoiceSummary } from '@/lib/invoices'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userIdParam = searchParams.get('user_id')
    const status = searchParams.get('status')
    const summary = searchParams.get('summary')

    if (!userIdParam) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }

    const userIdNum = parseInt(userIdParam)
    if (isNaN(userIdNum)) {
      return NextResponse.json(
        { error: 'Invalid user_id' },
        { status: 400 }
      )
    }

    // Return summary if requested
    if (summary === 'true') {
      const summaryData = await getInvoiceSummary(userIdNum)
      return NextResponse.json({
        success: true,
        summary: summaryData
      })
    }

    // Get invoices
    const invoices = await getInvoicesByUserId(userIdNum, status || undefined)

    return NextResponse.json({
      success: true,
      invoices
    })
  } catch (error) {
    console.error('Get invoices error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}