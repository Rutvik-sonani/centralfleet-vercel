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
  TrendingUp,
  MapPin,
  Calendar,
  Plus,
  Search,
  Loader2,
  RefreshCw,
  FileText,
} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import NotificationsModal from "@/components/modals/notifications-modal"
import { useRouter } from "next/navigation"

// Sample data
const stats = [
  {
    title: "Active Shipments",
    value: "12",
    subValue: "$18,750",
    icon: Package,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  {
    title: "Delivered This Month",
    value: "28",
    subValue: "+15% vs last month",
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  {
    title: "Pending Quotes",
    value: "5",
    subValue: "Awaiting approval",
    icon: Clock,
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    title: "Outstanding Invoices",
    value: "$4,250",
    subValue: "3 invoices due",
    icon: DollarSign,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
]

const recentOrders = [
  {
    id: "CF-2025-001236",
    vehicle: "2023 Ford F-150",
    vin: "123458",
    route: "Halifax, NS → Toronto, ON",
    status: "awaiting_pickup",
    statusLabel: "Awaiting Pickup",
    date: "2025-03-16",
    amount: "$1,850.00",
  },
  {
    id: "CF-2025-001238",
    vehicle: "2024 Tesla Model 3",
    vin: "123460",
    route: "Ottawa, ON → Saskatoon, SK",
    status: "in_transit",
    statusLabel: "In Transit",
    date: "2025-03-12",
    amount: "$1,650.00",
  },
  {
    id: "CF-2025-001239",
    vehicle: "2023 Mercedes C-Class",
    vin: "123461",
    route: "Victoria, BC → Montreal, QC",
    status: "delivered",
    statusLabel: "Delivered",
    date: "2025-03-10",
    amount: "$2,100.00",
  },
  {
    id: "CF-2025-001234",
    vehicle: "2023 Honda Civic",
    vin: "123456",
    route: "Toronto, ON → Vancouver, BC",
    status: "delivered",
    statusLabel: "Delivered",
    date: "2025-03-15",
    amount: "$1,250.00",
  },
]

const recentQuotes = [
  {
    id: "Q2025-001",
    vehicle: "2024 Honda Accord",
    vin: "109186",
    route: { from: "Toronto, ON", to: "Montreal, QC" },
    amount: 1250.0,
    expiresIn: "2 days",
    urgent: false,
  },
  {
    id: "Q2025-002",
    vehicle: "2023 Toyota Camry",
    vin: "298765",
    route: { from: "Vancouver, BC", to: "Calgary, AB" },
    amount: 975.0,
    expiresIn: "6 hours",
    urgent: true,
  },
  {
    id: "Q2025-003",
    vehicle: "2023 BMW 3 Series",
    vin: "445521",
    route: { from: "Halifax, NS", to: "Ottawa, ON" },
    amount: 1850.0,
    expiresIn: "1 day",
    urgent: false,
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

const getPaymentStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-500"
    case "unpaid":
      return "bg-orange-500"
    case "overdue":
      return "bg-red-500"
    case "pending":
      return "bg-gray-400"
    default:
      return "bg-gray-400"
  }
}

const handleStatCardClick = (cardType: string) => {
  switch (cardType) {
    case "active":
      window.location.href = "/orders?status=in_transit"
      break
    case "delivered":
      window.location.href = "/orders?status=delivered"
      break
    case "quotes":
      window.location.href = "/orders?status=quote_sent"
      break
    case "invoices":
      window.location.href = "/invoices?status=unpaid"
      break
  }
}

export default function DashboardPage() {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false)
  const [notificationCount, setNotificationCount] = useState(3)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [quotes, setQuotes] = useState(recentQuotes)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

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

  const handleViewAllOrders = () => {
    window.location.href = "/orders"
  }

  const handleViewAllNotifications = () => {
    setIsNotificationsModalOpen(true)
  }

  const handleOrderClick = (orderId: string) => {
    router.push(`/orders/${orderId}`)
  }

  const handleNotificationClick = (notification: any) => {
    // Handle notification click - could navigate to related order/invoice
    if (notification.relatedOrderId) {
      setSelectedOrderId(notification.relatedOrderId)
      setIsOrderModalOpen(true)
    }
  }

  const handleAcceptQuote = (quoteId: string) => {
    setQuotes(quotes.filter((q) => q.id !== quoteId))
    setToastMessage("Quote accepted!")
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleRejectQuote = (quoteId: string) => {
    setQuotes(quotes.filter((q) => q.id !== quoteId))
    setToastMessage("Quote declined")
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleViewAllQuotes = () => {
    window.location.href = "/quotes"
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

          {/* Content Skeleton */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
            <div className="xl:col-span-2">
              <Card className="card">
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div>
              <Card className="card">
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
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
            <h1 className="text-2xl font-bold text-gray-900">Welcome back, John!</h1>
            <p className="text-gray-600 mt-1">Here's what's happening with your shipments today.</p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Button variant="outline" className="flex items-center bg-transparent">
              <Search className="h-4 w-4 mr-2" />
              Track Shipment
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
              onClick={() => (window.location.href = "/quote-request")}
            >
              <Plus className="h-4 w-4 mr-2" />
              Request New Quote
            </Button>
            <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={isRefreshing} title="Refresh data">
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            const cardTypes = ["active", "delivered", "quotes", "invoices"]
            return (
              <Card
                key={stat.title}
                className="card cursor-pointer hover:shadow-lg transition-shadow duration-200"
                onClick={() => handleStatCardClick(cardTypes[index])}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                      <p className="text-sm text-gray-500 mt-1">{stat.subValue}</p>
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

        {/* Recent Quotes and Orders */}
        <div className="space-y-6 lg:space-y-8">
          {/* Recent Quotes */}
          <Card className="card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Recent Quotes</CardTitle>
                <p className="text-sm text-gray-500 mt-1">Quotes awaiting your decision</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleViewAllQuotes}>
                View All
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {quotes.length === 0 ? (
                <div className="text-center py-12">
                  <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                    <FileText className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pending quotes</h3>
                  <p className="text-gray-500">All quotes have been reviewed</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Vehicle
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Route
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Quote
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Expires
                        </th>
                        <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {quotes.map((quote) => (
                        <tr key={quote.id} className="hover:bg-gray-50">
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{quote.vehicle}</p>
                              <p className="text-xs text-gray-500">VIN: ...{quote.vin}</p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center text-sm text-gray-600">
                              <MapPin className="h-3 w-3 mr-1" />
                              {quote.route.from} → {quote.route.to}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <p className="text-sm font-bold text-green-600">${quote.amount.toFixed(2)} CAD</p>
                          </td>
                          <td className="py-4 px-6">
                            <p className={`text-sm font-medium ${quote.urgent ? "text-red-600" : "text-gray-900"}`}>
                              {quote.expiresIn} left
                            </p>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => handleAcceptQuote(quote.id)}
                              >
                                Accept
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleRejectQuote(quote.id)}>
                                Reject
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-blue-600 hover:text-blue-800"
                                onClick={() => router.push(`/quotes/${quote.id}`)}
                              >
                                Details
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders and Notifications Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
            <div className="xl:col-span-2">
              <Card className="card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Recent Orders</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleViewAllOrders}>
                    View All
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Order
                          </th>
                          <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Vehicle
                          </th>
                          <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Route
                          </th>
                          <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {recentOrders.map((order) => (
                          <tr
                            key={order.id}
                            className="hover:bg-gray-50 cursor-pointer"
                            onClick={() => router.push(`/orders/${order.id}`)}
                          >
                            <td className="py-4 px-6">
                              <div>
                                <p className="text-sm font-medium text-blue-600">{order.id}</p>
                                <p className="text-xs text-gray-500">VIN: ...{order.vin}</p>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <p className="text-sm font-medium text-gray-900">{order.vehicle}</p>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center text-sm text-gray-600">
                                <MapPin className="h-3 w-3 mr-1" />
                                {order.route}
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <Badge className={`status-badge ${getStatusColor(order.status)}`}>
                                {order.statusLabel}
                              </Badge>
                            </td>
                            <td className="py-4 px-6">
                              <p className="text-sm font-medium text-gray-900">{order.amount}</p>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Notifications Panel */}
            <div>
              <Card className="card">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Recent Updates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="bg-green-100 p-2 rounded-full">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Payment Received</p>
                      <p className="text-xs text-gray-500">Payment for Order CF-2025-001234 processed</p>
                      <p className="text-xs text-gray-400 mt-1">1 hour ago</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="bg-green-100 p-2 rounded-full">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Order Delivered</p>
                      <p className="text-xs text-gray-500">CF-2025-001235 delivered to Calgary</p>
                      <p className="text-xs text-gray-400 mt-1">2 hours ago</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="bg-orange-100 p-2 rounded-full">
                      <Calendar className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Payment Reminder</p>
                      <p className="text-xs text-gray-500">Invoice INV-2025-001235 due in 3 days</p>
                      <p className="text-xs text-gray-400 mt-1">1 day ago</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="bg-blue-100 p-2 rounded-full">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Quote Approved</p>
                      <p className="text-xs text-gray-500">CF-2025-001238 ready for pickup</p>
                      <p className="text-xs text-gray-400 mt-1">5 hours ago</p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4 bg-transparent"
                    onClick={handleViewAllNotifications}
                  >
                    View All Notifications
                    {notificationCount > 0 && (
                      <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                        {notificationCount}
                      </span>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-2" />
              {toastMessage}
            </div>
          </div>
        )}
      </div>

      <EnhancedOrderDetailsModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        orderId={selectedOrderId || ""}
      />

      <NotificationsModal
        isOpen={isNotificationsModalOpen}
        onClose={() => setIsNotificationsModalOpen(false)}
        onNotificationClick={handleNotificationClick}
      />
    </DashboardLayout>
  )
}
