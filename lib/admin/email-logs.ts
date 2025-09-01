import { prisma } from '../prisma'
import { Prisma } from '@prisma/client'

export interface EmailLogFilters {
  status?: 'PENDING' | 'SENT' | 'FAILED'
  templateType?: string
  relatedEntityType?: string
  search?: string
  date_range?: {
    start: string
    end: string
  }
  sort_by?: 'created_at' | 'sent_at' | 'updated_at' | 'recipient_email' | 'template_type' | 'status'
  sort_order?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export interface EmailLogStats {
  total_emails: number
  pending_emails: number
  sent_emails: number
  failed_emails: number
  emails_today: number
  emails_this_week: number
  emails_this_month: number
  success_rate: number
  avg_attempts: number
  unique_templates: number
}

export interface EmailLogData {
  id: string
  emailKey: string
  recipientEmail: string
  templateType: string
  relatedEntityType: string | null
  relatedEntityId: string | null
  status: 'PENDING' | 'SENT' | 'FAILED'
  attempts: number
  messageId: string | null
  errorMessage: string | null
  emailData: any
  createdAt: string
  sentAt: string | null
  updatedAt: string
}

export async function getAllEmailLogs(filters: EmailLogFilters = {}): Promise<{
  emailLogs: EmailLogData[]
  total: number
}> {
  try {
    // Build where clause
    const whereClause: Prisma.EmailLogWhereInput = {}
    
    if (filters.status) {
      whereClause.status = filters.status
    }
    
    if (filters.templateType) {
      whereClause.templateType = {
        contains: filters.templateType,
        mode: 'insensitive'
      }
    }
    
    if (filters.relatedEntityType) {
      whereClause.relatedEntityType = filters.relatedEntityType
    }
    
    if (filters.date_range) {
      whereClause.createdAt = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end)
      }
    }
    
    if (filters.search) {
      whereClause.OR = [
        { emailKey: { contains: filters.search, mode: 'insensitive' } },
        { recipientEmail: { contains: filters.search, mode: 'insensitive' } },
        { templateType: { contains: filters.search, mode: 'insensitive' } },
        { relatedEntityType: { contains: filters.search, mode: 'insensitive' } },
        { relatedEntityId: { contains: filters.search, mode: 'insensitive' } },
        { messageId: { contains: filters.search, mode: 'insensitive' } },
        { errorMessage: { contains: filters.search, mode: 'insensitive' } }
      ]
    }
    
    // Build order by clause
    const orderBy: Prisma.EmailLogOrderByWithRelationInput = {}
    const sortBy = filters.sort_by || 'created_at'
    const sortOrder = filters.sort_order || 'desc'
    
    switch (sortBy) {
      case 'created_at':
        orderBy.createdAt = sortOrder
        break
      case 'sent_at':
        orderBy.sentAt = sortOrder
        break
      case 'updated_at':
        orderBy.updatedAt = sortOrder
        break
      case 'recipient_email':
        orderBy.recipientEmail = sortOrder
        break
      case 'template_type':
        orderBy.templateType = sortOrder
        break
      case 'status':
        orderBy.status = sortOrder
        break
      default:
        orderBy.createdAt = sortOrder
    }
    
    // Get total count
    const total = await prisma.emailLog.count({ where: whereClause })
    
    // Get email logs with pagination
    const emailLogs = await prisma.emailLog.findMany({
      where: whereClause,
      orderBy,
      take: filters.limit,
      skip: filters.offset
    })
    
    // Transform to consistent format
    const transformedEmailLogs: EmailLogData[] = emailLogs.map(log => ({
      id: log.id,
      emailKey: log.emailKey,
      recipientEmail: log.recipientEmail,
      templateType: log.templateType,
      relatedEntityType: log.relatedEntityType,
      relatedEntityId: log.relatedEntityId,
      status: log.status as 'PENDING' | 'SENT' | 'FAILED',
      attempts: log.attempts,
      messageId: log.messageId,
      errorMessage: log.errorMessage,
      emailData: log.emailData,
      createdAt: log.createdAt.toISOString(),
      sentAt: log.sentAt?.toISOString() || null,
      updatedAt: log.updatedAt.toISOString()
    }))
    
