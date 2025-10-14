import { NextRequest, NextResponse } from 'next/server'
import { getAllOrders, getOrderStats, bulkUpdateOrderStatus } from '@/lib/admin/orders'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getOrderStats({
        quote_id: searchParams.get('quote') || undefined,
        status: searchParams.get('status') || undefined,
        search: searchParams.get('search') || undefined,
        user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
        organization_id: searchParams.get('organization_id') ? parseInt(searchParams.get('organization_id')!) : undefined,
        customer: searchParams.get('customer') || undefined
      })
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Parse filters
    const filters = {
      status: searchParams.get('status') || undefined,
      user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
      organization_id: searchParams.get('organization_id') ? parseInt(searchParams.get('organization_id')!) : undefined,
      quote_id: searchParams.get('quote') || undefined,
      search: searchParams.get('search') || undefined,
      customer: searchParams.get('customer') || undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined
    }
    
    const { orders, total } = await getAllOrders(filters)
    
    return NextResponse.json({
      success: true,
      orders,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get orders error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    const { action, order_ids, status } = data
    
    if (action === 'bulk_update_status') {
      if (!order_ids || !Array.isArray(order_ids) || !status) {
        return NextResponse.json(
          { error: 'order_ids array and status are required for bulk update' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      const updatedCount = await bulkUpdateOrderStatus(order_ids, status)
      
      return NextResponse.json({
        success: true,
        message: `Updated ${updatedCount} orders`,
        updated_count: updatedCount
      })
    }
    
    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Admin bulk update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}