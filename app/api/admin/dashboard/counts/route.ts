import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getOrderStats } from '@/lib/admin/orders'
import { getQuoteStats } from '@/lib/admin/quotes'
import { getCarrierStats } from '@/lib/admin/carriers'
import { getCustomerStats } from '@/lib/admin/customers'
import { getInvoiceStats } from '@/lib/admin/invoices'
import { getRateStats } from '@/lib/admin/rates'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    // Fetch all stats in parallel for better performance
    const [ordersStats, quotesStats, carriersStats, customersStats, invoicesStats, ratesStats] = await Promise.allSettled([
      getOrderStats({}),
      getQuoteStats(),
      getCarrierStats(),
      getCustomerStats(),
      getInvoiceStats(),
      getRateStats(),
    ])

    // Extract counts with fallbacks
    const counts = {
      orders: ordersStats.status === 'fulfilled' ? ordersStats.value?.total_orders || 0 : 0,
      quotes: quotesStats.status === 'fulfilled' ? quotesStats.value?.total_quotes || 0 : 0,
      carriers: carriersStats.status === 'fulfilled' ? carriersStats.value?.total_carriers || 0 : 0,
      customers: customersStats.status === 'fulfilled' ? customersStats.value?.total_customers || 0 : 0,
      invoices: invoicesStats.status === 'fulfilled' ? invoicesStats.value?.total_invoices || 0 : 0,
      rates: ratesStats.status === 'fulfilled' ? ratesStats.value?.total_rates || 0 : 0,
    }

    return NextResponse.json({
      success: true,
      counts
    })
  } catch (error) {
    console.error('Admin dashboard counts error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch dashboard counts',
        counts: {
          orders: 0,
          quotes: 0,
          carriers: 0,
          customers: 0,
          invoices: 0,
          rates: 0,
        }
      },
      { status: 500 }
    )
  }
}