    return { emailLogs: transformedEmailLogs, total }
  } catch (error) {
    console.error('Error getting all email logs:', error)
    return { emailLogs: [], total: 0 }
  }
}

export async function getEmailLogStats(filters?: {
  status?: 'PENDING' | 'SENT' | 'FAILED'
  templateType?: string
  search?: string
  date_range?: {
    start: string
    end: string
  }
}): Promise<EmailLogStats> {
  try {
    const now = new Date()
    
    // Calculate date ranges
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay()) // Start of week (Sunday)
    startOfWeek.setHours(0, 0, 0, 0)
    
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    startOfMonth.setHours(0, 0, 0, 0)
    
    // Build base where clause for filtering
    const baseWhereClause: Prisma.EmailLogWhereInput = {}
    
    if (filters?.status) {
      baseWhereClause.status = filters.status
    }
    
    if (filters?.templateType) {
      baseWhereClause.templateType = {
        contains: filters.templateType,
        mode: 'insensitive'
      }
    }
    
    if (filters?.search) {
      baseWhereClause.OR = [
        { emailKey: { contains: filters.search, mode: 'insensitive' } },
        { recipientEmail: { contains: filters.search, mode: 'insensitive' } },
        { templateType: { contains: filters.search, mode: 'insensitive' } },
        { relatedEntityType: { contains: filters.search, mode: 'insensitive' } },
        { relatedEntityId: { contains: filters.search, mode: 'insensitive' } }
      ]
    }
    
    if (filters?.date_range) {
      baseWhereClause.createdAt = {
        gte: new Date(filters.date_range.start),
        lte: new Date(filters.date_range.end)
      }
    }

    const [
      totalEmails,
      pendingEmails,
      sentEmails,
      failedEmails,
      emailsToday,
      emailsThisWeek,
      emailsThisMonth,
      sentEmailsForRate,
      avgAttemptsResult,
      uniqueTemplatesResult
    ] = await Promise.all([
      prisma.emailLog.count({ where: baseWhereClause }),
      prisma.emailLog.count({ where: { ...baseWhereClause, status: 'PENDING' } }),
      prisma.emailLog.count({ where: { ...baseWhereClause, status: 'SENT' } }),
      prisma.emailLog.count({ where: { ...baseWhereClause, status: 'FAILED' } }),
      prisma.emailLog.count({
        where: {
          ...baseWhereClause,
          createdAt: { gte: startOfToday }
        }
      }),
      prisma.emailLog.count({
        where: {
          ...baseWhereClause,
          createdAt: { gte: startOfWeek }
        }
      }),
      prisma.emailLog.count({
        where: {
          ...baseWhereClause,
          createdAt: { gte: startOfMonth }
        }
      }),
      // For success rate calculation (all non-pending emails)
      prisma.emailLog.count({
        where: {
          ...baseWhereClause,
          status: { not: 'PENDING' }
        }
      }),
      // Average attempts
      prisma.emailLog.aggregate({
        where: baseWhereClause,
        _avg: {
          attempts: true
        }
      }),
      // Unique template types
      prisma.emailLog.groupBy({
        by: ['templateType'],
        where: baseWhereClause
      })
    ])
    
    // Calculate success rate
    const successRate = sentEmailsForRate > 0 ? Math.round((sentEmails / sentEmailsForRate) * 100) : 0
    
    // Calculate average attempts
    const avgAttempts = avgAttemptsResult._avg.attempts || 0
    
    // Count unique templates
    const uniqueTemplates = uniqueTemplatesResult.length
    
    return {
      total_emails: totalEmails,
      pending_emails: pendingEmails,
      sent_emails: sentEmails,
      failed_emails: failedEmails,
      emails_today: emailsToday,
      emails_this_week: emailsThisWeek,
      emails_this_month: emailsThisMonth,
      success_rate: successRate,
      avg_attempts: Math.round(avgAttempts * 10) / 10, // Round to 1 decimal place
      unique_templates: uniqueTemplates
    }
  } catch (error) {
    console.error('Error getting email log stats:', error)
    return {
      total_emails: 0,
      pending_emails: 0,
      sent_emails: 0,
      failed_emails: 0,
      emails_today: 0,
      emails_this_week: 0,
      emails_this_month: 0,
      success_rate: 0,
      avg_attempts: 0,
      unique_templates: 0
    }
  }
}

