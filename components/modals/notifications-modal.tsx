"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  CheckCircle,
  Clock,
  Package,
  DollarSign,
  Truck,
  FileText,
  Bell,
  Search,
  X,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react"
import { 
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
} from "@/lib/api-client"
import { MobileContainer, TouchTarget, MobileScrollArea, MobileSheet, MobileListItem, MobileInput, useMobileOptimizations } from "@/components/ui/mobile-optimizations"

interface Notification {
  id: string
  type: "order_update" | "payment" | "quote" | "delivery" | "system" | "reminder"
  title: string
  message: string
  timestamp: string
  isRead: boolean
  isImportant: boolean
  relatedOrderId?: string
  relatedInvoiceId?: string
  actionUrl?: string
}

interface NotificationsModalProps {
  isOpen: boolean
  onClose: () => void
  onNotificationClick?: (notification: Notification) => void
}

// Sample notifications data
const sampleNotifications: Notification[] = [
  {
    id: "notif-001",
    type: "payment",
    title: "Payment Received",
    message: "Payment for Order CF-2025-001234 has been processed successfully",
    timestamp: "2025-03-21T10:30:00Z",
    isRead: false,
    isImportant: true,
    relatedOrderId: "CF-2025-001234",
    actionUrl: "/orders/CF-2025-001234",
  },
  {
    id: "notif-002",
    type: "delivery",
    title: "Order Delivered",
    message: "CF-2025-001235 has been delivered to Calgary, AB",
    timestamp: "2025-03-21T08:15:00Z",
    isRead: false,
    isImportant: true,
    relatedOrderId: "CF-2025-001235",
    actionUrl: "/orders/CF-2025-001235",
  },
  {
    id: "notif-003",
    type: "reminder",
    title: "Payment Reminder",
    message: "Invoice INV-2025-001235 is due in 3 days ($1,450.00)",
    timestamp: "2025-03-20T09:00:00Z",
    isRead: true,
    isImportant: false,
    relatedInvoiceId: "INV-2025-001235",
    actionUrl: "/invoices/INV-2025-001235",
  },
  {
    id: "notif-004",
    type: "quote",
    title: "Quote Approved",
    message: "Your quote for CF-2025-001238 has been approved and is ready for pickup",
    timestamp: "2025-03-20T14:20:00Z",
    isRead: true,
    isImportant: false,
    relatedOrderId: "CF-2025-001238",
    actionUrl: "/orders/CF-2025-001238",
  },
  {
    id: "notif-005",
    type: "order_update",
    title: "Shipment In Transit",
    message: "Your Tesla Model 3 is now in transit from Ottawa to Saskatoon",
    timestamp: "2025-03-20T11:45:00Z",
    isRead: true,
    isImportant: false,
    relatedOrderId: "CF-2025-001238",
    actionUrl: "/orders/CF-2025-001238",
  },
  {
    id: "notif-006",
    type: "quote",
    title: "New Quote Available",
    message: "We've received competitive quotes for your BMW X5 transport request",
    timestamp: "2025-03-19T16:30:00Z",
    isRead: true,
    isImportant: false,
    relatedOrderId: "CF-2025-001237",
    actionUrl: "/orders/CF-2025-001237",
  },
  {
    id: "notif-007",
    type: "system",
    title: "Account Security Update",
    message: "Your account security settings have been updated successfully",
    timestamp: "2025-03-19T13:15:00Z",
    isRead: true,
    isImportant: false,
    actionUrl: "/profile",
  },
  {
    id: "notif-008",
    type: "reminder",
    title: "Quote Expiring Soon",
    message: "Your quote for Order CF-2025-001236 expires in 2 days",
    timestamp: "2025-03-19T10:00:00Z",
    isRead: true,
    isImportant: false,
    relatedOrderId: "CF-2025-001236",
    actionUrl: "/orders/CF-2025-001236",
  },
]

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "payment":
      return DollarSign
    case "delivery":
      return CheckCircle
    case "order_update":
      return Truck
    case "quote":
      return FileText
    case "reminder":
      return Clock
    case "system":
      return Bell
    default:
      return Package
  }
}

