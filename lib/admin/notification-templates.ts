import { prisma } from '@/lib/prisma'

export interface TemplateFilters {
  search?: string
  category?: string
  status?: string
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface TemplateStats {
  total_templates: number
  active_templates: number
  inactive_templates: number
  draft_templates: number
  archived_templates: number
  category_stats: Array<{
    category: string
    _count: { id: number }
  }>
  recent_templates: any[]
}

// Get all notification templates with filtering and pagination
export async function getAllTemplates(filters: TemplateFilters = {}) {
  const {
    search = '',
    category = '',
    status = '',
    page = 1,
    limit = 10,
    sortBy = 'created_at',
    sortOrder = 'desc'
  } = filters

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

  // Validate sort field
  const validSortFields = ['created_at', 'updated_at', 'name', 'category', 'status', 'version']
  const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at'

  // Fetch templates with pagination
  const [templates, total] = await Promise.all([
    prisma.notification_templates.findMany({
      where: whereClause,
      orderBy: {
        [finalSortBy]: sortOrder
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

  return { templates, total }
}

// Get template statistics
export async function getTemplateStats(): Promise<TemplateStats> {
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

// Get template by ID
export async function getTemplateById(id: number) {
  return await prisma.notification_templates.findUnique({
    where: { id },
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
}

// Create new template
export async function createTemplate(data: {
  template_id: string
  name: string
  description?: string
  category: 'customer' | 'carrier' | 'admin' | 'system'
  trigger: string
  subject: string
  htmlBody: string
  textBody: string
  variables?: any
  attachments?: any
  status?: 'active' | 'inactive' | 'draft' | 'archived'
  is_default?: boolean
  organization_id?: number
  created_by: number
}) {
  return await prisma.notification_templates.create({
    data: {
      template_id: data.template_id,
      name: data.name,
      description: data.description || null,
      category: data.category,
      trigger: data.trigger,
      subject: data.subject,
      htmlBody: data.htmlBody,
      textBody: data.textBody,
      variables: data.variables as any,
      attachments: data.attachments as any,
      status: data.status || 'active',
      version: 1,
      is_default: data.is_default || false,
      organization_id: data.organization_id || null,
      created_by: data.created_by,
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
}

// Update template
export async function updateTemplate(
  id: number,
  data: {
    template_id?: string
    name?: string
    description?: string
    category?: 'customer' | 'carrier' | 'admin' | 'system'
    trigger?: string
    subject?: string
    htmlBody?: string
    textBody?: string
    variables?: any
    attachments?: any
    status?: 'active' | 'inactive' | 'draft' | 'archived'
    is_default?: boolean
    organization_id?: number
    change_reason?: string
  },
  userId: number
) {
  // Get existing template
  const existingTemplate = await prisma.notification_templates.findUnique({
    where: { id }
  })

  if (!existingTemplate) {
    throw new Error('Template not found')
  }

  // Create history entry before updating
  await prisma.template_history.create({
    data: {
      template_id: id,
      version: existingTemplate.version,
      name: existingTemplate.name,
      subject: existingTemplate.subject,
      htmlBody: existingTemplate.htmlBody,
      textBody: existingTemplate.textBody,
      variables: existingTemplate.variables as any,
      change_reason: data.change_reason || 'Template updated',
      created_by: userId
    }
  })

  // Update template
  return await prisma.notification_templates.update({
    where: { id },
    data: {
      template_id: data.template_id || existingTemplate.template_id,
      name: data.name || existingTemplate.name,
      description: data.description !== undefined ? data.description : existingTemplate.description,
      category: data.category || existingTemplate.category,
      trigger: data.trigger || existingTemplate.trigger,
      subject: data.subject || existingTemplate.subject,
      htmlBody: data.htmlBody || existingTemplate.htmlBody,
      textBody: data.textBody || existingTemplate.textBody,
      variables: data.variables !== undefined ? data.variables as any : existingTemplate.variables as any,
      attachments: data.attachments !== undefined ? data.attachments as any : existingTemplate.attachments as any,
      status: data.status || existingTemplate.status,
      is_default: data.is_default !== undefined ? data.is_default : existingTemplate.is_default,
      organization_id: data.organization_id !== undefined ? data.organization_id : existingTemplate.organization_id,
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
}

// Delete template
export async function deleteTemplate(id: number) {
  // Check if template is default
  const template = await prisma.notification_templates.findUnique({
    where: { id }
  })

  if (!template) {
    throw new Error('Template not found')
  }

  if (template.is_default) {
    throw new Error('Cannot delete default template')
  }

  return await prisma.notification_templates.delete({
    where: { id }
  })
}

// Duplicate template
export async function duplicateTemplate(
  id: number,
  data: {
    template_id: string
    name: string
    description?: string
    category?: 'customer' | 'carrier' | 'admin' | 'system'
    trigger?: string
    status?: 'active' | 'inactive' | 'draft' | 'archived'
    organization_id?: number
  },
  userId: number
) {
  // Get original template
  const originalTemplate = await prisma.notification_templates.findUnique({
    where: { id }
  })

  if (!originalTemplate) {
    throw new Error('Template not found')
  }

  // Check if new template_id already exists
  const existingTemplate = await prisma.notification_templates.findUnique({
    where: { template_id: data.template_id }
  })
  
  if (existingTemplate) {
    throw new Error('Template ID already exists')
  }

  // Create duplicated template
  return await prisma.notification_templates.create({
    data: {
      template_id: data.template_id,
      name: data.name,
      description: data.description || originalTemplate.description,
      category: data.category || originalTemplate.category,
      trigger: data.trigger || originalTemplate.trigger,
      subject: originalTemplate.subject,
      htmlBody: originalTemplate.htmlBody,
      textBody: originalTemplate.textBody,
        variables: originalTemplate.variables as any,
        attachments: originalTemplate.attachments as any,
      status: data.status || 'draft',
      version: 1,
      is_default: false,
      organization_id: data.organization_id || originalTemplate.organization_id,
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
}

// Get template history
export async function getTemplateHistory(templateId: number, page = 1, limit = 10) {
  const offset = (page - 1) * limit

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

  return { history, total }
}

// Get template usage logs
export async function getTemplateUsageLogs(
  templateId: number,
  page = 1,
  limit = 10,
  startDate?: string,
  endDate?: string
) {
  const offset = (page - 1) * limit

  // Build date filter
  const dateFilter: any = {}
  if (startDate && endDate) {
    dateFilter.created_at = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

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

  return { usageLogs, total, usageStats }
}
