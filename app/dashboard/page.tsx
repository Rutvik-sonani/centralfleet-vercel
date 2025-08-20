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
  ChevronRight,
  ArrowRight,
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
        <div className="space-y-6 sm:space-y-8">
          {/* Loading skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="h-8 bg-gray-200 rounded w-48 sm:w-64 mb-2 animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded w-72 sm:w-96 animate-pulse"></div>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <div className="h-10 bg-gray-200 rounded w-28 sm:w-32 animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded w-36 sm:w-40 animate-pulse"></div>
            </div>
          </div>

          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="card">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="h-3 sm:h-4 bg-gray-200 rounded w-20 sm:w-24 mb-2 animate-pulse"></div>
                      <div className="h-6 sm:h-8 bg-gray-200 rounded w-12 sm:w-16 mb-2 animate-pulse"></div>
                      <div className="h-2 sm:h-3 bg-gray-200 rounded w-16 sm:w-20 animate-pulse"></div>
                    </div>
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-lg animate-pulse"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Content Skeleton */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <div className="xl:col-span-2">
              <Card className="card">
                <CardHeader>
                  <div className="h-5 sm:h-6 bg-gray-200 rounded w-28 sm:w-32 animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 sm:space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-14 sm:h-16 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div>
              <Card className="card">
                <CardHeader>
                  <div className="h-5 sm:h-6 bg-gray-200 rounded w-28 sm:w-32 animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 sm:space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-10 sm:h-12 bg-gray-200 rounded animate-pulse"></div>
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
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <Card className="card max-w-md w-full text-center">
            <CardContent className="p-6 sm:p-8">
              <div className="bg-red-100 p-3 sm:p-4 rounded-full w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 flex items-center justify-center">
                <Package className="h-6 w-6 sm:h-8 sm:w-8 text-red-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Unable to Load Dashboard</h2>
              <p className="text-gray-600 mb-6 text-sm sm:text-base">{error}</p>
              <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3 justify-center">
                <Button onClick={handleRefresh} disabled={isRefreshing} className="w-full sm:w-auto">
                  {isRefreshing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Try Again
                </Button>
                <Button variant="outline" onClick={() => window.location.reload()} className="w-full sm:w-auto">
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
      <div className="space-y-6 sm:space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 leading-tight">
              Welcome back, {user?.firstName || 'User'}!
            </h1>
            <p className="text-gray-600 mt-1 text-sm sm:text-base leading-relaxed">
              Here's what's happening with your shipments today.
            </p>
          </div>
          <div className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:space-x-3 sm:mt-0">
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center w-full sm:w-auto px-4 py-2 text-sm font-medium"
              onClick={() => (window.location.href = "/quote-request")}
            >
              <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">Request New Quote</span>
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefresh} 
              disabled={isRefreshing} 
              title="Refresh data" 
              className="w-full sm:w-auto px-4 py-2 text-sm font-medium"
            >
              {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" /> : <RefreshCw className="h-4 w-4 flex-shrink-0" />}
              <span className="ml-2">Refresh</span>
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {stats.map((stat, index) => {
            const IconComponent = iconMap[stat.icon as keyof typeof iconMap] || Package
            const cardTypes = ["active", "delivered", "quotes", "invoices"]
            return (
              <Card
                key={stat.title}
                className="card cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                onClick={() => handleStatCardClick(cardTypes[index])}
              >
                <CardContent className="p-3 sm:p-4 lg:p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-600 truncate leading-tight">
                        {stat.title}
                      </p>
                      <p className="text-base sm:text-lg lg:text-2xl font-bold text-gray-900 mt-1 leading-tight">
                        {stat.value}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1 truncate leading-tight">
                        {stat.subValue}
                      </p>
                    </div>
                    <div className={`p-2 sm:p-2.5 lg:p-3 rounded-lg ${stat.bgColor} flex-shrink-0`}>
                      <IconComponent className={`h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Recent Quotes and Orders */}
        <div className="space-y-4 sm:space-y-6 lg:space-y-8">
          {/* Recent Quotes */}
          <Card className="card">
            <CardHeader className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">Recent Quotes</CardTitle>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed">Quotes awaiting your decision</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleViewAllQuotes} className="w-full sm:w-auto flex-shrink-0">
                <span className="truncate">View All</span>
                <ArrowRight className="h-3 w-3 ml-1 flex-shrink-0" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {quotes.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <div className="bg-gray-100 p-3 sm:p-4 rounded-full w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 flex items-center justify-center">
                    <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                  </div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No pending quotes</h3>
                  <p className="text-gray-500 text-sm sm:text-base">All quotes have been reviewed</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  {isMobile ? (
                    // Mobile view for quotes
                    <div className="space-y-3 p-4">
                      {quotes.map((quote) => (
                        <div key={quote.id} className="border border-gray-200 rounded-lg p-4 space-y-3 bg-white hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate leading-tight">{quote.vehicle}</p>
                              <p className="text-xs text-gray-500 mt-0.5">VIN: ...{quote.vin}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-bold text-green-600">${quote.amount.toFixed(2)}</p>
                              <p className="text-xs text-gray-500">CAD</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center text-sm text-gray-600">
                            <MapPin className="h-3 w-3 mr-2 flex-shrink-0 text-gray-400" />
                            <span className="truncate text-xs">{quote.route.from} → {quote.route.to}</span>
                          </div>
                          
                          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                            <p className={`text-xs font-medium ${quote.urgent ? "text-red-600" : "text-gray-700"}`}>
                              <Clock className="h-3 w-3 inline mr-1" />
                              {quote.expiresIn} left
                            </p>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1.5 h-auto min-h-[28px] font-medium"
                                onClick={() => handleAcceptQuote(quote.id)}
                                disabled={processingQuotes.has(quote.id)}
                              >
                                {processingQuotes.has(quote.id) ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  'Accept'
                                )}
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleRejectQuote(quote.id)}
                                disabled={processingQuotes.has(quote.id)}
                                className="text-xs px-3 py-1.5 h-auto min-h-[28px] font-medium border-gray-300"
                              >
                                {processingQuotes.has(quote.id) ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  'Reject'
                                )}
                              </Button>
                            </div>
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 text-xs w-full py-2 font-medium"
                            onClick={() => router.push(`/quotes/${quote.id}`)}
                          >
                            View Details
                            <ChevronRight className="h-3 w-3 ml-1" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Desktop table view for quotes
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
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders and Notifications Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <div className="xl:col-span-2">
              <Card className="card">
                <CardHeader className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">Recent Orders</CardTitle>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">Your latest shipment activity</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleViewAllOrders} className="w-full sm:w-auto flex-shrink-0">
                    <span className="truncate">View All</span>
                    <ArrowRight className="h-3 w-3 ml-1 flex-shrink-0" />
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {isMobile ? (
                    // Mobile view for orders
                    <div className="space-y-3 p-4">
                      {orders.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                            <Package className="h-8 w-8 text-gray-400" />
                          </div>
                          <h3 className="text-base font-medium text-gray-900 mb-2">No orders found</h3>
                          <p className="text-gray-500 text-sm leading-relaxed">Start by requesting a quote</p>
                        </div>
                      ) : (
                        orders.map((order) => (
                          <div 
                            key={order.id} 
                            className="border border-gray-200 rounded-lg p-4 space-y-3 cursor-pointer hover:bg-gray-50 hover:shadow-md transition-all duration-200 bg-white"
                            onClick={() => router.push(`/orders/${order.id}`)}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-blue-600 truncate">{order.id}</p>
                                <p className="text-xs text-gray-500 mt-0.5">VIN: ...{order.vin}</p>
                              </div>
                              <Badge className={`status-badge ${getStatusColor(order.status)} text-xs px-2 py-1 flex-shrink-0`}>
                                {order.statusLabel}
                              </Badge>
                            </div>
                            
                            <div className="space-y-2">
                              <p className="text-sm font-medium text-gray-900 leading-tight">{order.vehicle}</p>
                              
                              <div className="flex items-center text-xs text-gray-600">
                                <MapPin className="h-3 w-3 mr-2 flex-shrink-0 text-gray-400" />
                                <span className="truncate">{order.route}</span>
                              </div>
                              
                              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                <p className="text-sm font-semibold text-gray-900">{order.amount}</p>
                                <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    // Desktop table view for orders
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
                          {orders.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-12 text-center">
                                <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                                  <Package className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
                                <p className="text-gray-500">Start by requesting a quote</p>
                              </td>
                            </tr>
                          ) : (
                            orders.map((order) => (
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
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Notifications Panel */}
            <div>
              <Card className="card">
                <CardHeader className="px-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">Recent Updates</CardTitle>
                    {notificationCount > 0 && (
                      <Badge className="bg-red-500 text-white text-xs px-2 py-1">
                        {notificationCount}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4 px-4 sm:px-6">
                  {notifications.length === 0 ? (
                    <div className="text-center py-8 sm:py-10">
                      <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <Bell className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-base font-medium text-gray-900 mb-2">No recent updates</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">You're all caught up!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map((notification) => {
                        const Icon = getNotificationIcon(notification.type)
                        const colorClasses = getNotificationColor(notification.type)
                        
                        return (
                          <div key={notification.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => handleNotificationClick(notification)}>
                            <div className={`p-2 rounded-full ${colorClasses} flex-shrink-0`}>
                              <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate leading-tight">{notification.title}</p>
                              <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 leading-relaxed">{notification.message}</p>
                              <p className="text-xs text-gray-400 mt-1">{formatNotificationTime(notification.createdAt)}</p>
                            </div>
                            {!notification.isRead && (
                              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4 bg-transparent hover:bg-gray-50 font-medium"
                    onClick={handleViewAllNotifications}
                  >
                    <span className="truncate">View All Notifications</span>
                    <ArrowRight className="h-3 w-3 ml-1 flex-shrink-0" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md bg-green-600 text-white px-4 sm:px-6 py-3 rounded-lg shadow-xl z-50 animate-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <span className="text-sm sm:text-base leading-relaxed flex-1">{toastMessage}</span>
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