const getNotificationColor = (type: string) => {
  switch (type) {
    case "payment":
      return "text-green-600 bg-green-100"
    case "delivery":
      return "text-green-600 bg-green-100"
    case "order_update":
      return "text-blue-600 bg-blue-100"
    case "quote":
      return "text-purple-600 bg-purple-100"
    case "reminder":
      return "text-orange-600 bg-orange-100"
    case "system":
      return "text-gray-600 bg-gray-100"
    default:
      return "text-gray-600 bg-gray-100"
  }
}

const formatTimestamp = (timestamp: string) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

  if (diffInHours < 1) {
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    return `${diffInMinutes} minutes ago`
  } else if (diffInHours < 24) {
    return `${diffInHours} hours ago`
  } else {
    const diffInDays = Math.floor(diffInHours / 24)
    return `${diffInDays} days ago`
  }
}

export default function NotificationsModal({ isOpen, onClose, onNotificationClick }: NotificationsModalProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { isMobile } = useMobileOptimizations()

  // Load notifications when modal opens
  useEffect(() => {
    if (isOpen) {
      loadNotifications()
    }
  }, [isOpen, typeFilter, statusFilter, searchTerm])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      setError(null)
      
      console.log('Loading notifications with filters:', { typeFilter, statusFilter, searchTerm })
      
      const result = await fetchNotifications({
        type: typeFilter !== "all" ? typeFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: searchTerm || undefined
      })
      
      console.log('Notification API result:', result)
      
      if (result.success) {
        // Transform API data to match component interface
        const transformedNotifications = (result.data || []).map((n: any) => ({
          id: n.id.toString(),
          type: n.type,
          title: n.title,
          message: n.message,
          timestamp: n.createdAt,
          isRead: n.isRead,
          isImportant: n.isImportant,
          relatedOrderId: n.relatedOrderId,
          relatedInvoiceId: n.relatedInvoiceId,
          actionUrl: n.actionUrl
        }))
        console.log('Transformed notifications:', transformedNotifications)
        setNotifications(transformedNotifications)
      } else {
        setError(result.error || 'Failed to load notifications')
        // Fallback to sample data if API fails
        console.log('API failed, using sample data:', result.error)
        setNotifications(sampleNotifications)
      }
    } catch (err) {
      setError('Failed to load notifications')
      // Fallback to sample data if API fails
      console.log('API request failed, using sample data:', err)
      setNotifications(sampleNotifications)
    } finally {
      setLoading(false)
    }
  }

  // Filter notifications based on search and filters
  const filteredNotifications = notifications.filter((notification) => {
    const matchesSearch = searchTerm
      ? notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notification.message.toLowerCase().includes(searchTerm.toLowerCase())
      : true

    const matchesType = typeFilter === "all" || notification.type === typeFilter
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "unread" && !notification.isRead) ||
      (statusFilter === "read" && notification.isRead) ||
      (statusFilter === "important" && notification.isImportant)

    return matchesSearch && matchesType && matchesStatus
  })

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read if not already read
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(parseInt(notification.id), true)
        setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)))
      } catch (error) {
        console.error('Failed to mark notification as read:', error)
      }
    }

    if (onNotificationClick) {
      onNotificationClick(notification)
    }

    // Navigate to related page if available
    if (notification.actionUrl) {
      onClose()
      window.location.href = notification.actionUrl
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(parseInt(notificationId), true)
      setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)))
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }

  const handleMarkAsUnread = async (notificationId: string) => {
    try {
      await markNotificationAsRead(parseInt(notificationId), false)
      setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, isRead: false } : n)))
    } catch (error) {
      console.error('Failed to mark notification as unread:', error)
    }
  }

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await deleteNotification(parseInt(notificationId))
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    }
  }

  const handleBulkDelete = () => {
    if (selectedNotifications.length > 0) {
      setNotifications((prev) => prev.filter((n) => !selectedNotifications.includes(n.id)))
      setSelectedNotifications([])
    }
  }

  const handleSelectNotification = (notificationId: string) => {
    setSelectedNotifications((prev) =>
      prev.includes(notificationId) ? prev.filter((id) => id !== notificationId) : [...prev, notificationId],
    )
  }

  const clearFilters = () => {
    setSearchTerm("")
    setTypeFilter("all")
    setStatusFilter("all")
  }

  // Mobile version using MobileSheet
  if (isMobile) {
    return (
      <MobileSheet 
        isOpen={isOpen} 
        onClose={onClose} 
        title={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
      >
        <MobileContainer className="space-y-4">
          {/* Mobile Search */}
          <MobileInput
            placeholder="Search notifications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {/* Mobile Filters */}
          <div className="flex gap-2">
            <div className="flex-1">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="order_update">Orders</SelectItem>
                  <SelectItem value="payment">Payments</SelectItem>
                  <SelectItem value="quote">Quotes</SelectItem>
                  <SelectItem value="delivery">Deliveries</SelectItem>
                  <SelectItem value="reminder">Reminders</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="unread">Unread</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="important">Important</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Mobile Actions */}
          {unreadCount > 0 && (
            <TouchTarget
              onClick={handleMarkAllAsRead}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 flex items-center justify-center font-medium"
              size="lg"
            >
              Mark All Read ({unreadCount})
            </TouchTarget>
          )}

          {/* Mobile Notifications List */}
          <MobileScrollArea className="max-h-[60vh]">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading notifications...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="text-center py-12">
                <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
                <p className="text-gray-500">You're all caught up!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredNotifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type)
                  const colorClasses = getNotificationColor(notification.type)

                  return (
                    <MobileListItem
                      key={notification.id}
                      interactive
                      onTap={() => handleNotificationClick(notification)}
                      className={`bg-white border rounded-lg ${
                        !notification.isRead ? "border-blue-200 bg-blue-50" : "border-gray-200"
                      }`}
                    >
                      <div className="flex items-start space-x-3 p-1">
                        {/* Icon */}
                        <div className={`p-2 rounded-full ${colorClasses} flex-shrink-0 mt-1`}>
                          <Icon className="h-4 w-4" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <h4 className={`text-sm font-medium ${
                                !notification.isRead ? "text-gray-900" : "text-gray-700"
                              }`}>
                                {notification.title}
                              </h4>
                              {!notification.isRead && (
                                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                              )}
                            </div>
                            <TouchTarget
                              onClick={(e) => {
                                e.stopPropagation()
                                notification.isRead
                                  ? handleMarkAsUnread(notification.id)
                                  : handleMarkAsRead(notification.id)
                              }}
                              className="p-2"
                              size="sm"
                            >
                              {notification.isRead ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </TouchTarget>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-400">{formatTimestamp(notification.timestamp)}</span>
                            {notification.isImportant && (
                              <Badge className="bg-red-100 text-red-800 text-xs px-1.5 py-0.5">Important</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </MobileListItem>
                  )
                })}
              </div>
            )}
          </MobileScrollArea>
        </MobileContainer>
      </MobileSheet>
    )
  }

  // Desktop version
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <DialogTitle className="text-2xl font-bold text-gray-900">Notifications</DialogTitle>
              {unreadCount > 0 && (
                <Badge className="bg-red-500 text-white px-2 py-1 text-xs">{unreadCount} unread</Badge>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={handleMarkAllAsRead}>
                  Mark All Read
                </Button>
              )}
              <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </DialogClose>
            </div>
          </div>
        </DialogHeader>

        {/* Filters */}
        <Card className="border-gray-200">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search notifications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="sm:w-40">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="order_update">Order Updates</SelectItem>
                    <SelectItem value="payment">Payments</SelectItem>
                    <SelectItem value="quote">Quotes</SelectItem>
                    <SelectItem value="delivery">Deliveries</SelectItem>
                    <SelectItem value="reminder">Reminders</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:w-40">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="unread">Unread</SelectItem>
                    <SelectItem value="read">Read</SelectItem>
                    <SelectItem value="important">Important</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(searchTerm || typeFilter !== "all" || statusFilter !== "all") && (
                <Button variant="outline" onClick={clearFilters} className="flex items-center">
                  <X className="h-4 w-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>
            {(searchTerm || typeFilter !== "all" || statusFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredNotifications.length} of {notifications.length} notifications
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedNotifications.length > 0 && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-orange-900">
                  {selectedNotifications.length} notification{selectedNotifications.length !== 1 ? "s" : ""} selected
                </span>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={handleBulkDelete}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Selected
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setSelectedNotifications([])}>
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error Display */}
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <div className="flex items-center text-red-700">
                <X className="h-4 w-4 mr-2" />
                <span className="text-sm">{error}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <Card className="border-gray-200">
              <CardContent className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading notifications...</p>
              </CardContent>
            </Card>
          ) : filteredNotifications.length === 0 ? (
            <Card className="border-gray-200">
              <CardContent className="text-center py-12">
                <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications found</h3>
                <p className="text-gray-500 mb-6">
                  {searchTerm || typeFilter !== "all" || statusFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "You're all caught up! New notifications will appear here."}
                </p>
                {(searchTerm || typeFilter !== "all" || statusFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {filteredNotifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type)
                const colorClasses = getNotificationColor(notification.type)
                const isSelected = selectedNotifications.includes(notification.id)

                return (
                  <Card
                    key={notification.id}
                    className={`border transition-all duration-200 hover:shadow-md cursor-pointer ${
                      !notification.isRead ? "border-blue-200 bg-blue-50" : "border-gray-200"
                    } ${isSelected ? "ring-2 ring-blue-500" : ""}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-4">
                        {/* Selection Checkbox */}
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectNotification(notification.id)}
                          className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          onClick={(e) => e.stopPropagation()}
                        />

                        {/* Icon */}
                        <div className={`p-2 rounded-full ${colorClasses} flex-shrink-0`}>
                          <Icon className="h-4 w-4" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0" onClick={() => handleNotificationClick(notification)}>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <h4
                                  className={`text-sm font-medium ${
                                    !notification.isRead ? "text-gray-900" : "text-gray-700"
                                  }`}
                                >
                                  {notification.title}
                                </h4>
                                {notification.isImportant && (
                                  <Badge className="bg-red-100 text-red-800 text-xs px-1.5 py-0.5">Important</Badge>
                                )}
                                {!notification.isRead && <div className="w-2 h-2 bg-blue-600 rounded-full"></div>}
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                              <div className="flex items-center space-x-4 mt-2">
                                <span className="text-xs text-gray-400">{formatTimestamp(notification.timestamp)}</span>
                                {notification.relatedOrderId && (
                                  <span className="text-xs text-blue-600">Order: {notification.relatedOrderId}</span>
                                )}
                                {notification.relatedInvoiceId && (
                                  <span className="text-xs text-green-600">
                                    Invoice: {notification.relatedInvoiceId}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center space-x-1 ml-4">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  notification.isRead
                                    ? handleMarkAsUnread(notification.id)
                                    : handleMarkAsRead(notification.id)
                                }}
                                title={notification.isRead ? "Mark as unread" : "Mark as read"}
                              >
                                {notification.isRead ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteNotification(notification.id)
                                }}
                                title="Delete notification"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {filteredNotifications.length} of {notifications.length} notifications
            </span>
            <div className="flex space-x-4">
              <Button variant="ghost" size="sm" onClick={() => (window.location.href = "/profile")}>
                Notification Settings
              </Button>
              <Button variant="ghost" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
