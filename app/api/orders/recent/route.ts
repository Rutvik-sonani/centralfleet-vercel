import { NextRequest, NextResponse } from 'next/server'
import { getOrdersByUserId } from '@/lib/orders'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit')
    const limitNum = limit ? parseInt(limit) : 5
    
    const result = await getOrdersByUserId(userId, undefined, { limit: limitNum })
    
    // Format orders for dashboard UI
    const recentOrders = (result.orders || []).map((order: any) => {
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
    
    return NextResponse.json({
      success: true,
      orders: recentOrders
    })
  } catch (error) {
    console.error('Get recent orders error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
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