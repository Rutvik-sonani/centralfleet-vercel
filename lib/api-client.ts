// API client utilities for dashboard integration

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Helper function to get user email from auth token (client-side) - kept for other modules
function getUserEmailFromToken(): string | null {
  try {
    // Get auth token from cookie
    const authToken = document.cookie
      .split('; ')
      .find(row => row.startsWith('auth-token='))
      ?.split('=')[1]

    if (!authToken) {
      // Try localStorage as fallback
      const storedToken = localStorage.getItem('central-fleet-token')
      if (storedToken) {
        const payload = JSON.parse(atob(storedToken.split('.')[1]))
        return payload.email || null
      }
      return null
    }

    // Decode JWT payload
    const payload = JSON.parse(atob(authToken.split('.')[1]))
    return payload.email || null
  } catch (error) {
    console.error('Error getting email from token:', error)
    return null
  }
}

// Helper function to get user ID via API call - kept for other modules
async function getUserIdFromEmail(email: string): Promise<number | null> {
  try {
    const response = await fetch('/api/profile/me', {
      credentials: 'include'
    })
    
    if (!response.ok) {
      console.error('Failed to get user profile - authentication required')
      return null
    }
    
    const data = await response.json()
    return data.user?.id ? parseInt(data.user.id) : null
  } catch (error) {
    console.error('Error getting user ID from email:', error)
    return null
  }
}

// Quotes API functions
export async function fetchQuotesSummary(): Promise<ApiResponse<any>> {
  try {
    const email = getUserEmailFromToken()
    if (!email) {
      return { success: false, error: 'Authentication failed' }
    }

    const userId = await getUserIdFromEmail(email)
    if (!userId) {
      return { success: false, error: 'Failed to get user information' }
    }

    const response = await fetch(`/api/quotes?user_id=${userId}&summary=true`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch quotes summary' }
    }
    
    return { success: true, data: data.summary }
  } catch (error) {
    console.error('Error fetching quotes summary:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function fetchRecentQuotes(limit: number = 5): Promise<ApiResponse<any[]>> {
  try {
    const email = getUserEmailFromToken()
    if (!email) {
      return { success: false, error: 'Authentication failed' }
    }

    const userId = await getUserIdFromEmail(email)
    if (!userId) {
      return { success: false, error: 'Failed to get user information' }
    }

    const response = await fetch(`/api/quotes?user_id=${userId}&status=sent`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch quotes' }
    }
    
    // Take only the first 'limit' quotes and format them for the UI
    const recentQuotes = (data.quotes || []).slice(0, limit).map((quote: any) => ({
      id: quote.quote_id,
      vehicle: `${quote.vehicles?.[0]?.year} ${quote.vehicles?.[0]?.make} ${quote.vehicles?.[0]?.model}`,
      vin: quote.vehicles?.[0]?.vin?.slice(-6) || 'N/A',
      route: {
        from: `${quote.pickup_city}, ${quote.pickup_state}`,
        to: `${quote.delivery_city}, ${quote.delivery_state}`
      },
      amount: quote.total_price || 0,
      expiresIn: quote.valid_until ? calculateTimeLeft(quote.valid_until) : 'No expiry',
      urgent: quote.valid_until ? isUrgent(quote.valid_until) : false
    }))
    
    return { success: true, data: recentQuotes }
  } catch (error) {
    console.error('Error fetching recent quotes:', error)
    return { success: false, error: 'Network error' }
  }
}

// Quote actions
export async function acceptQuote(quoteId: string): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`/api/quotes/${quoteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        status: 'accepted'
      })
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to accept quote' }
    }
    
    return { success: true, data: data.quote }
  } catch (error) {
    console.error('Error accepting quote:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function rejectQuote(quoteId: string): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`/api/quotes/${quoteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        status: 'rejected'
      })
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to reject quote' }
    }
    
    return { success: true, data: data.quote }
  } catch (error) {
    console.error('Error rejecting quote:', error)
    return { success: false, error: 'Network error' }
  }
}

