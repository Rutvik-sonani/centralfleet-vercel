// Frontend API utility functions for orders
export interface Order {
  id: number
  order_id: string
  orderId: string
  quote_id: number
  quoteId?: number
  user_id: number
  userId?: number
  vehicle_id?: number
  vehicleId?: number
  status: string
  carrier_name?: string
  carrier_contact?: string
  carrier_phone?: string
  carrier_email?: string
  tracking_number?: string
  estimated_pickup_date?: string
  actual_pickup_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
  created_at: string
  updated_at: string
  createdAt?: string
  updatedAt?: string
  // Pricing and margin fields
  margin?: number
  marginPercentage?: number
  carrierCost?: number
  carrierCostPerVehicle?: number
  customerPrice?: number
  quote?: {
    id: number
    quoteId: string
    pickupAddress: string
    pickupCity: string
    pickupState: string
    pickupZip: string
    deliveryAddress: string
    deliveryCity: string
    deliveryState: string
    deliveryZip: string
    totalPrice?: number
    pickupContactName?: string
    pickupContactPhone?: string
    deliveryContactName?: string
    deliveryContactPhone?: string
    vehicles?: Array<{
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }>
  }
  vehicle?: {
    id: number
    year: number
    make: string
    model: string
    vin?: string
    condition: string
    transportType: string
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  carrier?: {
    id: string
    name: string
    contactName: string
    contactPhone: string
    contactEmail: string
  }
  invoice?: {
    id: number
    invoiceNumber: string
    number: string
    status: string
    paymentStatus: "unpaid" | "paid" | "processing" | "overdue"
    invoiceStatus: "unsent" | "sent" | "completed" | "overdue"
    amountDue: number
    amountPaid?: number
    dueDate: string
    sentDate?: string
    paidDate?: string
    paymentMethod?: string
    paymentNotes?: string
  }
}

export async function getOrders(
  userId: number, 
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
    quote_id?: string
    organizationId?: string
  }
): Promise<{ orders: Order[]; total: number }> {
  try {
    const params = new URLSearchParams({
      user_id: userId.toString()
    })
    if (options?.organizationId) params.append('organization_id', options.organizationId)
    
    if (status) {
      params.append('status', status)
    }
    
    if (options?.limit) {
      params.append('limit', options.limit.toString())
    }
    
    if (options?.offset) {
      params.append('offset', options.offset.toString())
    }
    
    if (options?.search) {
      params.append('search', options.search)
    }
    
    if (options?.quote_id) {
      params.append('quote', options.quote_id)
    }
    
    const response = await fetch(`/api/orders?${params}`, {
      credentials: 'include',
      cache: 'no-store'
    })
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch orders')
    }
    
    return {
      orders: result.orders || [],
      total: result.total || result.orders?.length || 0
    }
  } catch (error) {
    console.error('Error fetching orders:', error)
    return { orders: [], total: 0 }
  }
}

export async function getOrderSummary(userId: number, filters?: {
  quote_id?: string
  status?: string
  search?: string
  organizationId?: string
}) {
  try {
    const params = new URLSearchParams({
      user_id: userId.toString(),
      summary: 'true'
    })
    if (filters?.organizationId) params.append('organization_id', filters.organizationId)
    
    // Add filters to params
    if (filters?.quote_id) {
      params.append('quote', filters.quote_id)
    }
    
    if (filters?.status) {
      params.append('status', filters.status)
    }
    
    if (filters?.search) {
      params.append('search', filters.search)
    }
    
    const response = await fetch(`/api/orders?${params}`, {
      credentials: 'include',
      cache: 'no-store'
    })
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch order summary')
    }
    
    return result.summary
  } catch (error) {
    console.error('Error fetching order summary:', error)
    return {
      total_orders: 0,
      pending_orders: 0,
      confirmed_orders: 0,
      in_transit_orders: 0,
      active_orders: 0,
      delivered_orders: 0,
      delivered_today: 0,
      delivered_this_month: 0,
      on_time_rate: null,
      orders_this_month: 0
    }
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const response = await fetch(`/api/orders/${orderId}`)
    const result = await response.json()
    
    if (!response.ok) {
      if (response.status === 404) {
        return null
      }
      throw new Error(result.error || 'Failed to fetch order')
    }
    
    return result.order
  } catch (error) {
    console.error('Error fetching order:', error)
    return null
  }
}

export async function updateOrderStatus(
  orderId: string,
  updateData: {
    status?: string
    tracking_number?: string
    estimated_pickup_date?: string
    actual_pickup_date?: string
    estimated_delivery_date?: string
    actual_delivery_date?: string
  }
): Promise<Order | null> {
  try {
    const response = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update order')
    }
    
    return result.order
  } catch (error) {
    console.error('Error updating order:', error)
    return null
  }
}

// Admin-specific functions
export async function getAllOrders(filters?: {
  status?: string
  search?: string
  quote_id?: string
  limit?: number
  offset?: number
  sort_by?: string
  sort_order?: string
}): Promise<{ orders: Order[]; total: number }> {
  try {
    const params = new URLSearchParams()
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          // Map quote_id to quote for the API
          const paramKey = key === 'quote_id' ? 'quote' : key
          params.append(paramKey, value.toString())
        }
      })
    }
    
    const response = await fetch(`/api/admin/orders?${params}`)
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch orders')
    }
    
    return {
      orders: result.orders || [],
      total: result.total || 0
    }
  } catch (error) {
    console.error('Error fetching all orders:', error)
    return { orders: [], total: 0 }
  }
}

export async function getOrderStats(filters?: {
  quote_id?: string
  status?: string
  search?: string
  user_id?: number
}) {
  try {
    const params = new URLSearchParams({
      stats: 'true'
    })
    
    // Add filters to params
    if (filters?.quote_id) {
      params.append('quote', filters.quote_id)
    }
    
    if (filters?.status) {
      params.append('status', filters.status)
    }
    
    if (filters?.search) {
      params.append('search', filters.search)
    }
    
    if (filters?.user_id) {
      params.append('user_id', filters.user_id.toString())
    }
    
    const response = await fetch(`/api/admin/orders?${params}`)
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch order stats')
    }
    
    return result.stats
  } catch (error) {
    console.error('Error fetching order stats:', error)
    return {
      total_orders: 0,
      pending_orders: 0,
      confirmed_orders: 0,
      in_transit_orders: 0,
      delivered_orders: 0,
      cancelled_orders: 0,
      active_orders: 0,
      delivered_today: 0,
      orders_this_month: 0,
      on_time_rate: null
    }
  }
}

export async function bulkUpdateOrderStatus(
  orderIds: number[],
  status: string
): Promise<{ success: boolean; updated_count: number }> {
  try {
    const response = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'bulk_update_status',
        order_ids: orderIds,
        status
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to bulk update orders')
    }
    
    return {
      success: result.success,
      updated_count: result.updated_count
    }
  } catch (error) {
    console.error('Error bulk updating orders:', error)
    return { success: false, updated_count: 0 }
  }
}