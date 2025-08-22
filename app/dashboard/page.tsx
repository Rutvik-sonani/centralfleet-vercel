"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { formatNotificationTime } from "@/lib/utils/date-time"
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
  Bell,
} from "lucide-react"
import EnhancedOrderDetailsModal from "@/components/modals/enhanced-order-details-modal"
import NotificationsModal from "@/components/modals/notifications-modal"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { 
  fetchDashboardStats, 
  fetchRecentQuotes, 
  fetchRecentOrders,
  acceptQuote,
  rejectQuote,
  fetchNotifications
} from "@/lib/api-client"
import { MobileContainer, TouchTarget, MobileScrollArea, MobileListItem, useMobileOptimizations } from "@/components/ui/mobile-optimizations"
import RouteMap from "@/components/ui/route-map"

// Icon mapping for dynamic stats
const iconMap = {
  Package,
  CheckCircle,
  Clock,
  DollarSign,
}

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

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "payment":
      return DollarSign
    case "delivery":
      return CheckCircle
    case "order_update":
      return Package
    case "quote":
      return FileText
    case "reminder":
      return Calendar
    case "system":
      return TrendingUp
    default:
      return CheckCircle
  }
}

const getNotificationColor = (type: string) => {
  switch (type) {
    case "payment":
      return "bg-green-100 text-green-600"
    case "delivery":
      return "bg-green-100 text-green-600"
    case "order_update":
      return "bg-blue-100 text-blue-600"
    case "quote":
      return "bg-purple-100 text-purple-600"
    case "reminder":
      return "bg-orange-100 text-orange-600"
    case "system":
      return "bg-gray-100 text-gray-600"
    default:
      return "bg-blue-100 text-blue-600"
  }
}



