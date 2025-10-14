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
    
    // Get filter parameters
    const ordersFilter = searchParams.get('orders') === 'true'
    const quotesFilter = searchParams.get('quotes') === 'true'
    const invoicesFilter = searchParams.get('invoices') === 'true'
    const customersFilter = searchParams.get('customers') === 'true'
    const carriersFilter = searchParams.get('carriers') === 'true'
    
    console.log('Search API called with:', {
      query,
      ordersFilter,
      quotesFilter,
      invoicesFilter,
      customersFilter,
      carriersFilter
    })
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        success: true,
        results: []
      })
    }
    
    // Build search promises based on selected filters
    const searchPromises: Promise<any>[] = []
    const searchTypes: string[] = []
    
    if (ordersFilter) {
      searchPromises.push(getAllOrders({ 
        search: query,
        limit: 5
      }))
      searchTypes.push('orders')
    }
    
    if (quotesFilter) {
      searchPromises.push(getAllQuotes({ 
        search: query,
        limit: 5
      }))
      searchTypes.push('quotes')
    }
    
    if (invoicesFilter) {
      searchPromises.push(getAllInvoices({ 
        search: query,
        limit: 5
      }))
      searchTypes.push('invoices')
    }
    
    if (customersFilter) {
      searchPromises.push(getAllCustomers({ 
        search: query,
        limit: 5
      }))
      searchTypes.push('customers')
    }
    
    if (carriersFilter) {
      searchPromises.push(getAllCarriers({ 
        search: query,
        limit: 5
      }))
      searchTypes.push('carriers')
    }
    
    // If no filters are selected, search all
    if (searchPromises.length === 0) {
      searchPromises.push(
        getAllOrders({ search: query, limit: 5 }),
        getAllQuotes({ search: query, limit: 5 }),
        getAllInvoices({ search: query, limit: 5 }),
        getAllCustomers({ search: query, limit: 5 }),
        getAllCarriers({ search: query, limit: 5 })
      )
      searchTypes.push('orders', 'quotes', 'invoices', 'customers', 'carriers')
    }
    
    const searchResults = await Promise.allSettled(searchPromises)
    
    const results: AdminSearchResult[] = []
    
    // Process search results based on selected filters
    searchResults.forEach((result, index) => {
      const searchType = searchTypes[index]
      
      if (result.status === 'fulfilled' && result.value) {
        if (searchType === 'orders' && result.value.orders) {
          const orders = result.value.orders || []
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
        
        if (searchType === 'quotes' && result.value.quotes) {
          const quotes = result.value.quotes || []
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
        
        if (searchType === 'invoices' && result.value.invoices) {
          const invoices = result.value.invoices || []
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
        
        if (searchType === 'customers' && result.value.customers) {
          const customers = result.value.customers || []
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
        
        if (searchType === 'carriers' && result.value.carriers) {
          const carriers = result.value.carriers || []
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
      }
    })
    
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
