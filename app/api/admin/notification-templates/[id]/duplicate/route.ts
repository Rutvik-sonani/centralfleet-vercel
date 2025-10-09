import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/admin/notification-templates/[id]/duplicate - Duplicate template
export async function POST(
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

    // Get original template
    const originalTemplate = await prisma.notification_templates.findUnique({
      where: { id: templateId }
    })

    if (!originalTemplate) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    // Generate new template_id if not provided
    const newTemplateId = body.template_id || `${originalTemplate.template_id}_copy_${Date.now()}`
    const newName = body.name || `${originalTemplate.name} (Copy)`

    // Check if new template_id already exists
    const existingTemplate = await prisma.notification_templates.findUnique({
      where: { template_id: newTemplateId }
    })
    
    if (existingTemplate) {
      return NextResponse.json(
        { error: 'Template ID already exists' },
        { status: 400 }
      )
    }

    // Create duplicated template
    const duplicatedTemplate = await prisma.notification_templates.create({
      data: {
        template_id: newTemplateId,
        name: newName,
        description: body.description || originalTemplate.description,
        category: body.category || originalTemplate.category,
        trigger: body.trigger || originalTemplate.trigger,
        subject: originalTemplate.subject,
        htmlBody: originalTemplate.htmlBody,
        textBody: originalTemplate.textBody,
        variables: originalTemplate.variables,
        attachments: originalTemplate.attachments,
        status: body.status || 'draft', // New templates start as draft
        version: 1,
        is_default: false, // Duplicated templates are never default
        organization_id: body.organization_id || originalTemplate.organization_id,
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
      template: duplicatedTemplate,
      message: 'Template duplicated successfully'
    })
  } catch (error) {
    console.error('Admin template duplicate POST error:', error)
    return NextResponse.json(
      { error: 'Failed to duplicate template' },
      { status: 500 }
    )
  }
}
