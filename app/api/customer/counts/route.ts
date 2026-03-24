import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { getQuoteSummaryByOrganization } from '@/lib/quotes'
import { getOrderSummaryByOrganization } from '@/lib/orders'
import { getInvoiceSummary } from '@/lib/invoices'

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
    
    // Fetch all summaries in parallel
    const [quotesSummary, ordersSummary, invoicesSummary] = await Promise.allSettled([
      getQuoteSummaryByOrganization(userId),
      getOrderSummaryByOrganization(userId),
      getInvoiceSummary(userId)
    ])

    // Extract counts with fallbacks
    const counts = {
      quotes: quotesSummary.status === 'fulfilled' ? quotesSummary.value?.total_quotes || 0 : 0,
      orders: ordersSummary.status === 'fulfilled' ? ordersSummary.value?.total_orders || 0 : 0,
      invoices: invoicesSummary.status === 'fulfilled' ? invoicesSummary.value?.total_invoices || 0 : 0,
    }

    return NextResponse.json({
      success: true,
      counts
    })
  } catch (error) {
    console.error('Get customer counts error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
