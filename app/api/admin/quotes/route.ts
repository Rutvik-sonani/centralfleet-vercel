import { NextRequest, NextResponse } from 'next/server'
import { getAllQuotes, getQuoteStats, bulkUpdateQuoteStatus, getAvailableVAs, bulkAssignVA, deleteQuote } from '@/lib/admin/quotes'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication (skip in development for testing)
  if (process.env.NODE_ENV === 'production') {
    const authError = await requireAdmin(request)
    if (authError) return authError
  }
  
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
    
    // Parse pagination (convert page-based to offset-based)
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50
    const offset = (page - 1) * limit
    
    // Parse filters with enhanced support for admin page
    const filters = {
      status: searchParams.get('status') || undefined,
      user_id: searchParams.get('user_id') ? parseInt(searchParams.get('user_id')!) : undefined,
      assigned_va: searchParams.get('assigned_va') || undefined,
      priority: searchParams.get('priority') || undefined,
      search: searchParams.get('search') || undefined,
      carrier: searchParams.get('carrier') ? decodeURIComponent(searchParams.get('carrier')!) : undefined,
      sort_by: (searchParams.get('sort_by') as any) || 'created_at',
      sort_order: (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc',
      limit,
      offset,
      date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
        start: searchParams.get('start_date')!,
        end: searchParams.get('end_date')!
      } : undefined
    }
    
    
    const { quotes, total } = await getAllQuotes(filters)
    
    // Get total count of all quotes (for "All" filter)
    const totalAllQuotes = await prisma.quote.count({
      where: {
        deletedAt: null
      }
    })
    
    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit)
    const pagination = {
      current_page: page,
      total_pages: totalPages,
      total_items: total,
      total_all_items: totalAllQuotes, // Add total count of all quotes
      items_per_page: limit,
      has_next: page < totalPages,
      has_previous: page > 1
    }
    
    // Get additional filter metadata
    const availableVAs = await getAvailableVAs()
    const statusCounts = await getStatusCounts(filters)
    
    const filterMetadata = {
      applied_filters: Object.entries(filters)
        .filter(([key, value]) => value !== undefined && key !== 'limit' && key !== 'offset')
        .map(([key]) => key),
      available_vas: availableVAs,
      status_counts: statusCounts
    }
    
    return NextResponse.json({
      success: true,
      quotes,
      pagination,
      filters: filterMetadata,
      total // Keep for backward compatibility
    })
  } catch (error) {
    console.error('Admin get quotes error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to get status counts
async function getStatusCounts(baseFilters: {
  user_id?: number
  assigned_va?: string
  priority?: string
  search?: string
  carrier?: string
  date_range?: { start: string; end: string }
}): Promise<Record<string, number>> {
  try {
    const shared = {
      user_id: baseFilters.user_id,
      assigned_va: baseFilters.assigned_va,
      priority: baseFilters.priority,
      search: baseFilters.search,
      carrier: baseFilters.carrier,
      date_range: baseFilters.date_range,
      sort_by: 'created_at' as const,
      sort_order: 'desc' as const,
      limit: 1,
      offset: 0,
    }

    // Reuse getAllQuotes to ensure counts match list filtering logic.
    const [
      requested,
      sourcingRates,
      readyForReview,
      carrierAssigned,
      sent,
      accepted,
      rejected,
      cancelled
    ] = await Promise.all([
      getAllQuotes({ ...shared, status: 'REQUESTED' }),
      getAllQuotes({ ...shared, status: 'SOURCING_RATES' }),
      getAllQuotes({ ...shared, status: 'READY_FOR_REVIEW' }),
      getAllQuotes({ ...shared, status: 'CARRIER_ASSIGNED' }),
      getAllQuotes({ ...shared, status: 'SENT' }),
      getAllQuotes({ ...shared, status: 'ACCEPTED' }),
      getAllQuotes({ ...shared, status: 'REJECTED' }),
      getAllQuotes({ ...shared, status: 'CANCELLED' }),
    ])
    
    return {
      'requested': requested.total,
      'sourcing_rates': sourcingRates.total,
      'ready_for_review': readyForReview.total,
      'carrier_assigned': carrierAssigned.total,
      'sent': sent.total,
      'accepted': accepted.total,
      'rejected': rejected.total,
      'cancelled': cancelled.total,
    }
  } catch (error) {
    console.error('Error getting status counts:', error)
    return {}
  }
}

export async function PATCH(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const data = await request.json()
    const { action, quote_ids, status, admin_notes, assigned_va } = data
    
    // Validate common requirements
    if (!quote_ids || !Array.isArray(quote_ids) || quote_ids.length === 0) {
      return NextResponse.json(
        { error: 'quote_ids array is required and cannot be empty' },
        { status: 400 }
      )
    }
    
    switch (action) {
      case 'bulk_update_status':
        if (!status) {
          return NextResponse.json(
            { error: 'status is required for bulk status update' },
            { status: 400 }
          )
        }
        
        const validStatuses = ['requested', 'sent', 'accepted', 'rejected']
        if (!validStatuses.includes(status)) {
          return NextResponse.json(
            { error: 'Invalid status. Must be one of: ' + validStatuses.join(', ') },
            { status: 400 }
          )
        }
        
        const updatedCount = await bulkUpdateQuoteStatus(quote_ids, status, admin_notes)
        
        return NextResponse.json({
          success: true,
          message: `Updated status for ${updatedCount} quotes to ${status}`,
          updated_count: updatedCount
        })
        
      case 'bulk_assign_va':
        if (!assigned_va) {
          return NextResponse.json(
            { error: 'assigned_va is required for bulk VA assignment' },
            { status: 400 }
          )
        }
        
        const assignedCount = await bulkAssignVA(quote_ids, assigned_va, admin_notes)
        
        return NextResponse.json({
          success: true,
          message: `Assigned ${assignedCount} quotes to ${assigned_va}`,
          updated_count: assignedCount
        })
        
      case 'bulk_source_rates':
        // Bulk action to move quotes to sourcing_rates status
        const sourcingCount = await bulkUpdateQuoteStatus(quote_ids, 'requested', admin_notes)
        
        return NextResponse.json({
          success: true,
          message: `Started sourcing rates for ${sourcingCount} quotes`,
          updated_count: sourcingCount
        })
        
      case 'bulk_send_quotes':
        // Bulk action to send quotes (move to sent status)
        const sentCount = await bulkUpdateQuoteStatus(quote_ids, 'sent', admin_notes)
        
        return NextResponse.json({
          success: true,
          message: `Sent ${sentCount} quotes to customers`,
          updated_count: sentCount
        })

      case 'bulk_delete':
        const { user } = await getAuth()
        const actorId = user?.id ? parseInt(String(user.id), 10) : undefined
        let deletedCount = 0
        for (const id of quote_ids) {
          const numericId = Number(id)
          if (Number.isNaN(numericId)) continue
          const deleted = await deleteQuote(numericId, actorId)
          if (deleted) deletedCount++
        }
        return NextResponse.json({
          success: true,
          message: `Soft-deleted ${deletedCount} quotes`,
          deleted_count: deletedCount
        })
        
      default:
        return NextResponse.json(
          { error: 'Invalid action. Supported actions: bulk_update_status, bulk_assign_va, bulk_source_rates, bulk_send_quotes, bulk_delete' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Admin bulk update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}