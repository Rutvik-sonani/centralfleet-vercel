"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Truck,
  Clock,
  Star,
  AlertCircle,
  BarChart,
  LineChart,
  PieChart,
  Activity
} from "lucide-react"

interface CarrierAnalytics {
  performanceMetrics: {
    onTimeDeliveryRate: number
    averageResponseTime: number
    customerSatisfactionScore: number
    damageClaimRate: number
    completedShipments: number
    averageTransitTime: number
  }
  financialMetrics: {
    totalRevenue: number
    averageJobValue: number
    monthlyRevenue: number
    yearToDateRevenue: number
    paymentHistory: {
      onTime: number
      late: number
      outstanding: number
    }
  }
  capacityMetrics: {
    totalCapacity: number
    utilizationRate: number
    averageLoadTime: number
    activeLoads: number
    availableCapacity: number
  }
  trends: {
    revenue: Array<{ period: string; value: number }>
    shipments: Array<{ period: string; value: number }>
    onTimeRate: Array<{ period: string; value: number }>
    responseTime: Array<{ period: string; value: number }>
  }
}

interface AnalyticsDashboardProps {
  carrierId: string
}

export default function AnalyticsDashboard({ carrierId }: AnalyticsDashboardProps) {
  const [analytics, setAnalytics] = useState<CarrierAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('6months')
  const [selectedMetric, setSelectedMetric] = useState<'revenue' | 'shipments' | 'onTimeRate' | 'responseTime'>('revenue')

  useEffect(() => {
    loadAnalytics()
  }, [carrierId, period])

  const loadAnalytics = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/carriers/${carrierId}/analytics?period=${period}`)
      const data = await response.json()

      if (data.success) {
        setAnalytics(data.analytics)
      } else {
        console.error('Failed to load analytics:', data.error)
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`
  }

  const getTrendDirection = (current: number, previous: number) => {
    if (current > previous) return { direction: 'up', color: 'text-green-600', icon: TrendingUp }
    if (current < previous) return { direction: 'down', color: 'text-red-600', icon: TrendingDown }
    return { direction: 'flat', color: 'text-gray-600', icon: Activity }
  }

  const getPerformanceRating = (rate: number) => {
    if (rate >= 95) return { label: 'Excellent', color: 'text-green-600' }
    if (rate >= 90) return { label: 'Good', color: 'text-blue-600' }
    if (rate >= 85) return { label: 'Average', color: 'text-yellow-600' }
    return { label: 'Needs Improvement', color: 'text-red-600' }
  }

  const getMetricData = () => {
    if (!analytics) return []
    return analytics.trends[selectedMetric] || []
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-48 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Failed to load analytics data</p>
            <Button onClick={loadAnalytics} className="mt-4" variant="outline">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
          <p className="text-gray-600">Performance insights and trends</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1month">Last Month</SelectItem>
            <SelectItem value="3months">Last 3 Months</SelectItem>
            <SelectItem value="6months">Last 6 Months</SelectItem>
            <SelectItem value="1year">Last Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Performance Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">
                  {formatPercentage(analytics.performanceMetrics.onTimeDeliveryRate)}
                </p>
                <p className="text-sm text-gray-600">On-Time Delivery</p>
              </div>
              <div className="text-right">
                <Badge className={`${getPerformanceRating(analytics.performanceMetrics.onTimeDeliveryRate).color} bg-transparent border-current`}>
                  {getPerformanceRating(analytics.performanceMetrics.onTimeDeliveryRate).label}
                </Badge>
                <div className="flex items-center mt-1">
                  <Star className="h-4 w-4 text-yellow-500 mr-1" />
                  <span className="text-sm">
                    {analytics.performanceMetrics.customerSatisfactionScore.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Financial Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">
                  {formatCurrency(analytics.financialMetrics.totalRevenue)}
                </p>
                <p className="text-sm text-gray-600">Total Revenue</p>
              </div>
              <div className="text-right">
                <p className="font-medium">
                  {formatCurrency(analytics.financialMetrics.averageJobValue)}
                </p>
                <p className="text-sm text-gray-600">Avg Job Value</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t">
              <div className="flex justify-between text-sm">
                <span>Payment Health:</span>
                <span className="text-green-600">
                  {formatPercentage(
                    (analytics.financialMetrics.paymentHistory.onTime / 
                    (analytics.financialMetrics.paymentHistory.onTime + 
                     analytics.financialMetrics.paymentHistory.late + 
                     analytics.financialMetrics.paymentHistory.outstanding)) * 100
                  )}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Capacity Utilization</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">
                  {formatPercentage(analytics.capacityMetrics.utilizationRate)}
                </p>
                <p className="text-sm text-gray-600">Fleet Utilization</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{analytics.capacityMetrics.activeLoads}</p>
                <p className="text-sm text-gray-600">Active Loads</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t">
              <div className="flex justify-between text-sm">
                <span>Available:</span>
                <span>{analytics.capacityMetrics.availableCapacity} units</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trends Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Performance Trends</CardTitle>
              <CardDescription>Track key metrics over time</CardDescription>
            </div>
            <Select value={selectedMetric} onValueChange={(value: any) => setSelectedMetric(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="revenue">Revenue Trend</SelectItem>
                <SelectItem value="shipments">Shipments Trend</SelectItem>
                <SelectItem value="onTimeRate">On-Time Rate</SelectItem>
                <SelectItem value="responseTime">Response Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
            <div className="text-center">
              <LineChart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">Trend Chart</p>
              <p className="text-sm text-gray-400">
                Showing {selectedMetric} trends for {period}
              </p>
              <div className="mt-4 space-y-2">
                {getMetricData().slice(0, 6).map((dataPoint, index) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{dataPoint.period}:</span>
                    <span className="font-medium">
                      {selectedMetric === 'revenue' ? formatCurrency(dataPoint.value) : 
                       selectedMetric === 'onTimeRate' ? formatPercentage(dataPoint.value) :
                       selectedMetric === 'responseTime' ? `${dataPoint.value.toFixed(1)}h` :
                       dataPoint.value.toString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-blue-600" />
              Performance Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Completed Shipments:</span>
                <span className="font-semibold">{analytics.performanceMetrics.completedShipments}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Average Response Time:</span>
                <span className="font-semibold">{analytics.performanceMetrics.averageResponseTime.toFixed(1)}h</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Average Transit Time:</span>
                <span className="font-semibold">{analytics.performanceMetrics.averageTransitTime.toFixed(1)} days</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Damage Claim Rate:</span>
                <span className="font-semibold text-green-600">
                  {formatPercentage(analytics.performanceMetrics.damageClaimRate)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              Financial Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Monthly Revenue:</span>
                <span className="font-semibold">{formatCurrency(analytics.financialMetrics.monthlyRevenue)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>YTD Revenue:</span>
                <span className="font-semibold">{formatCurrency(analytics.financialMetrics.yearToDateRevenue)}</span>
              </div>
              <div className="pt-2 border-t">
                <p className="text-sm text-gray-600 mb-2">Payment Distribution:</p>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="text-center">
                    <p className="font-semibold text-green-600">{analytics.financialMetrics.paymentHistory.onTime}</p>
                    <p className="text-gray-600">On Time</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-yellow-600">{analytics.financialMetrics.paymentHistory.late}</p>
                    <p className="text-gray-600">Late</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-red-600">{analytics.financialMetrics.paymentHistory.outstanding}</p>
                    <p className="text-gray-600">Outstanding</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}