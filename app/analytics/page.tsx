"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts"
import { TrendingUp, Download, Calendar, Truck, Clock, DollarSign, Target, MapPin, AlertCircle } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const PIE_CHART_COLORS = ["#3b82f6", "#1d4ed8", "#1e40af", "#1e3a8a", "#172554"];

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState("1year")
  const [analyticsData, setAnalyticsData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/analytics?dateRange=${dateRange}&userId=1`)
        if (!response.ok) {
          throw new Error("Failed to fetch analytics data")
        }
        const data = await response.json()
        setAnalyticsData(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [dateRange])

  const handleExport = () => {
    if (analyticsData) {
      const json = JSON.stringify(analyticsData, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "analytics-data.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }

  if (loading) {
    return (
      <DashboardLayout currentPage="analytics">
        <div className="space-y-8">
          <div>
            <Skeleton className="h-8 w-1/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (error) {
    return (
      <DashboardLayout currentPage="analytics">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="analytics">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Analytics</h1>
          <p className="text-gray-600 mt-1">Track your shipping performance and trends</p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-48">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
              <SelectItem value="6months">Last 6 months</SelectItem>
              <SelectItem value="1year">Last 1 year</SelectItem>
              <SelectItem value="custom">Custom range</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleExport} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>

        {/* Charts Grid - Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Shipment Volumes */}
          <Card className="card">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Truck className="h-5 w-5 mr-2 text-blue-600" />
                Monthly Shipment Volumes
              </CardTitle>
              <p className="text-sm text-gray-600">Track your shipping activity over time</p>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.monthlyShipments}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                      }}
                      formatter={(value, name) => [`${value} shipments`, "Shipments"]}/>
                    <Bar dataKey="shipments" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-gray-600">Latest: {analyticsData.monthlyShipments[analyticsData.monthlyShipments.length - 1]?.month}</span>
                <div className="flex items-center text-green-600">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  <span>{analyticsData.monthlyShipments[analyticsData.monthlyShipments.length - 1]?.shipments} shipments</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Average Delivery Times */}
          <Card className="card">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Clock className="h-5 w-5 mr-2 text-blue-600" />
                Average Delivery Times
              </CardTitle>
              <p className="text-sm text-gray-600">Monitor delivery performance trends</p>
            </CardHeader>
            <CardContent>
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Overall Average</p>
                  <p className="text-lg font-semibold text-gray-900">{analyticsData.keyMetrics.overallAverage} days</p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Best Route</p>
                  <p className="text-sm font-semibold text-gray-900">{analyticsData.keyMetrics.bestRoute}</p>
                </div>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.deliveryTimes}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                      }}
                      formatter={(value) => [`${value} days`, "Average Days"]}/>
                    <Line
                      type="monotone"
                      dataKey="avgDays"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}/>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Grid - Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Trends Over Time */}
          <Card className="card">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <DollarSign className="h-5 w-5 mr-2 text-blue-600" />
                Cost Trends Over Time
              </CardTitle>
              <p className="text-sm text-gray-600">Quarterly cost analysis and savings</p>
            </CardHeader>
            <CardContent>
              {/* Savings Highlight */}
              <div className="bg-green-50 p-4 rounded-lg mb-4">
                <p className="text-sm text-gray-600">Total Savings vs. Retail</p>
                <p className="text-2xl font-bold text-green-600">${(analyticsData.keyMetrics.totalSavings || 0).toLocaleString()}</p>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.costTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis
                      dataKey="quarter"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#6b7280" }}/>
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                      }}
                      formatter={(value) => [`${value}`, "Average Cost"]}/>
                    <Line
                      type="monotone"
                      dataKey="cost"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}/>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* On-Time Delivery Percentage */}
          <Card className="card">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Target className="h-5 w-5 mr-2 text-blue-600" />
                On-Time Delivery Performance
              </CardTitle>
              <p className="text-sm text-gray-600">Current performance vs. targets</p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-48">
                <div className="relative">
                  <ResponsiveContainer width={200} height={200}>
                    <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={[{ value: analyticsData.keyMetrics.onTimePercentage }]}>
                      <RadialBar dataKey="value" cornerRadius={10} fill="#10b981" background={{ fill: "#f3f4f6" }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-gray-900">{analyticsData.keyMetrics.onTimePercentage}%</p>
                      <p className="text-sm text-gray-600">On Time</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Target</p>
                  <p className="text-lg font-semibold text-gray-900">95%</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Industry Avg</p>
                  <p className="text-lg font-semibold text-gray-900">89%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Full Width - Top Locations */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center text-lg font-semibold">
              <MapPin className="h-5 w-5 mr-2 text-blue-600" />
              Top Locations Insights
            </CardTitle>
            <p className="text-sm text-gray-600">Most popular pickup and delivery locations</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Pickup Locations */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-4">Top Pickup Cities</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analyticsData.pickupLocations}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, value }) => `${name} ${value.toFixed(0)}%`}>
                        {analyticsData.pickupLocations.map((entry:any, index:number) => (
                          <Cell key={`pickup-${index}`} fill={PIE_CHART_COLORS[index % PIE_CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value:any) => [`${value.toFixed(1)}%`, "Percentage"]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Delivery Locations */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-4">Top Delivery Cities</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analyticsData.deliveryLocations}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, value }) => `${name} ${value.toFixed(0)}%`}>
                        {analyticsData.deliveryLocations.map((entry:any, index:number) => (
                          <Cell key={`delivery-${index}`} fill={PIE_CHART_COLORS[index % PIE_CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value:any) => [`${value.toFixed(1)}%`, "Percentage"]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Popular Routes Table */}
            <div className="mt-8">
              <h3 className="text-sm font-medium text-gray-900 mb-4">Most Popular Routes</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="space-y-3">
                  {analyticsData.popularRoutes.map((route:any, index:number) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-sm text-gray-900">{route.route}</span>
                      <span className="text-sm font-medium text-blue-600">{route.shipments} shipments</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
