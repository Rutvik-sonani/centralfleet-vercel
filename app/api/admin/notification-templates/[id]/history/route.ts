import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/notification-templates/[id]/history - Get template history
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

    // Calculate pagination
    const offset = (page - 1) * limit

    // Fetch history with pagination
    const [history, total] = await Promise.all([
      prisma.template_history.findMany({
        where: { template_id: templateId },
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
      prisma.template_history.count({
        where: { template_id: templateId }
      })
    ])

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    return NextResponse.json({
      success: true,
      template,
      history,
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
    console.error('Admin template history GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch template history' },
      { status: 500 }
    )
  }
}
