import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { updateInvoiceStatus, getInvoiceById, getInvoiceByInvoiceId } from '@/lib/invoices'

async function syncZohoPaidStatus(
  numericId: number,
  paymentData: {
    paid_date: string
    payment_method: string
    payment_reference: string
  }
) {
  try {
    const { markZohoInvoicePaidForLocalInvoice } = await import(
      '@/lib/services/zoho-order-finance-service'
    )
    return await markZohoInvoicePaidForLocalInvoice(numericId, paymentData)
  } catch (zohoError) {
    return {
      synced: false,
      alreadyPaid: false,
      message: zohoError instanceof Error ? zohoError.message : 'Zoho Books payment sync failed'
    }
  }
}

/**
 * POST /api/admin/invoices/[id]/mark-paid
 * Mark an invoice as paid locally and record the payment in Zoho Books.
 * Accepts numeric DB id or invoice number (INV-...).
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuth()
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'Invoice id is required' }, { status: 400 })
    }

    let numericId: number | null = null

    if (id.startsWith('INV-')) {
      const byNumber = await getInvoiceByInvoiceId(id)
      numericId = byNumber?.id ?? null
    } else if (/^\d+$/.test(id)) {
      numericId = parseInt(id, 10)
    } else {
      const byNumber = await getInvoiceByInvoiceId(id)
      numericId = byNumber?.id ?? null
    }

    if (!numericId || Number.isNaN(numericId)) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const existing = await prisma.invoice.findFirst({
      where: { id: numericId, deletedAt: null },
      select: { id: true, status: true, invoiceId: true }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const paymentData = {
      paid_date: new Date().toISOString(),
      payment_method: 'manual',
      payment_reference: `Marked paid by admin ${user.email || user.id}`
    }

    if (existing.status === 'PAID') {
      const invoice = await getInvoiceById(numericId)
      const zoho = await syncZohoPaidStatus(numericId, paymentData)
      return NextResponse.json({
        success: true,
        message: zoho.synced
          ? 'Invoice is already paid and Zoho Books is in sync'
          : 'Invoice is already paid',
        invoice,
        zoho
      })
    }

    const updatedInvoice = await updateInvoiceStatus(numericId, 'paid', paymentData)

    if (!updatedInvoice) {
      return NextResponse.json({ error: 'Failed to mark invoice as paid' }, { status: 500 })
    }

    // Idempotent: updateInvoiceStatus already records the Zoho payment; this
    // second call reports the result (and retries if the first attempt failed).
    const zoho = await syncZohoPaidStatus(numericId, paymentData)

    return NextResponse.json({
      success: true,
      message: zoho.synced
        ? `Invoice ${existing.invoiceId} marked as paid and updated in Zoho Books`
        : `Invoice ${existing.invoiceId} marked as paid`,
      invoice: updatedInvoice,
      zoho
    })
  } catch (error) {
    console.error('Mark invoice paid error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
