import { NextRequest, NextResponse } from 'next/server'
import { getInvoicesByUserId, getInvoiceSummary } from '@/lib/invoices'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userIdParam = searchParams.get('user_id')
    const status = searchParams.get('status')
    const summary = searchParams.get('summary')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')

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

    // Parse pagination parameters
    const limitNum = limit ? parseInt(limit) : undefined
    const offsetNum = offset ? parseInt(offset) : undefined

    // Get invoices with pagination
    const result = await getInvoicesByUserId(userIdNum, status || undefined, {
      limit: limitNum,
      offset: offsetNum,
      search: search || undefined
    })

    return NextResponse.json({
      success: true,
      invoices: result.invoices,
      total: result.total
    })
  } catch (error) {
    console.error('Get invoices error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}