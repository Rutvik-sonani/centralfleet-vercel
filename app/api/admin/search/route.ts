import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAllOrders } from '@/lib/admin/orders'
import { getAllQuotes } from '@/lib/admin/quotes'
import { getAllInvoices } from '@/lib/admin/invoices'
import { getAllCustomers } from '@/lib/admin/customers'
import { getAllCarriers } from '@/lib/admin/carriers'

interface AdminSearchResult {
  id: string
  type: 'order' | 'quote' | 'invoice' | 'customer' | 'carrier'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
}

export async function GET(request: NextRequest) {
  try {
    // Require admin authentication
    const authError = await requireAdmin(request)
    if (authError) return authError

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        success: true,
        results: []
      })
    }
    
    // Search across all entities in parallel (admin has access to ALL data)
    const [ordersResult, quotesResult, invoicesResult, customersResult, carriersResult] = await Promise.allSettled([
      getAllOrders({ 
        search: query,
        limit: 5 // Limit results for performance
      }),
      getAllQuotes({ 
        search: query,
        limit: 5
      }),
      getAllInvoices({ 
        search: query,
        limit: 5
      }),
      getAllCustomers({ 
        search: query,
        limit: 5
      }),
      getAllCarriers({ 
        search: query,
        limit: 5
      })
    ])
    
    const results: AdminSearchResult[] = []
    
    // Process orders
    if (ordersResult.status === 'fulfilled' && ordersResult.value.orders) {
      const orders = ordersResult.value.orders || []
      for (const order of orders) {
        // Get route information from quote or order
        const pickupCity = order.quote?.pickupCity || ''
        const deliveryCity = order.quote?.deliveryCity || ''
        const route = pickupCity && deliveryCity ? `${pickupCity} → ${deliveryCity}` : 
                     pickupCity || deliveryCity ? (pickupCity || deliveryCity) : 
                     order.carrierName || 'Transport Order'
        
        results.push({
          id: order.orderId || order.id?.toString() || '',
          type: 'order',
          title: `Order #${order.orderId || order.id}`,
          subtitle: route,
          status: order.status || 'Unknown',
          date: order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '',
          href: `/admin/orders/${order.orderId || order.id}`
        })
      }
    }
    
    // Process quotes
    if (quotesResult.status === 'fulfilled' && quotesResult.value.quotes) {
      const quotes = quotesResult.value.quotes || []
      for (const quote of quotes) {
        // Get route information from quote
        const pickupCity = quote.pickupCity || ''
        const deliveryCity = quote.deliveryCity || ''
        const route = pickupCity && deliveryCity ? `${pickupCity} → ${deliveryCity}` : 
                     pickupCity || deliveryCity ? (pickupCity || deliveryCity) : 
                     quote.user?.company || 'Quote Request'
        
        results.push({
          id: quote.quoteId || quote.id?.toString() || '',
          type: 'quote',
          title: `Quote #${quote.quoteId || quote.id}`,
          subtitle: route,
          status: quote.status || 'Unknown',
          date: quote.createdAt ? new Date(quote.createdAt).toLocaleDateString() : '',
          href: `/admin/quotes/${quote.quoteId || quote.id}`
        })
      }
    }
    
    // Process invoices
    if (invoicesResult.status === 'fulfilled' && invoicesResult.value.invoices) {
      const invoices = invoicesResult.value.invoices || []
      for (const invoice of invoices) {
        const amount = invoice.totalAmount ? `$${parseFloat(invoice.totalAmount.toString()).toFixed(2)}` : ''
        const subtitle = amount ? `${amount}` : invoice.status || 'Invoice'
        
        results.push({
          id: invoice.invoiceId || invoice.id?.toString() || '',
          type: 'invoice',
          title: `Invoice #${invoice.invoiceId || invoice.id}`,
          subtitle: subtitle,
          status: invoice.status || 'Unknown',
          date: invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString() : '',
          href: `/admin/invoices/${invoice.invoiceId || invoice.id}`
        })
      }
    }
    
    // Process customers
    if (customersResult.status === 'fulfilled' && customersResult.value.customers) {
      const customers = customersResult.value.customers || []
      for (const customer of customers) {
        const name = `${customer.first_name || ''} ${customer.last_name || ''}`.trim()
        const subtitle = customer.company || customer.email || 'Customer'
        
        results.push({
          id: customer.id?.toString() || '',
          type: 'customer',
          title: name || customer.email || 'Customer',
          subtitle: subtitle,
          status: customer.status || 'Active',
          date: customer.created_at ? new Date(customer.created_at).toLocaleDateString() : '',
          href: `/admin/customers/${customer.id}`
        })
      }
    }
    
    // Process carriers
    if (carriersResult.status === 'fulfilled' && carriersResult.value.carriers) {
      const carriers = carriersResult.value.carriers || []
      for (const carrier of carriers) {
        const subtitle = carrier.contact_info?.email || carrier.contact_info?.phone || carrier.dot_number || 'Carrier'
        
        results.push({
          id: carrier.id?.toString() || '',
          type: 'carrier',
          title: carrier.name || 'Carrier',
          subtitle: subtitle,
          status: carrier.status || 'Active',
          date: carrier.created_at ? new Date(carrier.created_at).toLocaleDateString() : '',
          href: `/admin/carriers/${carrier.id}`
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
      results: results.slice(0, 20), // Limit total results for admin (more than regular users)
      totalFound: results.length
    })
    
  } catch (error) {
    console.error('Admin search error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Search failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
