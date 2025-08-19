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
} from "lucide-react"
import { useRouter } from "next/navigation"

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
          recent_quotes: quotesResult.quotes.map((q: any) => ({
            id: q.id,
            quote_id: q.quote_id,
            customer_name: `${q.customer?.first_name} ${q.customer?.last_name}`,
            status: q.status,
            total_price: q.total_price,
            created_at: q.created_at
          })),
          recent_orders: ordersResult.success ? ordersResult.orders.map((o: any) => ({
            id: o.id,
            order_id: o.order_id || `ORD-${o.id}`,
            customer_name: `${o.customer?.first_name} ${o.customer?.last_name}` || 'Unknown Customer',
            status: o.status,
            total_amount: o.total_amount,
            created_at: o.created_at,
            route: `${o.pickup_city || 'Unknown'} to ${o.delivery_city || 'Unknown'}`
          })) : [],
          recent_invoices: invoicesResult.success ? invoicesResult.invoices.map((i: any) => ({
            id: i.id,
            invoice_id: i.invoice_id || `INV-${i.id}`,
            customer_name: `${i.customer?.first_name} ${i.customer?.last_name}` || 'Unknown Customer',
            status: i.status,
            total_amount: i.total_amount,
            created_at: i.created_at,
            due_date: i.due_date || 'N/A'
          })) : []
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
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Overview of your fleet management system</p>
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
                    <span>Recent Orders</span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push('/admin/orders')}
                    >
                      View All
                    </Button>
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
                    <span>Recent Quotes</span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push('/admin/quotes')}
                    >
                      View All
                    </Button>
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
                    <span>Recent Invoices</span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push('/admin/invoices')}
                    >
                      View All
                    </Button>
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

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button 
                    onClick={() => router.push('/admin/quotes?status=requested')}
                    className="flex items-center justify-center space-x-2 h-16"
                    variant="outline"
                  >
                    <Clock className="h-5 w-5" />
                    <span>Review Pending Quotes ({stats.quotes.pending})</span>
                  </Button>
                  
                  <Button 
                    onClick={() => router.push('/admin/quotes')}
                    className="flex items-center justify-center space-x-2 h-16"
                    variant="outline"
                  >
                    <FileText className="h-5 w-5" />
                    <span>Manage All Quotes</span>
                  </Button>
                  
                  <Button 
                    onClick={() => router.push('/admin/reports')}
                    className="flex items-center justify-center space-x-2 h-16"
                    variant="outline"
                  >
                    <TrendingUp className="h-5 w-5" />
                    <span>View Reports</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  )
}