export async function getEmailLogById(id: string): Promise<EmailLogData | null> {
  try {
    const emailLog = await prisma.emailLog.findUnique({
      where: { id }
    })
    
    if (!emailLog) {
      return null
    }
    
    return {
      id: emailLog.id,
      emailKey: emailLog.emailKey,
      recipientEmail: emailLog.recipientEmail,
      templateType: emailLog.templateType,
      relatedEntityType: emailLog.relatedEntityType,
      relatedEntityId: emailLog.relatedEntityId,
      status: emailLog.status as 'PENDING' | 'SENT' | 'FAILED',
      attempts: emailLog.attempts,
      messageId: emailLog.messageId,
      errorMessage: emailLog.errorMessage,
      emailData: emailLog.emailData,
      createdAt: emailLog.createdAt.toISOString(),
      sentAt: emailLog.sentAt?.toISOString() || null,
      updatedAt: emailLog.updatedAt.toISOString()
    }
  } catch (error) {
    console.error('Error getting email log by ID:', error)
    return null
  }
}

export async function retryFailedEmail(id: string): Promise<boolean> {
  try {
    // Get the email log first
    const emailLog = await prisma.emailLog.findUnique({
      where: { id }
    })
    
    if (!emailLog) {
      console.error('Email log not found for retry:', id)
      return false
    }
    
    if (emailLog.status !== 'FAILED') {
      console.error('Email is not in FAILED status:', emailLog.status)
      return false
    }
    
    console.log(`[RETRY EMAIL] Starting retry for: ${emailLog.emailKey}`)
    
    // Reset the email log status to PENDING for retry
    await prisma.emailLog.update({
      where: { id },
      data: {
        status: 'PENDING',
        errorMessage: null,
        attempts: { increment: 1 },
        updatedAt: new Date()
      }
    })
    
    // Import EmailQueueService to use its sendEmail method
    const { emailQueueService } = await import('@/lib/services/email-queue-service')
    
    // Directly send the email using the existing service
    const result = await emailQueueService.retrySingleEmail(id, emailLog.emailData)
    
    if (result.success) {
      console.log(`[RETRY EMAIL] Successfully sent: ${emailLog.emailKey}`)
      return true
    } else {
      console.error(`[RETRY EMAIL] Failed to send: ${emailLog.emailKey} - ${result.error}`)
      return false
    }
    
  } catch (error) {
    console.error('Error retrying failed email:', error)
    return false
  }
}

export async function getTemplateTypes(): Promise<string[]> {
  try {
    const templates = await prisma.emailLog.groupBy({
      by: ['templateType'],
      orderBy: {
        templateType: 'asc'
      }
    })
    
    return templates.map(t => t.templateType)
  } catch (error) {
    console.error('Error getting template types:', error)
    return []
  }
}

export async function getRelatedEntityTypes(): Promise<string[]> {
  try {
    const entities = await prisma.emailLog.groupBy({
      by: ['relatedEntityType'],
      where: {
        relatedEntityType: { not: null }
      },
      orderBy: {
        relatedEntityType: 'asc'
      }
    })
    
    return entities.map(e => e.relatedEntityType).filter(Boolean) as string[]
  } catch (error) {
    console.error('Error getting related entity types:', error)
    return []
  }
}