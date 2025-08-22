import { NextRequest, NextResponse } from 'next/server'
import { getAllEmailLogs, getEmailLogStats, getTemplateTypes, getRelatedEntityTypes } from '@/lib/admin/email-logs'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getEmailLogStats({
        status: searchParams.get('status') as 'PENDING' | 'SENT' | 'FAILED' || undefined,
        templateType: searchParams.get('template_type') || undefined,
        search: searchParams.get('search') || undefined,
        date_range: searchParams.get('start_date') && searchParams.get('end_date') ? {
          start: searchParams.get('start_date')!,
          end: searchParams.get('end_date')!
        } : undefined
      })
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Check if requesting template types
    if (searchParams.get('template_types') === 'true') {
      const templateTypes = await getTemplateTypes()
      return NextResponse.json({
        success: true,
        template_types: templateTypes
      })
    }
    
    // Check if requesting entity types
    if (searchParams.get('entity_types') === 'true') {
      const entityTypes = await getRelatedEntityTypes()
      return NextResponse.json({
        success: true,
        entity_types: entityTypes
      })
    }
    
    // Parse filters for email logs listing
    const filters = {
      status: searchParams.get('status') as 'PENDING' | 'SENT' | 'FAILED' || undefined,
      templateType: searchParams.get('template_type') || undefined,
      relatedEntityType: searchParams.get('entity_type') || undefined,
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
    
    const { emailLogs, total } = await getAllEmailLogs(filters)
    
    return NextResponse.json({
      success: true,
      email_logs: emailLogs,
      total,
      filters: {
        ...filters,
        limit: filters.limit,
        offset: filters.offset
      }
    })
  } catch (error) {
    console.error('Admin get email logs error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}