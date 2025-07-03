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
          }))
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="h-96 bg-gray-200 rounded"></div>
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

            {/* Quote Status Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Quote Status Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Quote Status Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-3 w-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Requested</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">{stats.quotes.pending}</span>
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-orange-500 h-2 rounded-full" 
                            style={{ width: `${(stats.quotes.pending / stats.quotes.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Sent</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">{stats.quotes.sent}</span>
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-500 h-2 rounded-full" 
                            style={{ width: `${(stats.quotes.sent / stats.quotes.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-3 w-3 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Accepted</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">{stats.quotes.accepted}</span>
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full" 
                            style={{ width: `${(stats.quotes.accepted / stats.quotes.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-3 w-3 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Rejected</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">{stats.quotes.rejected}</span>
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-red-500 h-2 rounded-full" 
                            style={{ width: `${(stats.quotes.rejected / stats.quotes.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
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
                    {stats.recent_quotes.map((quote) => (
                      <div key={quote.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{quote.quote_id}</p>
                              <p className="text-xs text-gray-500">{quote.customer_name}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-3">
                          <div className="text-right">
                            <p className="text-sm font-medium">
                              {quote.total_price ? formatCurrency(quote.total_price) : 'Pending'}
                            </p>
                            <p className="text-xs text-gray-500">{formatDate(quote.created_at)}</p>
                          </div>
                          
                          <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(quote.status)}`}>
                            {quote.status}
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/admin/quotes/${quote.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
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