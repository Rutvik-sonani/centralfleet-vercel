"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import AdminLayout from "@/components/layout/admin-layout"
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Package,
  Users,
  Calendar,
  Download,
  Filter,
  RefreshCw,
  BarChart3,
  PieChart,
  LineChart,
  Target,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Star,
  Truck,
  MapPin,
  Mail,
} from "lucide-react"

interface ReportData {
  period: string
  revenue: {
    total: number
    growth: number
    byMonth: { month: string; amount: number }[]
  }
  quotes: {
    total: number
    conversion_rate: number
    by_status: { status: string; count: number; percentage: number }[]
  }
  orders: {
    total: number
    completed: number
    completion_rate: number
    avg_delivery_time: number
  }
  customers: {
    new_customers: number
    returning_customers: number
    top_customers: { name: string; spent: number }[]
  }
  carriers: {
    active: number
    avg_rating: number
    on_time_rate: number
    top_performers: { name: string; rating: number; deliveries: number }[]
  }
}

export default function AdminReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState("30d")
  const [reportType, setReportType] = useState("overview")

  useEffect(() => {
    loadReportData()
  }, [dateRange, reportType])

  const loadReportData = async () => {
    try {
      setLoading(true)
      // Mock data for now - replace with actual API call
      const mockData: ReportData = {
        period: dateRange,
        revenue: {
          total: 156750,
          growth: 12.5,
          byMonth: [
            { month: "Oct", amount: 45000 },
            { month: "Nov", amount: 52000 },
            { month: "Dec", amount: 59750 },
          ]
        },
        quotes: {
          total: 234,
          conversion_rate: 68.5,
          by_status: [
            { status: "requested", count: 45, percentage: 19.2 },
            { status: "sent", count: 89, percentage: 38.0 },
            { status: "accepted", count: 78, percentage: 33.3 },
            { status: "rejected", count: 22, percentage: 9.4 },
          ]
        },
        orders: {
          total: 89,
          completed: 82,
          completion_rate: 92.1,
          avg_delivery_time: 7.2
        },
        customers: {
          new_customers: 34,
          returning_customers: 28,
          top_customers: [
            { name: "ABC Company", spent: 15600 },
            { name: "XYZ Corp", spent: 12400 },
            { name: "Smith Enterprises", spent: 9800 },
          ]
        },
        carriers: {
          active: 15,
          avg_rating: 4.6,
          on_time_rate: 94.2,
          top_performers: [
            { name: "Fast Transport LLC", rating: 4.8, deliveries: 45 },
            { name: "Reliable Auto Transport", rating: 4.7, deliveries: 38 },
            { name: "Elite Car Carriers", rating: 4.6, deliveries: 29 },
          ]
        }
      }
      
      setReportData(mockData)
    } catch (error) {
      console.error('Failed to load report data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => `$${amount.toLocaleString()}`
  const formatPercentage = (value: number) => `${value.toFixed(1)}%`

  const exportReport = () => {
    // Mock export functionality
    alert('Report exported to CSV')
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="text-gray-600 mt-1">Comprehensive business insights and performance metrics</p>
          </div>
          
          <div className="flex items-center space-x-2">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 3 months</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => loadReportData()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={exportReport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {reportData && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatCurrency(reportData.revenue.total)}
                      </p>
                      <div className="flex items-center mt-1">
                        <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                        <span className="text-xs text-green-600">
                          +{formatPercentage(reportData.revenue.growth)}
                        </span>
                      </div>
                    </div>
                    <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Quote Conversion</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatPercentage(reportData.quotes.conversion_rate)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {reportData.quotes.total} total quotes
                      </p>
                    </div>
                    <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Order Completion</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatPercentage(reportData.orders.completion_rate)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {reportData.orders.completed}/{reportData.orders.total} orders
                      </p>
                    </div>
                    <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Package className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Avg Delivery Time</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {reportData.orders.avg_delivery_time} days
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatPercentage(reportData.carriers.on_time_rate)} on-time
                      </p>
                    </div>
                    <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Clock className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Trend */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <LineChart className="h-5 w-5" />
                    <span>Revenue Trend</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.revenue.byMonth.map((month) => (
                      <div key={month.month} className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">{month.month}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-green-500 h-2 rounded-full" 
                              style={{ 
                                width: `${(month.amount / Math.max(...reportData.revenue.byMonth.map(m => m.amount))) * 100}%` 
                              }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium text-gray-900 w-20 text-right">
                            {formatCurrency(month.amount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Quote Status Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <PieChart className="h-5 w-5" />
                    <span>Quote Status Distribution</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.quotes.by_status.map((status) => {
                      const getStatusColor = (status: string) => {
                        switch (status) {
                          case 'requested': return 'bg-orange-500'
                          case 'sent': return 'bg-blue-500'
                          case 'accepted': return 'bg-green-500'
                          case 'rejected': return 'bg-red-500'
                          default: return 'bg-gray-500'
                        }
                      }

                      return (
                        <div key={status.status} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className={`h-3 w-3 rounded-full ${getStatusColor(status.status)}`}></div>
                            <span className="text-sm font-medium text-gray-600 capitalize">
                              {status.status}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-medium text-gray-900">{status.count}</span>
                            <span className="text-sm text-gray-500">
                              ({formatPercentage(status.percentage)})
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Top Performers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Customers */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Users className="h-5 w-5" />
                    <span>Top Customers</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.customers.top_customers.map((customer, index) => (
                      <div key={customer.name} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                          </div>
                          <span className="font-medium text-gray-900">{customer.name}</span>
                        </div>
                        <span className="font-bold text-gray-900">
                          {formatCurrency(customer.spent)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Top Carriers */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Truck className="h-5 w-5" />
                    <span>Top Performing Carriers</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.carriers.top_performers.map((carrier, index) => (
                      <div key={carrier.name} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 bg-orange-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold text-orange-600">#{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{carrier.name}</p>
                            <p className="text-sm text-gray-500">{carrier.deliveries} deliveries</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center space-x-1">
                            <Star className="h-4 w-4 text-yellow-400 fill-current" />
                            <span className="font-bold text-gray-900">{carrier.rating}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Customer Analytics */}
            <Card>
              <CardHeader>
                <CardTitle>Customer Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Customer Acquisition</h3>
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">New Customers</p>
                        <p className="text-2xl font-bold text-green-700">{reportData.customers.new_customers}</p>
                      </div>
                      <Users className="h-8 w-8 text-green-600" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">Returning Customers</p>
                        <p className="text-2xl font-bold text-blue-700">{reportData.customers.returning_customers}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-blue-600" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Carrier Performance</h3>
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">Active Carriers</p>
                        <p className="text-2xl font-bold text-purple-700">{reportData.carriers.active}</p>
                      </div>
                      <Truck className="h-8 w-8 text-purple-600" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600">Average Rating</p>
                        <p className="text-2xl font-bold text-yellow-700">{reportData.carriers.avg_rating}</p>
                      </div>
                      <Star className="h-8 w-8 text-yellow-600" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  )
}