// Orders API functions
export async function fetchOrdersSummary(): Promise<ApiResponse<any>> {
  try {
    const email = getUserEmailFromToken()
    if (!email) {
      return { success: false, error: 'Authentication failed' }
    }

    const userId = await getUserIdFromEmail(email)
    if (!userId) {
      return { success: false, error: 'Failed to get user information' }
    }

    const response = await fetch(`/api/orders?user_id=${userId}&summary=true`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch orders summary' }
    }
    
    return { success: true, data: data.summary }
  } catch (error) {
    console.error('Error fetching orders summary:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function fetchRecentOrders(limit: number = 5): Promise<ApiResponse<any[]>> {
  try {
    const email = getUserEmailFromToken()
    if (!email) {
      return { success: false, error: 'Authentication failed' }
    }

    const userId = await getUserIdFromEmail(email)
    if (!userId) {
      return { success: false, error: 'Failed to get user information' }
    }

    const response = await fetch(`/api/orders?user_id=${userId}`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch orders' }
    }
    
    // Take only the first 'limit' orders and format them for the UI
    const recentOrders = (data.orders || []).slice(0, limit).map((order: any) => {
      // Get vehicle info from either the individual vehicle field or the quote vehicles array
      const vehicle = order.vehicle || order.quote?.vehicles?.[0]
      const vehicleDisplay = vehicle 
        ? `${vehicle.year || ''} ${vehicle.make || ''} ${vehicle.model || ''}`.trim()
        : 'Vehicle info not available'
      
      // Get route info from quote or use placeholder
      const route = order.quote 
        ? `${order.quote.pickupCity || order.quote.pickup_city || 'Unknown'}, ${order.quote.pickupState || order.quote.pickup_state || ''} → ${order.quote.deliveryCity || order.quote.delivery_city || 'Unknown'}, ${order.quote.deliveryState || order.quote.delivery_state || ''}`
        : 'Route info not available'
      
      // Get amount from quote or order
      const amount = order.quote?.totalPrice || order.quote?.total_price || order.totalAmount || order.amount
      const amountDisplay = amount ? `$${amount}` : 'N/A'
      
      return {
        id: order.order_id,
        vehicle: vehicleDisplay,
        vin: vehicle?.vin?.slice(-6) || 'N/A',
        route: route,
        status: order.status,
        statusLabel: formatOrderStatus(order.status),
        date: order.created_at ? new Date(order.created_at).toISOString().split('T')[0] : '',
        amount: amountDisplay
      }
    })
    
    return { success: true, data: recentOrders }
  } catch (error) {
    console.error('Error fetching recent orders:', error)
    return { success: false, error: 'Network error' }
  }
}

// Invoices API functions
export async function fetchInvoicesSummary(): Promise<ApiResponse<any>> {
  try {
    const email = getUserEmailFromToken()
    if (!email) {
      return { success: false, error: 'Authentication failed' }
    }

    const userId = await getUserIdFromEmail(email)
    if (!userId) {
      return { success: false, error: 'Failed to get user information' }
    }

    const response = await fetch(`/api/invoices?user_id=${userId}&summary=true`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch invoices summary' }
    }
    
    return { success: true, data: data.summary }
  } catch (error) {
    console.error('Error fetching invoices summary:', error)
    return { success: false, error: 'Network error' }
  }
}

// Notifications API functions
export async function fetchNotifications(filters: {
  type?: string
  status?: string
  limit?: number
  offset?: number
  search?: string
} = {}): Promise<ApiResponse<any[]>> {
  try {
    const params = new URLSearchParams()
    if (filters.type) params.append('type', filters.type)
    if (filters.status) params.append('status', filters.status)
    if (filters.limit) params.append('limit', filters.limit.toString())
    if (filters.offset) params.append('offset', filters.offset.toString())
    if (filters.search) params.append('search', filters.search)

    const response = await fetch(`/api/notifications?${params}`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch notifications' }
    }
    
    return { success: true, data: data.notifications || [], total: data.total }
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function markNotificationAsRead(notificationId: number, isRead: boolean = true): Promise<ApiResponse<any>> {
  try {
    const response = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ notificationId, isRead })
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to update notification' }
    }
    
    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error updating notification:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function markAllNotificationsAsRead(): Promise<ApiResponse<any>> {
  try {
    const response = await fetch('/api/notifications?action=mark_all_read', {
      method: 'PATCH',
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to mark all notifications as read' }
    }
    
    return { success: true, data }
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function deleteNotification(notificationId: number): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`/api/notifications?id=${notificationId}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to delete notification' }
    }
    
    return { success: true, data }
  } catch (error) {
    console.error('Error deleting notification:', error)
    return { success: false, error: 'Network error' }
  }
}

export async function createNotification(notificationData: {
  type: string
  title: string
  message: string
  isImportant?: boolean
  relatedOrderId?: string
  relatedInvoiceId?: string
  actionUrl?: string
}): Promise<ApiResponse<any>> {
  try {
    const response = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(notificationData)
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to create notification' }
    }
    
    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error creating notification:', error)
    return { success: false, error: 'Network error' }
  }
}

// Helper functions
function calculateTimeLeft(validUntil: string): string {
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  
  if (diff <= 0) return 'Expired'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  if (days > 0) return `${days} day${days === 1 ? '' : 's'}`
  if (hours > 0) return `${hours} hour${hours === 1 ? '' : 's'}`
  return 'Less than 1 hour'
}

function isUrgent(validUntil: string): boolean {
  const now = new Date()
  const expiry = new Date(validUntil)
  const diff = expiry.getTime() - now.getTime()
  const hoursLeft = diff / (1000 * 60 * 60)
  
  return hoursLeft <= 24 // Consider urgent if less than 24 hours left
}

function formatOrderStatus(status: string): string {
  switch (status?.toLowerCase()) {
    case 'pending': return 'Pending'
    case 'confirmed': return 'Confirmed'
    case 'in_transit': return 'In Transit'
    case 'delivered': return 'Delivered'
    case 'cancelled': return 'Cancelled'
    default: return status || 'Unknown'
  }
}

// Enhanced order details API function
export async function fetchEnhancedOrderDetails(orderId: string): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`/api/orders/${orderId}?enhanced=true`, {
      credentials: 'include'
    })
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to fetch order details' }
    }
    
    return { success: true, data: data.order }
  } catch (error) {
    console.error('Error fetching enhanced order details:', error)
    return { success: false, error: 'Network error' }
  }
}

// Order actions
export async function updateOrderStatus(orderId: string, statusData: {
  status?: string
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  tracking_number?: string
  estimated_pickup_date?: string
  actual_pickup_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
}): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(statusData)
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to update order' }
    }
    
    return { success: true, data: data.order }
  } catch (error) {
    console.error('Error updating order status:', error)
    return { success: false, error: 'Network error' }
  }
}

// Dashboard stats aggregation
export async function fetchDashboardStats(): Promise<ApiResponse<any>> {
  try {
    const [quotesResult, ordersResult, invoicesResult] = await Promise.all([
      fetchQuotesSummary(),
      fetchOrdersSummary(),
      fetchInvoicesSummary()
    ])

    if (!quotesResult.success || !ordersResult.success || !invoicesResult.success) {
      return { 
        success: false, 
        error: 'Failed to fetch dashboard statistics' 
      }
    }

    const stats = [
      {
        title: "Active Shipments",
        value: ordersResult.data?.active_orders || "0",
        subValue: ordersResult.data?.total_value ? `$${ordersResult.data.total_value}` : "$0",
        icon: "Package",
        color: "text-blue-600",
        bgColor: "bg-blue-50",
      },
      {
        title: "Delivered This Month",
        value: ordersResult.data?.delivered_orders || "0",
        subValue: ordersResult.data?.growth_percentage ? `+${ordersResult.data.growth_percentage}% vs last month` : "No data",
        icon: "CheckCircle",
        color: "text-green-600",
        bgColor: "bg-green-50",
      },
      {
        title: "Pending Quotes",
        value: quotesResult.data?.pending_quotes || "0",
        subValue: "Awaiting approval",
        icon: "Clock",
        color: "text-orange-600",
        bgColor: "bg-orange-50",
      },
      {
        title: "Outstanding Invoices",
        value: invoicesResult.data?.unpaid_amount ? `$${invoicesResult.data.unpaid_amount}` : "$0",
        subValue: `${invoicesResult.data?.unpaid_count || 0} invoices due`,
        icon: "DollarSign",
        color: "text-red-600",
        bgColor: "bg-red-50",
      },
    ]

    return { success: true, data: stats }
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return { success: false, error: 'Network error' }
  }
}