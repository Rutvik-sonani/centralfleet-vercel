import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { getOrdersByUserId } from '@/lib/orders'
import { getQuotesByUserId } from '@/lib/quotes'
import { getInvoicesByUserId } from '@/lib/invoices'

interface SearchResult {
  id: string
  type: 'order' | 'quote' | 'invoice'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        success: true,
        results: []
      })
    }
    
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
    
    // Search across all entities in parallel
    const [ordersResult, quotesResult, invoicesResult] = await Promise.allSettled([
      getOrdersByUserId(userId, undefined, { 
        search: query,
        limit: 5 // Limit results for performance
      }),
      getQuotesByUserId(userId, undefined, { 
        search: query,
        limit: 5
      }),
      getInvoicesByUserId(userId, undefined, { 
        search: query,
        limit: 5
      })
    ])
    
    const results: SearchResult[] = []
    
    // Process orders
    if (ordersResult.status === 'fulfilled' && ordersResult.value.success) {
      const orders = ordersResult.value.orders || []
      for (const order of orders) {
        results.push({
          id: order.orderId || order.id?.toString() || '',
          type: 'order',
          title: `Order #${order.orderId || order.id}`,
          subtitle: `${order.pickupCity || ''} → ${order.deliveryCity || ''}`,
          status: order.status || 'Unknown',
          date: order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '',
          href: `/orders/${order.orderId || order.id}`
        })
      }
    }
    
    // Process quotes
    if (quotesResult.status === 'fulfilled' && quotesResult.value.success) {
      const quotes = quotesResult.value.quotes || []
      for (const quote of quotes) {
        results.push({
          id: quote.quoteId || quote.id?.toString() || '',
          type: 'quote',
          title: `Quote #${quote.quoteId || quote.id}`,
          subtitle: `${quote.pickupCity || ''} → ${quote.deliveryCity || ''}`,
          status: quote.status || 'Unknown',
          date: quote.createdAt ? new Date(quote.createdAt).toLocaleDateString() : '',
          href: `/quotes/${quote.quoteId || quote.id}`
        })
      }
    }
    
    // Process invoices
    if (invoicesResult.status === 'fulfilled' && invoicesResult.value.success) {
      const invoices = invoicesResult.value.invoices || []
      for (const invoice of invoices) {
        const amount = invoice.totalAmount ? `$${parseFloat(invoice.totalAmount).toFixed(2)}` : ''
        results.push({
          id: invoice.invoiceId || invoice.id?.toString() || '',
          type: 'invoice',
          title: `Invoice #${invoice.invoiceId || invoice.id}`,
          subtitle: amount ? `${amount} - ${invoice.status || ''}` : (invoice.status || ''),
          status: invoice.status || 'Unknown',
          date: invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString() : '',
          href: `/invoices/${invoice.invoiceId || invoice.id}`
        })
      }
    }
    
    // Sort results by date (most recent first)
    results.sort((a, b) => {
      const dateA = new Date(a.date || '1900-01-01').getTime()
      const dateB = new Date(b.date || '1900-01-01').getTime()
      return dateB - dateA
    })
    
    return NextResponse.json({
      success: true,
      results: results.slice(0, 15), // Limit total results
      totalFound: results.length
    })
    
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}