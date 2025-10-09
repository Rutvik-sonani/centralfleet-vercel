import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/notification-templates/[id] - Get specific template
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

    if (isNaN(templateId)) {
      return NextResponse.json(
        { error: 'Invalid template ID' },
        { status: 400 }
      )
    }

    const template = await prisma.notification_templates.findUnique({
      where: { id: templateId },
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
        template_history: {
          orderBy: { created_at: 'desc' },
          take: 10,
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
        },
        template_usage_logs: {
          orderBy: { created_at: 'desc' },
          take: 10,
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
        },
        _count: {
          select: {
            template_history: true,
            template_usage_logs: true
          }
        }
      }
    })

    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      template
    })
  } catch (error) {
    console.error('Admin notification template GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch template' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/notification-templates/[id] - Update template
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const templateId = parseInt(id)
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

    if (isNaN(templateId)) {
      return NextResponse.json(
        { error: 'Invalid template ID' },
        { status: 400 }
      )
    }

    // Check if template exists
    const existingTemplate = await prisma.notification_templates.findUnique({
      where: { id: templateId }
    })

    if (!existingTemplate) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    // Check if template_id is being changed and if it conflicts
    if (body.template_id && body.template_id !== existingTemplate.template_id) {
      const conflictingTemplate = await prisma.notification_templates.findUnique({
        where: { template_id: body.template_id }
      })
      
      if (conflictingTemplate) {
        return NextResponse.json(
          { error: 'Template ID already exists' },
          { status: 400 }
        )
      }
    }

    // Create history entry before updating
    await prisma.template_history.create({
      data: {
        template_id: templateId,
        version: existingTemplate.version,
        name: existingTemplate.name,
        subject: existingTemplate.subject,
        htmlBody: existingTemplate.htmlBody,
        textBody: existingTemplate.textBody,
        variables: existingTemplate.variables as any,
        change_reason: body.change_reason || 'Template updated',
        created_by: userId
      }
    })

    // Update template
    const updatedTemplate = await prisma.notification_templates.update({
      where: { id: templateId },
      data: {
        template_id: body.template_id || existingTemplate.template_id,
        name: body.name || existingTemplate.name,
        description: body.description !== undefined ? body.description : existingTemplate.description,
        category: body.category || existingTemplate.category,
        trigger: body.trigger || existingTemplate.trigger,
        subject: body.subject || existingTemplate.subject,
        htmlBody: body.htmlBody || existingTemplate.htmlBody,
        textBody: body.textBody || existingTemplate.textBody,
        variables: body.variables !== undefined ? body.variables as any : existingTemplate.variables,
        attachments: body.attachments !== undefined ? body.attachments as any : existingTemplate.attachments,
        status: body.status || existingTemplate.status,
        is_default: body.is_default !== undefined ? body.is_default : existingTemplate.is_default,
        organization_id: body.organization_id !== undefined ? body.organization_id : existingTemplate.organization_id,
        version: existingTemplate.version + 1,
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
      template: updatedTemplate
    })
  } catch (error) {
    console.error('Admin notification template PUT error:', error)
    return NextResponse.json(
      { error: 'Failed to update template' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/notification-templates/[id] - Delete template
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const templateId = parseInt(id)

    if (isNaN(templateId)) {
      return NextResponse.json(
        { error: 'Invalid template ID' },
        { status: 400 }
      )
    }

    // Check if template exists
    const existingTemplate = await prisma.notification_templates.findUnique({
      where: { id: templateId }
    })

    if (!existingTemplate) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    // Check if template is default and prevent deletion
    if (existingTemplate.is_default) {
      return NextResponse.json(
        { error: 'Cannot delete default template' },
        { status: 400 }
      )
    }

    // Delete template (cascade will handle related records)
    await prisma.notification_templates.delete({
      where: { id: templateId }
    })

    return NextResponse.json({
      success: true,
      message: 'Template deleted successfully'
    })
  } catch (error) {
    console.error('Admin notification template DELETE error:', error)
    return NextResponse.json(
      { error: 'Failed to delete template' },
      { status: 500 }
    )
  }
}
