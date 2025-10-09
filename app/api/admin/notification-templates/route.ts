import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/notification-templates - Fetch all notification templates
export async function GET(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { searchParams } = new URL(request.url)
    
    // Check if requesting stats
    if (searchParams.get('stats') === 'true') {
      const stats = await getTemplateStats()
      return NextResponse.json({
        success: true,
        stats
      })
    }
    
    // Filter parameters
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const sortBy = searchParams.get('sort_by') || 'created_at'
    const sortOrder = searchParams.get('sort_order') || 'desc'

    // Validate sort field
    const validSortFields = ['created_at', 'updated_at', 'name', 'category', 'status', 'version']
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at'

    // Build where clause
    const whereClause: any = {}
    
    // Filter by search term
    if (search.trim()) {
      whereClause.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          description: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          template_id: {
            contains: search,
            mode: 'insensitive' as const
          }
        },
        {
          trigger: {
            contains: search,
            mode: 'insensitive' as const
          }
        }
      ]
    }
    
    // Filter by category
    if (category && category !== 'all') {
      whereClause.category = category
    }
    
    // Filter by status
    if (status && status !== 'all') {
      whereClause.status = status
    }

    // Calculate pagination
    const offset = (page - 1) * limit

    // Fetch templates with pagination
    const [templates, total] = await Promise.all([
      prisma.notification_templates.findMany({
        where: whereClause,
        orderBy: {
          [finalSortBy]: sortOrder as 'asc' | 'desc'
        },
        skip: offset,
        take: limit,
        include: {
          users_notification_templates_created_byTousers: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          users_notification_templates_organization_idTousers: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          _count: {
            select: {
              template_history: true,
              template_usage_logs: true
            }
          }
        }
      }),
      prisma.notification_templates.count({
        where: whereClause
      })
    ])

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    return NextResponse.json({
      success: true,
      templates,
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
    console.error('Admin notification templates GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notification templates' },
      { status: 500 }
    )
  }
}

// POST /api/admin/notification-templates - Create new notification template
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const body = await request.json()
    const { user } = await getAuth()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const userId = parseInt(user.id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 401 }
      )
    }
    
    // Validate required fields
    const requiredFields = ['template_id', 'name', 'subject', 'htmlBody', 'textBody', 'category', 'trigger']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        )
      }
    }

    // Check if template_id already exists
    const existingTemplate = await prisma.notification_templates.findUnique({
      where: { template_id: body.template_id }
    })
    
    if (existingTemplate) {
      return NextResponse.json(
        { error: 'Template ID already exists' },
        { status: 400 }
      )
    }

    // Create new template
    const template = await prisma.notification_templates.create({
      data: {
        template_id: body.template_id,
        name: body.name,
        description: body.description || null,
        category: body.category,
        trigger: body.trigger,
        subject: body.subject,
        htmlBody: body.htmlBody,
        textBody: body.textBody,
        variables: body.variables || null,
        attachments: body.attachments || null,
        status: body.status || 'active',
        version: 1,
        is_default: body.is_default || false,
        organization_id: body.organization_id || null,
        created_by: userId,
        updated_at: new Date()
      },
      include: {
        users_notification_templates_created_byTousers: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        users_notification_templates_organization_idTousers: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      template
    })
  } catch (error) {
    console.error('Admin notification templates POST error:', error)
    return NextResponse.json(
      { error: 'Failed to create notification template' },
      { status: 500 }
    )
  }
}

// Helper function to get template statistics
async function getTemplateStats() {
  try {
    const [
      totalTemplates,
      activeTemplates,
      inactiveTemplates,
      draftTemplates,
      archivedTemplates,
      categoryStats,
      recentTemplates
    ] = await Promise.all([
      prisma.notification_templates.count(),
      prisma.notification_templates.count({ where: { status: 'active' } }),
      prisma.notification_templates.count({ where: { status: 'inactive' } }),
      prisma.notification_templates.count({ where: { status: 'draft' } }),
      prisma.notification_templates.count({ where: { status: 'archived' } }),
      prisma.notification_templates.groupBy({
        by: ['category'],
        _count: {
          id: true
        }
      }),
      prisma.notification_templates.findMany({
        take: 5,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          template_id: true,
          name: true,
          category: true,
          status: true,
          created_at: true
        }
      })
    ])

    return {
      total_templates: totalTemplates,
      active_templates: activeTemplates,
      inactive_templates: inactiveTemplates,
      draft_templates: draftTemplates,
      archived_templates: archivedTemplates,
      category_stats: categoryStats,
      recent_templates: recentTemplates
    }
  } catch (error) {
    console.error('Template stats error:', error)
    return {
      total_templates: 0,
      active_templates: 0,
      inactive_templates: 0,
      draft_templates: 0,
      archived_templates: 0,
      category_stats: [],
      recent_templates: []
    }
  }
}