export default function DashboardPage() {
  const { user } = useAuth()
  const { isMobile } = useMobileOptimizations()
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false)
  const [notificationCount, setNotificationCount] = useState(3)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [quotes, setQuotes] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [stats, setStats] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [processingQuotes, setProcessingQuotes] = useState<Set<string>>(new Set())

  const router = useRouter()

  // Load dashboard data
  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Fetch all dashboard data in parallel
      const [statsResult, quotesResult, ordersResult, notificationsResult] = await Promise.all([
        fetchDashboardStats(),
        fetchRecentQuotes(3),
        fetchRecentOrders(4),
        fetchNotifications({ limit: 4 })
      ])

      if (statsResult.success) {
        setStats(statsResult.data || [])
      }

      if (quotesResult.success) {
        setQuotes(quotesResult.data || [])
      }

      if (ordersResult.success) {
        setOrders(ordersResult.data || [])
      }

      if (notificationsResult.success) {
        setNotifications(notificationsResult.data || [])
        // Update notification count based on unread notifications
        const unreadCount = (notificationsResult.data || []).filter((n: any) => !n.isRead).length
        setNotificationCount(unreadCount)
      }

      // Check for authentication errors specifically
      const authErrors = [statsResult, quotesResult, ordersResult, notificationsResult]
        .filter(result => !result.success && result.error?.includes('Authentication'))
      
      if (authErrors.length > 0) {
        console.log('Dashboard: Authentication errors detected, clearing session')
        setError("Session expired. Please log in again.")
        // Clear auth data and redirect
        localStorage.removeItem("central-fleet-user")
        localStorage.removeItem("central-fleet-token")
        // Let the auth context handle the redirect
        return
      }
      
      // Show error if any critical data failed to load
      if (!statsResult.success && !quotesResult.success && !ordersResult.success) {
        setError("Failed to load dashboard data. Please try again.")
      }

      setIsLoading(false)
    } catch (err) {
      console.error('Dashboard loading error:', err)
      setError("Failed to load dashboard data. Please try again.")
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true)
      await loadDashboardData()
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

  const handleAcceptQuote = async (quoteId: string) => {
    // Add quote to processing set
    setProcessingQuotes(prev => new Set(prev).add(quoteId))
    
    try {
      const result = await acceptQuote(quoteId)
      
      if (result.success) {
        // Remove the accepted quote from the list
        setQuotes(quotes.filter((q) => q.id !== quoteId))
        setToastMessage("Quote accepted successfully!")
        
        // Refresh dashboard data to update stats
        setTimeout(() => {
          loadDashboardData()
        }, 1000)
      } else {
        setToastMessage(`Failed to accept quote: ${result.error}`)
      }
    } catch (error) {
      console.error('Error accepting quote:', error)
      setToastMessage("Failed to accept quote. Please try again.")
    } finally {
      // Remove quote from processing set
      setProcessingQuotes(prev => {
        const newSet = new Set(prev)
        newSet.delete(quoteId)
        return newSet
      })
    }
    
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleRejectQuote = async (quoteId: string) => {
    // Add quote to processing set
    setProcessingQuotes(prev => new Set(prev).add(quoteId))
    
    try {
      const result = await rejectQuote(quoteId)
      
      if (result.success) {
        // Remove the rejected quote from the list
        setQuotes(quotes.filter((q) => q.id !== quoteId))
        setToastMessage("Quote rejected")
        
        // Refresh dashboard data to update stats
        setTimeout(() => {
          loadDashboardData()
        }, 1000)
      } else {
        setToastMessage(`Failed to reject quote: ${result.error}`)
      }
    } catch (error) {
      console.error('Error rejecting quote:', error)
      setToastMessage("Failed to reject quote. Please try again.")
    } finally {
      // Remove quote from processing set
      setProcessingQuotes(prev => {
        const newSet = new Set(prev)
        newSet.delete(quoteId)
        return newSet
      })
    }
    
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
        {/* Welcome Section - Responsive */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-left">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Welcome back, {user?.firstName || 'User'}!
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">
              Here's what's happening with your shipments today.
            </p>
          </div>
          <div className="flex flex-row sm:flex-row items-center space-x-2 sm:space-x-3">
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center py-2.5 sm:py-2 flex-1 sm:flex-none"
              onClick={() => (window.location.href = "/quote-request")}
            >
              <Plus className="h-4 w-4 mr-2" />
              <span className="text-sm sm:text-base">Request New Quote</span>
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefresh} 
              disabled={isRefreshing} 
              title="Refresh data"
              className="flex-shrink-0"
            >
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Stats Grid - Responsive */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {stats.map((stat, index) => {
            const IconComponent = iconMap[stat.icon as keyof typeof iconMap] || Package
            const cardTypes = ["active", "delivered", "quotes", "invoices"]
            return (
              <Card
                key={stat.title}
                className="card cursor-pointer hover:shadow-lg transition-shadow duration-200"
                onClick={() => handleStatCardClick(cardTypes[index])}
              >
                <CardContent className="p-3 sm:p-4 lg:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                    <div className="flex-1">
                      <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">{stat.title}</p>
                      <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mt-0.5 sm:mt-1">{stat.value}</p>
                      <p className="text-xs sm:text-sm text-gray-500 mt-0.5 sm:mt-1 truncate">{stat.subValue}</p>
                    </div>
                    <div className={`self-end sm:self-auto p-2 sm:p-2.5 lg:p-3 rounded-lg ${stat.bgColor}`}>
                      <IconComponent className={`h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Recent Quotes and Orders */}
        <div className="space-y-6 lg:space-y-8">
          {/* Recent Quotes - Responsive */}
          <Card className="card">
            <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-6">
              <div className="text-left">
                <CardTitle className="text-base sm:text-lg font-semibold">Recent Quotes</CardTitle>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">Quotes awaiting your decision</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleViewAllQuotes} className="flex-shrink-0">
                View All
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {quotes.length === 0 ? (
                <div className="text-center py-8 sm:py-12 px-4">
                  <div className="bg-gray-100 p-3 sm:p-4 rounded-full w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 flex items-center justify-center">
                    <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                  </div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No pending quotes</h3>
                  <p className="text-sm text-gray-500">All quotes have been reviewed</p>
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="block sm:hidden space-y-3 p-4">
                    {quotes.map((quote) => (
                      <Card key={quote.id} className="border border-gray-200">
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 truncate">{quote.vehicle}</p>
                                <p className="text-xs text-gray-500">VIN: ...{quote.vin}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-green-600">${quote.amount.toFixed(2)} CAD</p>
                                <p className={`text-xs font-medium ${quote.urgent ? "text-red-600" : "text-gray-900"}`}>
                                  {quote.expiresIn} left
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex items-center text-xs text-gray-600">
                              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                              <span className="truncate">{quote.route.from} → {quote.route.to}</span>
                            </div>
                            
                            <div className="flex flex-col space-y-2">
                              <div className="flex space-x-2">
                                <Button
                                  size="sm"
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                  onClick={() => handleAcceptQuote(quote.id)}
                                  disabled={processingQuotes.has(quote.id)}
                                >
                                  {processingQuotes.has(quote.id) ? (
                                    <>
                                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                      Accept
                                    </>
                                  ) : (
                                    'Accept'
                                  )}
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => handleRejectQuote(quote.id)}
                                  disabled={processingQuotes.has(quote.id)}
                                >
                                  {processingQuotes.has(quote.id) ? (
                                    <>
                                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                      Reject
                                    </>
                                  ) : (
                                    'Reject'
                                  )}
                                </Button>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-blue-600 hover:text-blue-800 w-full"
                                onClick={() => router.push(`/quotes/${quote.id}`)}
                              >
                                View Details
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Desktop/Tablet Table View */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Vehicle
                          </th>
                          <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Route
                          </th>
                          <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Quote
                          </th>
                          <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Expires
                          </th>
                          <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {quotes.map((quote) => (
                          <tr key={quote.id} className="hover:bg-gray-50">
                            <td className="py-4 px-4 lg:px-6">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{quote.vehicle}</p>
                                <p className="text-xs text-gray-500">VIN: ...{quote.vin}</p>
                              </div>
                            </td>
                            <td className="py-4 px-4 lg:px-6">
                              <div className="flex items-center text-sm text-gray-600">
                                <MapPin className="h-3 w-3 mr-1" />
                                {quote.route.from} → {quote.route.to}
                              </div>
                            </td>
                            <td className="py-4 px-4 lg:px-6">
                              <p className="text-sm font-bold text-green-600">${quote.amount.toFixed(2)} CAD</p>
                            </td>
                            <td className="py-4 px-4 lg:px-6">
                              <p className={`text-sm font-medium ${quote.urgent ? "text-red-600" : "text-gray-900"}`}>
                                {quote.expiresIn} left
                              </p>
                            </td>
                            <td className="py-4 px-4 lg:px-6">
                              <div className="flex items-center space-x-1 lg:space-x-2">
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 text-white text-xs lg:text-sm px-2 lg:px-3"
                                  onClick={() => handleAcceptQuote(quote.id)}
                                  disabled={processingQuotes.has(quote.id)}
                                >
                                  {processingQuotes.has(quote.id) ? (
                                    <>
                                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                      Accept
                                    </>
                                  ) : (
                                    'Accept'
                                  )}
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="text-xs lg:text-sm px-2 lg:px-3"
                                  onClick={() => handleRejectQuote(quote.id)}
                                  disabled={processingQuotes.has(quote.id)}
                                >
                                  {processingQuotes.has(quote.id) ? (
                                    <>
                                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                      Reject
                                    </>
                                  ) : (
                                    'Reject'
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-blue-600 hover:text-blue-800 text-xs lg:text-sm px-2 lg:px-3"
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
                </>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders and Notifications Grid - Responsive */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
            <div className="xl:col-span-2">
              <Card className="card">
                <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-6">
                  <CardTitle className="text-base sm:text-lg font-semibold text-left">Recent Orders</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleViewAllOrders} className="flex-shrink-0">
                    View All
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {orders.length === 0 ? (
                    <div className="text-center py-8 sm:py-12 px-4">
                      <div className="bg-gray-100 p-3 sm:p-4 rounded-full w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 flex items-center justify-center">
                        <Package className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                      </div>
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                      <p className="text-sm text-gray-500">Start by requesting a quote</p>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Card View */}
                      <div className="block sm:hidden space-y-3 p-4">
                        {orders.map((order) => (
                          <Card 
                            key={order.id} 
                            className="border border-gray-200 cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => router.push(`/orders/${order.id}`)}
                          >
                            <CardContent className="p-4">
                              <div className="space-y-3">
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-blue-600">#{order.id}</p>
                                    <p className="text-xs text-gray-500">VIN: ...{order.vin}</p>
                                  </div>
                                  <Badge className={`status-badge ${getStatusColor(order.status)} text-xs`}>
                                    {order.statusLabel}
                                  </Badge>
                                </div>
                                
                                <div>
                                  <p className="text-sm font-medium text-gray-900 truncate">{order.vehicle}</p>
                                  <div className="flex items-center text-xs text-gray-600 mt-1">
                                    <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                    <span className="truncate">{order.route}</span>
                                  </div>
                                </div>
                                
                                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                                  <span className="text-xs text-gray-500">Amount</span>
                                  <span className="text-sm font-medium text-gray-900">{order.amount}</span>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>

                      {/* Desktop/Tablet Table View */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                              <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Order
                              </th>
                              <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Vehicle
                              </th>
                              <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Route
                              </th>
                              <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Status
                              </th>
                              <th className="text-left py-3 px-4 lg:px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Amount
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {orders.map((order) => (
                              <tr
                                key={order.id}
                                className="hover:bg-gray-50 cursor-pointer"
                                onClick={() => router.push(`/orders/${order.id}`)}
                              >
                                <td className="py-4 px-4 lg:px-6">
                                  <div>
                                    <p className="text-sm font-medium text-blue-600">{order.id}</p>
                                    <p className="text-xs text-gray-500">VIN: ...{order.vin}</p>
                                  </div>
                                </td>
                                <td className="py-4 px-4 lg:px-6">
                                  <p className="text-sm font-medium text-gray-900">{order.vehicle}</p>
                                </td>
                                <td className="py-4 px-4 lg:px-6">
                                  <div className="flex items-center text-sm text-gray-600">
                                    <MapPin className="h-3 w-3 mr-1" />
                                    {order.route}
                                  </div>
                                </td>
                                <td className="py-4 px-4 lg:px-6">
                                  <Badge className={`status-badge ${getStatusColor(order.status)}`}>
                                    {order.statusLabel}
                                  </Badge>
                                </td>
                                <td className="py-4 px-4 lg:px-6">
                                  <p className="text-sm font-medium text-gray-900">{order.amount}</p>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Notifications Panel - Responsive */}
            <div>
              <Card className="card">
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="text-base sm:text-lg font-semibold text-left">Recent Updates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 sm:py-8">
                      <div className="bg-gray-100 p-3 sm:p-4 rounded-full w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 flex items-center justify-center">
                        <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                      </div>
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No recent updates</h3>
                      <p className="text-sm text-gray-500">You're all caught up!</p>
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const Icon = getNotificationIcon(notification.type)
                      const colorClasses = getNotificationColor(notification.type)
                      
                      return (
                        <div key={notification.id} className="flex items-start space-x-3 p-3 sm:p-0 rounded-lg sm:rounded-none bg-gray-50 sm:bg-transparent">
                          <div className={`p-2 rounded-full ${colorClasses} flex-shrink-0`}>
                            <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{notification.title}</p>
                            <p className="text-xs text-gray-500 line-clamp-2 sm:line-clamp-none">{notification.message}</p>
                            <p className="text-xs text-gray-400 mt-1">{formatNotificationTime(notification.createdAt)}</p>
                          </div>
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                          )}
                        </div>
                      )
                    })
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4 bg-transparent text-sm"
                    onClick={handleViewAllNotifications}
                  >
                    <span>View All Notifications</span>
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

        {/* Toast Notification - Responsive */}
        {toastMessage && (
          <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-auto bg-green-600 text-white px-4 sm:px-6 py-3 rounded-lg shadow-lg z-50 max-w-sm sm:max-w-none mx-auto sm:mx-0">
            <div className="flex items-center">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 mr-2 flex-shrink-0" />
              <span className="text-sm sm:text-base truncate">{toastMessage}</span>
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
