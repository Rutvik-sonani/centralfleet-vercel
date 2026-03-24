import { NextRequest, NextResponse } from 'next/server'
import { 
  getAllInvoices, 
  getInvoiceStats, 
  bulkUpdateInvoiceStatus,
  exportInvoicesData,
  markOverdueInvoices
} from '@/lib/admin/invoices'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  try {
    const { searchParams } = new URL(request.url)
    const stats = searchParams.get('stats')
    const exportData = searchParams.get('export')
    const markOverdue = searchParams.get('mark_overdue')

    // Return stats if requested
    if (stats === 'true') {
      const statsData = await getInvoiceStats()
      return NextResponse.json({
        success: true,
        stats: statsData
      })
    }

    // Export data if requested
    if (exportData === 'true') {
      const filters = {
        status: searchParams.get('status') || undefined,
        search: searchParams.get('search') || undefined,
        start_date: searchParams.get('start_date') || undefined,
        end_date: searchParams.get('end_date') || undefined
      }
      
      const data = await exportInvoicesData(filters)
      return NextResponse.json({
        success: true,
        data
      })
    }

    // Mark overdue invoices if requested
    if (markOverdue === 'true') {
      const count = await markOverdueInvoices()
      return NextResponse.json({
        success: true,
        message: `Marked ${count} invoices as overdue`,
        count
      })
    }

    // Get regular invoice list
    const filters = {
      status: searchParams.get('status') || undefined,
      search: searchParams.get('search') || undefined,
      customer: searchParams.get('customer') || undefined,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined,
      sort_by: searchParams.get('sort_by') || undefined,
      sort_order: searchParams.get('sort_order') || undefined
    }

    const result = await getAllInvoices(filters)

    return NextResponse.json({
      success: true,
      invoices: result.invoices,
      total: result.total,
      statusCounts: result.statusCounts,
      customerOptions: result.customerOptions,
    })
  } catch (error) {
    console.error('Admin get invoices error:', error)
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
    const { action, invoice_ids, status } = data

    if (action === 'bulk_update_status') {
      if (!invoice_ids || !Array.isArray(invoice_ids) || invoice_ids.length === 0) {
        return NextResponse.json(
          { error: 'invoice_ids array is required' },
          { status: 400 }
        )
      }

      if (!status) {
        return NextResponse.json(
          { error: 'status is required' },
          { status: 400 }
        )
      }

      const validStatuses = ['unpaid', 'paid', 'overdue', 'processing', 'cancelled']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }

      const updatedCount = await bulkUpdateInvoiceStatus(invoice_ids, status)

      return NextResponse.json({
        success: true,
        message: `Updated ${updatedCount} invoices`,
        updated_count: updatedCount
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Admin update invoices error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}