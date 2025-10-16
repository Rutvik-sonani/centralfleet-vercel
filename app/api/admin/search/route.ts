import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAllOrders } from '@/lib/admin/orders'
import { getAllQuotes } from '@/lib/admin/quotes'
import { getAllInvoices } from '@/lib/admin/invoices'
import { getAllCustomers } from '@/lib/admin/customers'
import { getAllCarriers } from '@/lib/admin/carriers'

interface AdminSearchResult {
  id: string
  type: 'order' | 'quote' | 'invoice' | 'customer' | 'carrier' | 'customer_info' | 'carrier_info'
  title: string
  subtitle: string
  status: string
  date: string
  href: string
  relatedData?: {
    customer?: {
      id: string
      name: string
      email: string
      company?: string
      phone?: string
    }
    carrier?: {
      id: string
      name: string
      email?: string
      phone?: string
      dot_number?: string
    }
    quote?: {
      id: string
      quote_id: string
      pickup_city: string
      delivery_city: string
      status: string
      total_price?: number
    }
    orders?: Array<{
      id: string
      order_id: string
      status: string
      created_at: string
    }>
  }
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
    
    // Check if any filters were explicitly provided
    const hasExplicitFilters = searchParams.has('orders') || searchParams.has('quotes') || 
                              searchParams.has('invoices') || searchParams.has('customers') || 
                              searchParams.has('carriers')
    
    // If no filters are selected and no explicit filters were provided, search all
    // If explicit filters were provided but all are false, return empty results
    if (searchPromises.length === 0) {
      if (!hasExplicitFilters) {
        // No filters provided at all - search all categories
        searchPromises.push(
          getAllOrders({ search: query, limit: 5 }),
          getAllQuotes({ search: query, limit: 5 }),
          getAllInvoices({ search: query, limit: 5 }),
          getAllCustomers({ search: query, limit: 5 }),
          getAllCarriers({ search: query, limit: 5 })
        )
        searchTypes.push('orders', 'quotes', 'invoices', 'customers', 'carriers')
      }
      // If hasExplicitFilters is true but searchPromises.length is 0, 
      // it means all filters were explicitly set to false - return empty results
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
            
            // Prepare related data based on active filters
            const relatedData: any = {}
            
            // Add customer information only if customers filter is enabled
            if (customersFilter && order.customer) {
              relatedData.customer = {
                id: order.customer.id?.toString() || '',
                name: `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() || order.customer.email || 'Customer',
                email: order.customer.email || '',
                company: order.customer.company || '',
                phone: order.customer.phone || ''
              }
            }
            
            // Add carrier information only if carriers filter is enabled
            if (carriersFilter && order.carrierName) {
              relatedData.carrier = {
                id: order.carrierId || '',
                name: order.carrierName,
                email: order.carrierEmail || '',
                phone: order.carrierPhone || '',
                dot_number: order.carrierId || ''
              }
            }
            
            // Add quote information only if quotes filter is enabled
            if (quotesFilter && order.quote) {
              relatedData.quote = {
                id: order.quote.id?.toString() || '',
                quote_id: order.quote.quoteId || '',
                pickup_city: order.quote.pickupCity || '',
                delivery_city: order.quote.deliveryCity || '',
                status: order.quote.status || '',
                total_price: order.quote.totalPrice ? Number(order.quote.totalPrice) : undefined
              }
            }
            
            results.push({
              id: order.id?.toString() || '',
              type: 'order',
              title: `Order #${order.orderId || order.id}`,
              subtitle: route,
              status: order.status || 'Unknown',
              date: order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '',
              href: `/admin/orders/${order.id}`,
              relatedData: Object.keys(relatedData).length > 0 ? relatedData : undefined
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
            
            // Prepare related data based on active filters
            const relatedData: any = {}
            
            // Add customer information only if customers filter is enabled
            if (customersFilter && quote.customer) {
              relatedData.customer = {
                id: quote.customer.id?.toString() || '',
                name: quote.customer.name || `${quote.customer.first_name || ''} ${quote.customer.last_name || ''}`.trim() || 'Customer',
                email: quote.customer.email || '',
                company: quote.customer.company || '',
                phone: quote.customer.contact?.phone || ''
              }
            }
            
            // Add order information only if orders filter is enabled
            if (ordersFilter && quote.orders && quote.orders.length > 0) {
              relatedData.orders = quote.orders.map((order: any) => ({
                id: order.id?.toString() || '',
                order_id: order.orderId || order.id?.toString() || '',
                status: order.status || '',
                created_at: order.createdAt ? new Date(order.createdAt).toISOString() : ''
              }))
            }
            
            // Add carrier information only if carriers filter is enabled
            if (carriersFilter && quote.carrierQuotes && quote.carrierQuotes.length > 0) {
              // Get the selected carrier quote or the first one
              const selectedCarrierQuote = quote.carrierQuotes.find((cq: any) => cq.selectedForCustomer) || 
                                         quote.carrierQuotes.find((cq: any) => cq.assignedToQuote) ||
                                         quote.carrierQuotes[0]
              
              if (selectedCarrierQuote && selectedCarrierQuote.carrier) {
                relatedData.carrier = {
                  id: selectedCarrierQuote.carrier.id || '',
                  name: selectedCarrierQuote.carrier.name || '',
                  email: selectedCarrierQuote.carrier.contact_info?.email || '',
                  phone: selectedCarrierQuote.carrier.contact_info?.phone || '',
                  dot_number: selectedCarrierQuote.carrier.dot_number || ''
                }
              }
            }
            
            results.push({
              id: quote.quoteId || quote.id?.toString() || '',
              type: 'quote',
              title: `Quote #${quote.quoteId || quote.id}`,
              subtitle: route,
              status: quote.status || 'Unknown',
              date: quote.createdAt ? new Date(quote.createdAt).toLocaleDateString() : '',
              href: `/admin/quotes/${quote.quoteId || quote.id}`,
              relatedData: Object.keys(relatedData).length > 0 ? relatedData : undefined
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
