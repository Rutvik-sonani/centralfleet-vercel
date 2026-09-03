import { prisma } from '../prisma'
import { Prisma } from '@prisma/client'
import { Invoice, getInvoiceById } from '../invoices'

export interface AdminInvoiceFilters {
  status?: string
  search?: string
  customer?: string
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
  sort_by?: string
  sort_order?: string
}

export async function getAllInvoices(filters: AdminInvoiceFilters = {}): Promise<{
  invoices: Invoice[]
  total: number
  statusCounts: Record<string, number>
  customerOptions: string[]
}> {
  try {
    const {
      status,
      search,
      customer,
      start_date,
      end_date,
      limit = 20,
      offset = 0,
      sort_by = 'created_at',
      sort_order = 'desc'
    } = filters

    // Build base where clause (used for tab counts)
    const baseWhereClause: Prisma.InvoiceWhereInput = {
      deletedAt: null
    }

    // Status filter
    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }

    // Date range filter
    if (start_date || end_date) {
      baseWhereClause.issueDate = {}
      if (start_date) {
        baseWhereClause.issueDate.gte = new Date(start_date)
      }
      if (end_date) {
        baseWhereClause.issueDate.lte = new Date(end_date)
      }
    }

    // Search filter
    if (search) {
      baseWhereClause.OR = [
        { invoiceId: { contains: search, mode: 'insensitive' } },
        { order: { orderId: { contains: search, mode: 'insensitive' } } },
        { user: { firstName: { contains: search, mode: 'insensitive' } } },
        { user: { lastName: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { company: { contains: search, mode: 'insensitive' } } },
        { paymentReference: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Customer filter (full name / email / company)
    if (customer && customer !== 'all') {
      const customerParts = customer
        .split(' ')
        .map((part) => part.trim())
        .filter(Boolean)

      const customerFilter: Prisma.InvoiceWhereInput = {
        OR: [
          { user: { firstName: { contains: customer, mode: 'insensitive' } } },
          { user: { lastName: { contains: customer, mode: 'insensitive' } } },
          { user: { email: { contains: customer, mode: 'insensitive' } } },
          { user: { company: { contains: customer, mode: 'insensitive' } } },
          ...(customerParts.length >= 2
            ? [{
                AND: [
                  { user: { firstName: { contains: customerParts[0], mode: 'insensitive' } } },
                  {
                    user: {
                      lastName: {
                        contains: customerParts.slice(1).join(' '),
                        mode: 'insensitive',
                      },
                    },
                  },
                ],
              }]
            : []),
        ],
      }
      baseWhereClause.AND = [...(baseWhereClause.AND || []), customerFilter]
    }

    // Final where clause includes base filters + status
    const whereClause: Prisma.InvoiceWhereInput = { ...baseWhereClause }

    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }

    // Build order by clause
    const orderBy: Prisma.InvoiceOrderByWithRelationInput = {}
    switch (sort_by) {
      case 'invoice_id':
        orderBy.invoiceId = sort_order as 'asc' | 'desc'
        break
      case 'status':
        orderBy.status = sort_order as 'asc' | 'desc'
        break
      case 'issue_date':
        orderBy.issueDate = sort_order as 'asc' | 'desc'
        break
      case 'due_date':
        orderBy.dueDate = sort_order as 'asc' | 'desc'
        break
      case 'total_amount':
        orderBy.totalAmount = sort_order as 'asc' | 'desc'
        break
      default:
        orderBy.createdAt = sort_order as 'asc' | 'desc'
    }

    // Get invoices and total count
    const [invoices, total, groupedStatuses, customerRows] = await Promise.all([
      prisma.invoice.findMany({
        where: whereClause,
        include: {
          lineItems: true,
          order: {
            include: {
              vehicle: true,
              quote: {
                include: {
                  vehicles: true
                }
              }
            }
          },
          user: true
        },
        orderBy,
        take: limit,
        skip: offset
      }),
      prisma.invoice.count({ where: whereClause }),
      prisma.invoice.groupBy({
        by: ['status'],
        where: baseWhereClause,
        _count: { id: true },
      }),
      prisma.invoice.findMany({
        where: baseWhereClause,
        select: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        distinct: ['userId'],
      }),
    ])

    const statusCounts: Record<string, number> = {
      all: groupedStatuses.reduce((sum, item) => sum + item._count.id, 0),
      unpaid: 0,
      paid: 0,
      overdue: 0,
      processing: 0,
      cancelled: 0,
    }

    groupedStatuses.forEach((item) => {
      const key = item.status.toLowerCase()
      if (statusCounts[key] !== undefined) {
        statusCounts[key] = item._count.id
      }
    })

    const customerOptions = customerRows
      .map((row) => `${row.user.firstName} ${row.user.lastName}`.trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))

    return {
      invoices: invoices.map((invoice: any) => {
        const transformed = transformInvoiceLocal(invoice)
        // Add customer information
        transformed.customer = {
          id: invoice.user.id,
          first_name: invoice.user.firstName,
          last_name: invoice.user.lastName,
          email: invoice.user.email,
          company: invoice.user.company
        }
        return transformed
      }),
      total,
      statusCounts,
      customerOptions,
    }
  } catch (error) {
    console.error('Error getting all invoices:', error)
    return {
      invoices: [],
      total: 0,
      statusCounts: { all: 0, unpaid: 0, paid: 0, overdue: 0, processing: 0, cancelled: 0 },
      customerOptions: [],
    }
  }
}

export async function getInvoiceStats() {
  try {
    const [
      totalInvoices,
      unpaidInvoices,
      paidInvoices,
      overdueInvoices,
      processingInvoices,
      cancelledInvoices,
      thisMonthInvoices,
      totalRevenueResult,
      unpaidAmountResult,
      thisMonthRevenueResult
    ] = await Promise.all([
      prisma.invoice.count({ where: { deletedAt: null } }),
      prisma.invoice.count({ where: { status: 'UNPAID', deletedAt: null } }),
      prisma.invoice.count({ where: { status: 'PAID', deletedAt: null } }),
      prisma.invoice.count({ where: { status: 'OVERDUE', deletedAt: null } }),
      prisma.invoice.count({ where: { status: 'PROCESSING', deletedAt: null } }),
      prisma.invoice.count({ where: { status: 'CANCELLED', deletedAt: null } }),
      prisma.invoice.count({
        where: {
          deletedAt: null,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      }),
      prisma.invoice.aggregate({
        where: { deletedAt: null },
        _sum: { totalAmount: true }
      }),
      prisma.invoice.aggregate({
        where: { status: { in: ['UNPAID', 'OVERDUE'] }, deletedAt: null },
        _sum: { totalAmount: true }
      }),
      prisma.invoice.aggregate({
        where: {
          deletedAt: null,
          status: 'PAID',
          paidDate: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        },
        _sum: { totalAmount: true }
      })
    ])

    // Calculate collection rate
    const collectionRate = totalInvoices > 0 ? Math.round((paidInvoices / totalInvoices) * 100) : 0

    return {
      total_invoices: totalInvoices,
      unpaid_invoices: unpaidInvoices,
      paid_invoices: paidInvoices,
      overdue_invoices: overdueInvoices,
      processing_invoices: processingInvoices,
      cancelled_invoices: cancelledInvoices,
      invoices_this_month: thisMonthInvoices,
      total_revenue: totalRevenueResult._sum.totalAmount || 0,
      unpaid_amount: unpaidAmountResult._sum.totalAmount || 0,
      this_month_revenue: thisMonthRevenueResult._sum.totalAmount || 0,
      collection_rate: collectionRate
    }
  } catch (error) {
    console.error('Error getting invoice stats:', error)
    return {
      total_invoices: 0,
      unpaid_invoices: 0,
      paid_invoices: 0,
      overdue_invoices: 0,
      processing_invoices: 0,
      cancelled_invoices: 0,
      invoices_this_month: 0,
      total_revenue: 0,
      unpaid_amount: 0,
      this_month_revenue: 0,
      collection_rate: 0
    }
  }
}

export async function updateInvoiceStatus(
  invoiceId: number,
  status: string,
  paymentData?: {
    payment_method?: string
    payment_reference?: string
    paid_date?: string
  }
): Promise<Invoice | null> {
  try {
    const updateData: Prisma.InvoiceUpdateInput = {
      status: status.toUpperCase() as any
    }

    // Add payment data if provided
    if (paymentData) {
      if (paymentData.payment_method) {
        updateData.paymentMethod = paymentData.payment_method
      }
      if (paymentData.payment_reference) {
        updateData.paymentReference = paymentData.payment_reference
      }
      if (paymentData.paid_date) {
        updateData.paidDate = new Date(paymentData.paid_date)
      } else if (status === 'paid') {
        updateData.paidDate = new Date()
      }
    }

    const updatedInvoice = await prisma.invoice.update({
      where: { id: invoiceId },
      data: updateData
    })

    // Create notification for invoice status change
    try {
      const invoiceForNotification = await getInvoiceById(invoiceId)
      if (invoiceForNotification) {
        const { createPaymentNotification, createReminderNotification, createSystemNotification } = await import('../notifications')
        
        const statusMessages = {
          'paid': `Payment for invoice ${invoiceForNotification.invoiceId} has been received and processed`,
          'processing': `Payment for invoice ${invoiceForNotification.invoiceId} is being processed`,
          'overdue': `Invoice ${invoiceForNotification.invoiceId} is now overdue. Please make payment as soon as possible`,
          'cancelled': `Invoice ${invoiceForNotification.invoiceId} has been cancelled`
        }
        
        const isImportant = ['paid', 'overdue'].includes(status.toLowerCase())
        
        if (status.toLowerCase() === 'paid') {
          await createPaymentNotification(
            invoiceForNotification.userId,
            invoiceForNotification.orderId?.toString() || '',
            invoiceForNotification.invoiceId,
            'Payment Received',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            isImportant,
            { skipDelivery: true }
          )
        } else if (status.toLowerCase() === 'overdue') {
          await createReminderNotification(
            invoiceForNotification.userId,
            'Payment Overdue',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            undefined,
            invoiceForNotification.invoiceId,
            isImportant
          )
        } else {
          // For other status changes, create a system notification
          await createSystemNotification(
            invoiceForNotification.userId,
            'Invoice Update',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages] || 
            `Invoice ${invoiceForNotification.invoiceId} status has been updated to ${status}`,
            `/invoices/${invoiceForNotification.invoiceId}`,
            isImportant
          )
        }
        
        console.log(`✅ Notification created for invoice ${invoiceForNotification.invoiceId} status: ${status}`)
      }
    } catch (notifError) {
      console.error('Error creating invoice status notification:', notifError)
    }

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(invoiceId, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (admin status update) failed:', webhookError)
    }

    if (status === 'paid') {
      try {
        const { markZohoInvoicePaidForLocalInvoice } = await import(
          '@/lib/services/zoho-order-finance-service'
        )
        const zohoResult = await markZohoInvoicePaidForLocalInvoice(invoiceId, paymentData)
        if (!zohoResult.synced) {
          console.error('Zoho mark-paid sync did not complete:', zohoResult.message)
        }
      } catch (zohoError) {
        console.error('Zoho mark-paid sync failed:', zohoError)
      }
    }

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating invoice status:', error)
    return null
  }
}

export async function bulkUpdateInvoiceStatus(
  invoiceIds: number[],
  status: string
): Promise<number> {
  try {
    // Update invoices individually to trigger notifications
    let updatedCount = 0
    
    for (const invoiceId of invoiceIds) {
      const updated = await updateInvoiceStatus(invoiceId, status)
      if (updated) updatedCount++
    }

    return updatedCount
  } catch (error) {
    console.error('Error bulk updating invoice status:', error)
    return 0
  }
}

export async function deleteInvoice(invoiceId: number, actorId?: number | null): Promise<boolean> {
  try {
    const now = new Date()
    const deletedById = typeof actorId === 'number' && !Number.isNaN(actorId) ? actorId : null

    const result = await prisma.invoice.updateMany({
      where: {
        id: invoiceId,
        deletedAt: null
      },
      data: {
        deletedAt: now,
        deletedById
      }
    })

    return result.count > 0
  } catch (error) {
    console.error('Error deleting invoice:', error)
    return false
  }
}

export async function markOverdueInvoices(): Promise<number> {
  try {
    const today = new Date()
    
    const result = await prisma.invoice.updateMany({
      where: {
        deletedAt: null,
        status: 'UNPAID',
        dueDate: {
          lt: today
        }
      },
      data: {
        status: 'OVERDUE'
      }
    })

    console.log(`Marked ${result.count} invoices as overdue`)
    return result.count
  } catch (error) {
    console.error('Error marking overdue invoices:', error)
    return 0
  }
}

export async function getRevenueAnalytics(startDate: Date, endDate: Date) {
  try {
    const analytics = await prisma.invoice.groupBy({
      by: ['status'],
      where: {
        deletedAt: null,
        issueDate: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: {
        id: true
      }
    })

    const result = {
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
      overdue_revenue: 0,
      total_count: 0,
      paid_count: 0,
      unpaid_count: 0,
      overdue_count: 0
    }

    analytics.forEach(item => {
      const amount = Number(item._sum.totalAmount || 0)
      const count = item._count.id

      result.total_revenue += amount
      result.total_count += count

      switch (item.status) {
        case 'PAID':
          result.paid_revenue = amount
          result.paid_count = count
          break
        case 'UNPAID':
          result.unpaid_revenue = amount
          result.unpaid_count = count
          break
        case 'OVERDUE':
          result.overdue_revenue = amount
          result.overdue_count = count
          break
      }
    })

    return result
  } catch (error) {
    console.error('Error getting revenue analytics:', error)
    return {
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
      overdue_revenue: 0,
      total_count: 0,
      paid_count: 0,
      unpaid_count: 0,
      overdue_count: 0
    }
  }
}

// Helper function to export invoices data
export async function exportInvoicesData(filters: AdminInvoiceFilters = {}) {
  try {
    const { invoices } = await getAllInvoices({ ...filters, limit: 10000, offset: 0 })
    
    return invoices.map(invoice => ({
      invoice_id: invoice.invoiceId,
      order_id: invoice.order?.orderId || '',
      customer_name: invoice.customer ? `${invoice.customer.first_name} ${invoice.customer.last_name}` : '',
      customer_company: invoice.customer?.company || '',
      customer_email: invoice.customer?.email || '',
      status: invoice.status,
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      paid_date: invoice.paid_date || '',
      subtotal: invoice.subtotal,
      tax_rate: invoice.tax_rate,
      tax_amount: invoice.tax_amount,
      total_amount: invoice.total_amount,
      payment_method: invoice.payment_method || '',
      payment_reference: invoice.payment_reference || '',
      created_at: invoice.created_at
    }))
  } catch (error) {
    console.error('Error exporting invoices data:', error)
    return []
  }
}

// Helper function to transform Prisma invoice to legacy format (local copy)
function transformInvoiceLocal(invoice: any): Invoice {
  return {
    ...invoice,
    invoice_id: invoice.invoiceId,
    order_id: invoice.orderId,
    user_id: invoice.userId,
    status: invoice.status.toLowerCase(),
    issue_date: invoice.issueDate.toISOString(),
    due_date: invoice.dueDate.toISOString(),
    paid_date: invoice.paidDate?.toISOString(),
    subtotal: invoice.subtotal.toNumber(),
    tax_rate: invoice.taxRate.toNumber(),
    tax_amount: invoice.taxAmount.toNumber(),
    total_amount: invoice.totalAmount.toNumber(),
    payment_method: invoice.paymentMethod,
    payment_reference: invoice.paymentReference,
    created_at: invoice.createdAt.toISOString(),
    updated_at: invoice.updatedAt.toISOString(),
    lineItems: invoice.lineItems?.map(transformInvoiceLineItemLocal),
    order: invoice.order ? {
      ...invoice.order,
      order_id: invoice.order.orderId,
      quote_id: invoice.order.quoteId,
      user_id: invoice.order.userId,
      status: invoice.order.status.toLowerCase(),
      created_at: invoice.order.createdAt.toISOString(),
      updated_at: invoice.order.updatedAt.toISOString()
    } : undefined
  }
}

// Helper function to transform Prisma invoice line item to legacy format (local copy)
function transformInvoiceLineItemLocal(lineItem: any) {
  return {
    ...lineItem,
    invoice_id: lineItem.invoiceId,
    unit_price: lineItem.unitPrice.toNumber(),
    total_price: lineItem.totalPrice.toNumber(),
    created_at: lineItem.createdAt.toISOString()
  }
}