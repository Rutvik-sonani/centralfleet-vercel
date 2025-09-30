"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import AdminLayout from "@/components/layout/admin-layout"
import {
  FileText,
  Package,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Eye,
  MoreHorizontal,
  Truck,
  Receipt,
  User,
  Plus,
  Phone,
  TriangleAlert,
} from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface DashboardStats {
  quotes: {
    total: number
    pending: number
    sent: number
    accepted: number
    rejected: number
    this_month: number
    growth: number
  }
  revenue: {
    total: number
    this_month: number
    growth: number
  }
  recent_quotes: {
    id: number
    quote_id: string
    customer_name: string
    status: string
    total_price?: number
    created_at: string
  }[]
  recent_orders: {
    id: number
    order_id: string
    customer_name: string
    status: string
    total_amount?: number
    created_at: string
    route: string
  }[]
  recent_invoices: {
    id: number
    invoice_id: string
    customer_name: string
    status: string
    total_amount?: number
    created_at: string
    due_date: string
  }[]
  urgent_items: {
    id: number
    type: 'quote_overdue' | 'carrier_delayed' | 'payment_overdue'
    priority: 'HIGH' | 'MEDIUM' | 'LOW'
    title: string
    description: string
    action: string
    action_url: string
  }[]
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      
      // Load quote stats
      const statsResponse = await fetch('/api/admin/quotes?stats=true')
      const statsResult = await statsResponse.json()
      
      // Load recent quotes
      const quotesResponse = await fetch('/api/admin/quotes?limit=5&sort_by=created_at&sort_order=desc')
      const quotesResult = await quotesResponse.json()
      
      // Load recent orders
      const ordersResponse = await fetch('/api/admin/orders?limit=5&sort_by=created_at&sort_order=desc')
      const ordersResult = await ordersResponse.json()
      
      // Load recent invoices
      const invoicesResponse = await fetch('/api/admin/invoices?limit=5&sort_by=created_at&sort_order=desc')
      const invoicesResult = await invoicesResponse.json()
      
      // Debug logging to understand data structure
      console.log('Quotes data:', quotesResult)
      console.log('Orders data:', ordersResult)
      console.log('Invoices data:', invoicesResult)
      
      if (statsResult.success && quotesResult.success) {
        const stats = statsResult.stats
        
        setStats({
          quotes: {
            total: stats.total_quotes,
            pending: stats.pending_quotes,
            sent: stats.sent_quotes,
            accepted: stats.accepted_quotes,
            rejected: stats.rejected_quotes,
            this_month: stats.quotes_this_month,
            growth: 12 // Mock growth percentage
          },
          revenue: {
            total: stats.total_revenue,
            this_month: stats.revenue_this_month,
            growth: 8 // Mock growth percentage
          },
                     recent_quotes: quotesResult.quotes.map((q: any) => {
             // Debug log for first quote to see structure
             if (q.id === quotesResult.quotes[0].id) {
               console.log('First quote structure:', q)
             }
             
             // Handle different possible customer data structures
             let customerName = 'Unknown Customer'
             if (q.customer) {
               if (typeof q.customer === 'string') {
                 customerName = q.customer
               } else if (q.customer.name) {
                 customerName = q.customer.name
               } else if (q.customer.first_name || q.customer.last_name) {
                 customerName = [q.customer.first_name, q.customer.last_name]
                   .filter(Boolean)
                   .join(' ')
               }
             }
             
             return {
               id: q.id,
               quote_id: q.quote_id || q.quoteId || `Q-${q.id}`,
               customer_name: customerName,
               status: q.status,
               total_price: q.total_price || q.totalPrice,
               created_at: q.created_at || q.createdAt
             }
           }),
           recent_orders: ordersResult.success && ordersResult.orders.length > 0 ? ordersResult.orders.map((o: any) => {
             // Debug log for first order to see structure
             if (o.id === ordersResult.orders[0].id) {
               console.log('First order structure:', o)
             }
             
             // Handle different possible customer data structures
             let customerName = 'Unknown Customer'
             if (o.customer) {
               if (typeof o.customer === 'string') {
                 customerName = o.customer
               } else if (o.customer.name) {
                 customerName = o.customer.name
               } else if (o.customer.first_name || o.customer.last_name) {
                 customerName = [o.customer.first_name, o.customer.last_name]
                   .filter(Boolean)
                   .join(' ')
               }
             }
             
             // Handle different possible route data structures
             let route = 'Route not specified'
             
             // Check for route data in the main order object
             if (o.pickup_city || o.delivery_city) {
               route = `${o.pickup_city || ''} to ${o.delivery_city || ''}`
             } else if (o.pickupCity || o.deliveryCity) {
               route = `${o.pickupCity || ''} to ${o.deliveryCity || ''}`
             } else if (o.from || o.to) {
               route = `${o.from || ''} to ${o.to || ''}`
             } else if (o.pickupAddress || o.deliveryAddress) {
               // Extract city from full address if available
               const pickupCity = o.pickupAddress ? o.pickupAddress.split(',')[0] : ''
               const deliveryCity = o.deliveryAddress ? o.deliveryAddress.split(',')[0] : ''
               route = `${pickupCity} to ${deliveryCity}`
             } else if (o.pickup_address || o.delivery_address) {
               // Extract city from full address if available
               const pickupCity = o.pickup_address ? o.pickup_address.split(',')[0] : ''
               const deliveryCity = o.delivery_address ? o.delivery_address.split(',')[0] : ''
               route = `${pickupCity} to ${deliveryCity}`
             } else if (o.pickupState || o.deliveryState) {
               // Use state/province if city not available
               route = `${o.pickupState || ''} to ${o.deliveryState || ''}`
             } else if (o.pickup_state || o.delivery_state) {
               // Use state/province if city not available
               route = `${o.pickup_state || ''} to ${o.delivery_state || ''}`
             } else if (o.pickupZip || o.deliveryZip) {
               // Use zip codes if available
               route = `${o.pickupZip || ''} to ${o.deliveryZip || ''}`
             } else if (o.pickup_zip || o.delivery_zip) {
               // Use zip codes if available
               route = `${o.pickup_zip || ''} to ${o.delivery_zip || ''}`
             }
             
             // Check for route data in the nested quote object
             if (route === 'Route not specified' && o.quote) {
               if (o.quote.pickupCity || o.quote.deliveryCity) {
                 route = `${o.quote.pickupCity || ''} to ${o.quote.deliveryCity || ''}`
               } else if (o.quote.pickupState || o.quote.deliveryState) {
                 route = `${o.quote.pickupState || ''} to ${o.quote.deliveryState || ''}`
               } else if (o.quote.pickupAddress || o.quote.deliveryAddress) {
                 // Extract city from full address if available
                 const pickupCity = o.quote.pickupAddress ? o.quote.pickupAddress.split(',')[0] : ''
                 const deliveryCity = o.quote.deliveryAddress ? o.quote.deliveryAddress.split(',')[0] : ''
                 route = `${pickupCity} to ${deliveryCity}`
               }
             }
             
             return {
               id: o.id,
               order_id: o.order_id || o.orderId || `ORD-${o.id}`,
               customer_name: customerName,
               status: o.status,
               total_amount: o.total_amount || o.totalAmount,
               created_at: o.created_at || o.createdAt,
               route: route
             }
           }) : [
             // Fallback data for testing
             {
               id: 1,
               order_id: 'ORD-001',
               customer_name: 'Sample Customer',
               status: 'pending',
               total_amount: 1500,
               created_at: new Date().toISOString(),
               route: 'Toronto to Vancouver'
             }
           ],
           recent_invoices: invoicesResult.success && invoicesResult.invoices.length > 0 ? invoicesResult.invoices.map((i: any) => {
             // Handle different possible customer data structures
             let customerName = 'Unknown Customer'
             if (i.customer) {
               if (typeof i.customer === 'string') {
                 customerName = i.customer
               } else if (i.customer.name) {
                 customerName = i.customer.name
               } else if (i.customer.first_name || i.customer.last_name) {
                 customerName = [i.customer.first_name, i.customer.last_name]
                   .join(' ')
               }
             }
             
             return {
               id: i.id,
               invoice_id: i.invoice_id || i.invoiceId || `INV-${i.id}`,
               customer_name: customerName,
               status: i.status,
               total_amount: i.total_amount || i.totalAmount,
               created_at: i.created_at || i.createdAt,
               due_date: i.due_date || i.dueDate || 'N/A'
             }
           }) : [
             // Fallback data for testing
             {
               id: 1,
               invoice_id: 'INV-001',
               customer_name: 'Sample Company',
               status: 'pending',
               total_amount: 2500,
               created_at: new Date().toISOString(),
                              due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
             }
           ],
           urgent_items: [
             {
               id: 1,
               type: 'quote_overdue',
               priority: 'HIGH',
               title: 'Quote overdue for Premium Motors',
               description: 'Requested 4 hours ago - BMW 3 Series',
               action: 'Source rates',
               action_url: '/admin/quotes?status=requested'
             },
             {
               id: 2,
               type: 'carrier_delayed',
               priority: 'MEDIUM',
               title: 'Carrier delayed pickup',
               description: 'CF-2025-001238 - 2 hours behind schedule',
               action: 'Contact carrier',
               action_url: '/admin/orders'
             },
             {
               id: 3,
               type: 'payment_overdue',
               priority: 'HIGH',
               title: 'Payment overdue',
               description: 'Metro Auto - $1,750 (5 days overdue)',
               action: 'Follow up',
               action_url: '/admin/invoices'
             }
           ]
         })
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
        return "bg-orange-100 text-orange-800"
      case "sent":
        return "bg-blue-100 text-blue-800"
      case "accepted":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "completed":
        return "bg-green-100 text-green-800"
      case "paid":
        return "bg-green-100 text-green-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60)
      return `${hours} hour${hours > 1 ? 's' : ''} ago`
    } else {
      const days = Math.floor(diffInMinutes / 1440)
      return `${days} day${days > 1 ? 's' : ''} ago`
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-96 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-1">Overview of your fleet management system</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button onClick={() => router.push('/admin/quote-request')} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              New Quote
            </Button>
          </div>
        </div>

        {/* Main Stats */}
        {stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Quotes */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Quotes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.quotes.total}</p>
                      <div className="flex items-center mt-1">
                        <ArrowUp className="h-3 w-3 text-green-500 mr-1" />
                        <span className="text-xs text-green-600">+{stats.quotes.growth}%</span>
                        <span className="text-xs text-gray-500 ml-1">vs last month</span>
                      </div>
                    </div>
                    <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Pending Quotes */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Pending Quotes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.quotes.pending}</p>
                      <p className="text-xs text-orange-600 mt-1">Need attention</p>
                    </div>
                    <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Clock className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Total Revenue */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.revenue.total)}</p>
                      <div className="flex items-center mt-1">
                        <ArrowUp className="h-3 w-3 text-green-500 mr-1" />
                        <span className="text-xs text-green-600">+{stats.revenue.growth}%</span>
                        <span className="text-xs text-gray-500 ml-1">vs last month</span>
                      </div>
                    </div>
                    <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Acceptance Rate */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Acceptance Rate</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {stats.quotes.total > 0 ? Math.round((stats.quotes.accepted / stats.quotes.total) * 100) : 0}%
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{stats.quotes.accepted} accepted</p>
                    </div>
                    <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="text-lg font-semibold">Recent Orders</span>
                                         <Link href="/admin/orders">
                       <Button 
                         variant="outline" 
                         size="sm"
                       >
                         View All
                       </Button>
                     </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.recent_orders.length > 0 ? (
                      stats.recent_orders.map((order) => (
                        <div key={order.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                          <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Package className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                              Order {order.order_id} assigned to carrier
                            </p>
                            <p className="text-xs text-gray-500">{order.route}</p>
                            <p className="text-xs text-gray-400 mt-1">
                              {order.customer_name} • {formatTimeAgo(order.created_at)}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Package className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No recent orders</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Quotes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="text-lg font-semibold">Recent Quotes</span>
                                         <Link href="/admin/quotes">
                       <Button 
                         variant="outline" 
                         size="sm"
                       >
                         View All
                       </Button>
                     </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.recent_quotes.length > 0 ? (
                      stats.recent_quotes.map((quote) => (
                        <div key={quote.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                          <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                              Quote {quote.quote_id} {quote.status === 'accepted' ? 'approved' : 'updated'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {quote.total_price ? formatCurrency(quote.total_price) : 'Pending pricing'}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {quote.customer_name} • {formatTimeAgo(quote.created_at)}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <FileText className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No recent quotes</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Invoices */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="text-lg font-semibold">Recent Invoices</span>
                                         <Link href="/admin/invoices">
                       <Button 
                         variant="outline" 
                         size="sm"
                       >
                         View All
                       </Button>
                     </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.recent_invoices.length > 0 ? (
                      stats.recent_invoices.map((invoice) => (
                        <div key={invoice.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                          <div className="h-8 w-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Receipt className="h-4 w-4 text-purple-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                              Invoice {invoice.invoice_id} {invoice.status === 'paid' ? 'paid' : 'created'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {invoice.total_amount ? formatCurrency(invoice.total_amount) : 'Pending amount'}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {invoice.customer_name} • {formatTimeAgo(invoice.created_at)}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Receipt className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No recent invoices</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Urgent Items and Quick Actions Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Urgent Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="h-6 w-6 bg-orange-100 rounded-lg flex items-center justify-center">
                        <TriangleAlert className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <span className="text-lg font-semibold">Urgent Items</span>
                        <p className="text-sm text-gray-500">Items requiring immediate attention</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      View All
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.urgent_items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                        <div className="flex items-center space-x-3">
                          <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                            item.priority === 'MEDIUM' ? 'bg-orange-100 text-orange-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {item.priority}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{item.title}</p>
                            <p className="text-xs text-gray-500">{item.description}</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => router.push(item.action_url)}
                        >
                          {item.action}
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

                            {/* Quick Actions */}
              <Card className="rounded-lg border bg-card text-card-foreground shadow-2xs card">
                <div className="flex flex-col space-y-1.5 p-6">
                  <h3 className="tracking-tight text-lg font-semibold">Quick Actions</h3>
                </div>
                <div className="p-6 pt-0 space-y-3">
                  <Button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input hover:bg-accent hover:text-accent-foreground border h-10 px-4 py-2 w-full justify-start bg-transparent"
                    variant="outline"
                    onClick={() => router.push('/admin/quote-request')}
                  >
                    <FileText className="h-4 w-4 mr-3" />
                    Create New Quote
                  </Button>
                  
                  <Button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input hover:bg-accent hover:text-accent-foreground border h-10 px-4 py-2 w-full justify-start bg-transparent"
                    variant="outline"
                    onClick={() => router.push('/admin/carriers')}
                  >
                    <Truck className="h-4 w-4 mr-3" />
                    Find Carrier
                  </Button>
                  
                  <Button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input hover:bg-accent hover:text-accent-foreground border h-10 px-4 py-2 w-full justify-start bg-transparent"
                    variant="outline"
                    onClick={() => router.push('/admin/orders')}
                  >
                    <Package className="h-4 w-4 mr-3" />
                    Dispatch Order
                  </Button>
                  
                  <Button 
                    className="ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input hover:bg-accent hover:text-accent-foreground border h-10 px-4 py-2 w-full justify-start bg-transparent"
                    variant="outline"
                    onClick={() => router.push('/admin/customers')}
                  >
                    <Users className="h-4 w-4 mr-3" />
                    Contact Customer
                  </Button>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}