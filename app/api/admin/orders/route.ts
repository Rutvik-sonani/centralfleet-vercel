import { NextRequest, NextResponse } from 'next/server'
import { getAllOrders, getOrderStats, bulkUpdateOrderStatus, deleteOrder } from '@/lib/admin/orders'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'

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
      } : undefined,
      // Advanced filter parameters
      carrier_name: searchParams.get('carrier_name') || undefined,
      route: searchParams.get('route') || undefined,
      from_location: searchParams.get('from_location') || undefined,
      to_location: searchParams.get('to_location') || undefined,
      min_price: searchParams.get('min_price') ? parseFloat(searchParams.get('min_price')!) : undefined,
      max_price: searchParams.get('max_price') ? parseFloat(searchParams.get('max_price')!) : undefined,
      min_margin: searchParams.get('min_margin') ? parseFloat(searchParams.get('min_margin')!) : undefined,
      max_margin: searchParams.get('max_margin') ? parseFloat(searchParams.get('max_margin')!) : undefined,
      date_from: searchParams.get('date_from') || undefined,
      date_to: searchParams.get('date_to') || undefined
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

    if (action === 'bulk_delete') {
      if (!order_ids || !Array.isArray(order_ids) || order_ids.length === 0) {
        return NextResponse.json(
          { error: 'order_ids array is required for bulk delete' },
          { status: 400 }
        )
      }

      const { user } = await getAuth()
      const actorId = user?.id ? parseInt(String(user.id), 10) : undefined

      let deletedCount = 0
      for (const id of order_ids) {
        const numericId = Number(id)
        if (Number.isNaN(numericId)) continue
        const deleted = await deleteOrder(numericId, actorId)
        if (deleted) deletedCount++
      }

      return NextResponse.json({
        success: true,
        message: `Soft-deleted ${deletedCount} orders`,
        deleted_count: deletedCount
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