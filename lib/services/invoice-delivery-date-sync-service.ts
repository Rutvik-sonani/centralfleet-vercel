import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'

function startOfTodayLocal(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function addOneMonth(date: Date): Date {
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()

  const nextMonthFirstDay = new Date(year, month + 1, 1)
  const lastDayOfNextMonth = new Date(year, month + 2, 0).getDate()
  const safeDay = Math.min(day, lastDayOfNextMonth)

  return new Date(
    nextMonthFirstDay.getFullYear(),
    nextMonthFirstDay.getMonth(),
    safeDay
  )
}

export async function syncInvoiceDatesOnDelivery(orderId: number): Promise<void> {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: {
        orderId,
        deletedAt: null,
        status: { not: 'CANCELLED' }
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        invoiceId: true,
        zohoInvoiceId: true
      }
    })

    if (!invoice) {
      await logZohoSyncEvent({
        entity: 'order_invoice_dates_delivery_sync',
        status: 'info',
        message: 'Skipped delivery date sync: no active invoice found',
        metadata: { orderId }
      })
      return
    }

    const issueDate = startOfTodayLocal()
    const dueDate = addOneMonth(issueDate)

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        issueDate,
        dueDate
      }
    })

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(invoice.id, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (delivery date sync) failed:', webhookError)
    }

    if (invoice.zohoInvoiceId) {
      await zohoBooksService.updateInvoiceDatesOnly(invoice.zohoInvoiceId, issueDate, dueDate)
    }

    await logZohoSyncEvent({
      entity: 'order_invoice_dates_delivery_sync',
      status: 'success',
      message: 'Invoice issue and due dates synced on delivery',
      metadata: {
        orderId,
        invoiceId: invoice.invoiceId,
        zohoInvoiceId: invoice.zohoInvoiceId || null,
        issueDate: issueDate.toISOString().split('T')[0],
        dueDate: dueDate.toISOString().split('T')[0]
      }
    })
  } catch (error) {
    await logZohoSyncEvent({
      entity: 'order_invoice_dates_delivery_sync',
      status: 'error',
      message: 'Failed to sync invoice issue/due dates on delivery',
      metadata: {
        orderId,
        error: error instanceof Error ? error.message : String(error)
      }
    })
  }
}
