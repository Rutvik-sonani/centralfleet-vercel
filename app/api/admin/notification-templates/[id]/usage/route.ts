import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/notification-templates/[id]/usage - Get template usage logs
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const templateId = parseInt(id)
    const { searchParams } = new URL(request.url)
    
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (isNaN(templateId)) {
      return NextResponse.json(
        { error: 'Invalid template ID' },
        { status: 400 }
      )
    }

    // Check if template exists
    const template = await prisma.notification_templates.findUnique({
      where: { id: templateId },
      select: { id: true, template_id: true, name: true }
    })

    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    // Build date filter
    const dateFilter: any = {}
    if (startDate && endDate) {
      dateFilter.created_at = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    }

    // Calculate pagination
    const offset = (page - 1) * limit

    // Fetch usage logs with pagination
    const [usageLogs, total] = await Promise.all([
      prisma.template_usage_logs.findMany({
        where: { 
          template_id: templateId,
          ...dateFilter
        },
        orderBy: { created_at: 'desc' },
        skip: offset,
        take: limit,
        include: {
          users: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      }),
      prisma.template_usage_logs.count({
        where: { 
          template_id: templateId,
          ...dateFilter
        }
      })
    ])

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    // Get usage statistics
    const usageStats = await prisma.template_usage_logs.groupBy({
      by: ['template_version'],
      where: { template_id: templateId },
      _count: {
        id: true
      },
      orderBy: {
        template_version: 'desc'
      }
    })

    return NextResponse.json({
      success: true,
      template,
      usageLogs,
      usageStats,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage
      }
    })
  } catch (error) {
    console.error('Admin template usage GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch template usage logs' },
      { status: 500 }
    )
  }
}
