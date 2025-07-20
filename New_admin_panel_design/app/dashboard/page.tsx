"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import DashboardLayout from "@/components/layout/dashboard-layout"
import {
  Package,
  CheckCircle,
  Clock,
  DollarSign,
  Plus,
  Search,
  Loader2,
  RefreshCw,
  FileText,
  Users,
  Truck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Target,
} from "lucide-react"
import { useRouter } from "next/navigation"

// Admin-focused stats
const adminStats = [
  {
    title: "Active Orders",
    value: "24",
    subValue: "$42,750 revenue",
    change: "+12%",
    changeType: "increase",
    icon: Package,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  {
    title: "Pending Quotes",
    value: "12",
    subValue: "Avg response: 1.2hrs",
    change: "-8%",
    changeType: "decrease",
    icon: FileText,
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    title: "Active Carriers",
    value: "156",
    subValue: "98% on-time rate",
    change: "+5%",
    changeType: "increase",
    icon: Truck,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  {
    title: "Monthly Revenue",
    value: "$127K",
    subValue: "22% margin",
    change: "+18%",
    changeType: "increase",
    icon: DollarSign,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
]

// Recent admin activities
const recentActivities = [
  {
    id: "1",
    type: "order_assigned",
    title: "Order CF-2025-001240 assigned to carrier",
    description: "Reliable Transport Co. - Toronto to Vancouver",
    user: "Sarah M.",
    timestamp: "2 minutes ago",
    icon: Package,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
  },
  {
    id: "2",
    type: "quote_approved",
    title: "Quote approved for Smith Auto",
    description: "$1,850 - BMW X5 transport",
    user: "Mike D.",
    timestamp: "15 minutes ago",
    icon: CheckCircle,
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
  },
  {
    id: "3",
    type: "carrier_onboarded",
    title: "New carrier onboarded",
    description: "Express Logistics Inc. - DOT#123456",
    user: "Lisa K.",
    timestamp: "1 hour ago",
    icon: Truck,
    iconColor: "text-purple-600",
    iconBg: "bg-purple-100",
  },
  {
    id: "4",
    type: "payment_received",
    title: "Payment received",
    description: "$2,100 from Metro Dealership",
    user: "System",
    timestamp: "2 hours ago",
    icon: DollarSign,
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
  },
]

// Performance metrics
const performanceMetrics = [
  {
    title: "Quote Conversion Rate",
    value: "87%",
    target: "85%",
    status: "above",
    icon: Target,
  },
  {
    title: "Avg Quote Response Time",
    value: "1.2hrs",
    target: "2hrs",
    status: "above",
    icon: Clock,
  },
  {
    title: "Customer Satisfaction",
    value: "4.8/5",
    target: "4.5/5",
    status: "above",
    icon: Users,
  },
  {
    title: "On-Time Delivery Rate",
    value: "98%",
    target: "95%",
    status: "above",
    icon: CheckCircle,
  },
]

// Urgent items requiring attention
const urgentItems = [
  {
    id: "1",
    type: "overdue_quote",
    title: "Quote overdue for Premium Motors",
    description: "Requested 4 hours ago - BMW 3 Series",
    priority: "high",
    action: "Source rates",
  },
  {
    id: "2",
    type: "carrier_issue",
    title: "Carrier delayed pickup",
    description: "CF-2025-001238 - 2 hours behind schedule",
    priority: "medium",
    action: "Contact carrier",
  },
  {
    id: "3",
    type: "payment_overdue",
    title: "Payment overdue",
    description: "Metro Auto - $1,750 (5 days overdue)",
    priority: "high",
    action: "Follow up",
  },
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-green-100 text-green-800"
    case "in_transit":
      return "bg-purple-100 text-purple-800"
    case "quote_sent":
      return "bg-blue-100 text-blue-800"
    case "quote_requested":
      return "bg-orange-100 text-orange-800"
    case "awaiting_pickup":
      return "bg-yellow-100 text-yellow-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-800"
    case "medium":
      return "bg-orange-100 text-orange-800"
    case "low":
      return "bg-green-100 text-green-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

export default function AdminDashboardPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Simulate loading data
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)
        setError(null)
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1000))
        setIsLoading(false)
      } catch (err) {
        setError("Failed to load dashboard data. Please try again.")
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true)
      setError(null)
      // Simulate API refresh
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setIsRefreshing(false)
    } catch (err) {
      setError("Failed to refresh data. Please try again.")
      setIsRefreshing(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout currentPage="dashboard">
        <div className="space-y-8">
          {/* Loading skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="h-8 bg-gray-200 rounded w-64 mb-2 animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded w-96 animate-pulse"></div>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <div className="h-10 bg-gray-200 rounded w-32 animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded w-40 animate-pulse"></div>
            </div>
          </div>

          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
                      <div className="h-8 bg-gray-200 rounded w-16 mb-2 animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
                    </div>
                    <div className="w-12 h-12 bg-gray-200 rounded-lg animate-pulse"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (error) {
    return (
      <DashboardLayout currentPage="dashboard">
        <div className="min-h-[60vh] flex items-center justify-center">
          <Card className="card max-w-md w-full text-center">
            <CardContent className="p-8">
              <div className="bg-red-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Package className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Unable to Load Dashboard</h2>
              <p className="text-gray-600 mb-6">{error}</p>
              <div className="flex space-x-3 justify-center">
                <Button onClick={handleRefresh} disabled={isRefreshing}>
                  {isRefreshing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Try Again
                </Button>
                <Button variant="outline" onClick={() => window.location.reload()}>
                  Reload Page
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="dashboard">
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Operations Dashboard</h1>
            <p className="text-gray-600 mt-1">Monitor and manage your transport operations</p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Button variant="outline" className="flex items-center bg-transparent">
              <Search className="h-4 w-4 mr-2" />
              Quick Search
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
              onClick={() => router.push("/quotes")}
            >
              <Plus className="h-4 w-4 mr-2" />
              New Quote
            </Button>
            <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={isRefreshing} title="Refresh data">
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {adminStats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card
                key={stat.title}
                className="card cursor-pointer hover:shadow-lg transition-shadow duration-200"
                onClick={() => {
                  const routes = ["/orders", "/quotes", "/carriers", "/finance"]
                  router.push(routes[index])
                }}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                      <p className="text-sm text-gray-500 mt-1">{stat.subValue}</p>
                      <div className="flex items-center mt-2">
                        {stat.changeType === "increase" ? (
                          <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            stat.changeType === "increase" ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {stat.change} vs last month
                        </span>
                      </div>
                    </div>
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Recent Activity */}
          <div className="xl:col-span-2 space-y-6">
            {/* Urgent Items */}
            <Card className="card">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold flex items-center">
                    <AlertTriangle className="h-5 w-5 text-orange-600 mr-2" />
                    Urgent Items
                  </CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Items requiring immediate attention</p>
                </div>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-4 p-6">
                  {urgentItems.map((item) => (
                    <div key={item.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                      <div className="flex-shrink-0">
                        <Badge className={`${getPriorityColor(item.priority)} text-xs px-2 py-1`}>
                          {item.priority.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{item.title}</p>
                        <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                      </div>
                      <Button size="sm" variant="outline" className="flex-shrink-0 bg-transparent">
                        {item.action}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-4 p-6">
                  {recentActivities.map((activity) => {
                    const Icon = activity.icon
                    return (
                      <div key={activity.id} className="flex items-start space-x-3">
                        <div className={`p-2 rounded-full ${activity.iconBg} flex-shrink-0`}>
                          <Icon className={`h-4 w-4 ${activity.iconColor}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                          <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                          <div className="flex items-center mt-2 text-xs text-gray-500">
                            <span>{activity.user}</span>
                            <span className="mx-2">•</span>
                            <span>{activity.timestamp}</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Performance Metrics */}
          <div className="space-y-6">
            {/* Performance Metrics */}
            <Card className="card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Performance Metrics</CardTitle>
                <p className="text-sm text-gray-500">Key performance indicators</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {performanceMetrics.map((metric) => {
                  const Icon = metric.icon
                  return (
                    <div key={metric.title} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-100 p-2 rounded-lg">
                          <Icon className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{metric.title}</p>
                          <p className="text-xs text-gray-500">Target: {metric.target}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">{metric.value}</p>
                        <div className="flex items-center">
                          <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                          <span className="text-xs text-green-600">Above target</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="card">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start bg-transparent"
                  onClick={() => router.push("/quotes")}
                >
                  <FileText className="h-4 w-4 mr-3" />
                  Create New Quote
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start bg-transparent"
                  onClick={() => router.push("/carriers")}
                >
                  <Truck className="h-4 w-4 mr-3" />
                  Find Carrier
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start bg-transparent"
                  onClick={() => router.push("/orders")}
                >
                  <Package className="h-4 w-4 mr-3" />
                  Dispatch Order
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start bg-transparent"
                  onClick={() => router.push("/customers")}
                >
                  <Users className="h-4 w-4 mr-3" />
                  Contact Customer
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
