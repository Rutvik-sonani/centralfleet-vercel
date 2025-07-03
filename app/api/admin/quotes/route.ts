import { NextRequest, NextResponse } from 'next/server'
import { getAllQuotes, getQuoteStats, bulkUpdateQuoteStatus } from '@/lib/admin/quotes'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getQuoteStats()
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Parse filters
    const filters = {
      status: searchParams.get('status') || undefined,
      user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
      search: searchParams.get('search') || undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined
    }
    
    const { quotes, total } = await getAllQuotes(filters)
    
    return NextResponse.json({
      success: true,
      quotes,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get quotes error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const data = await request.json()
    const { action, quote_ids, status, admin_notes } = data
    
    if (action === 'bulk_update_status') {
      if (!quote_ids || !Array.isArray(quote_ids) || !status) {
        return NextResponse.json(
          { error: 'quote_ids array and status are required for bulk update' },
          { status: 400 }
        )
      }
      
      const validStatuses = ['requested', 'sent', 'accepted', 'rejected']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      
      const updatedCount = await bulkUpdateQuoteStatus(quote_ids, status, admin_notes)
      
      return NextResponse.json({
        success: true,
        message: `Updated ${updatedCount} quotes`,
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