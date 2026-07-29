import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { updateInvoiceStatus, getInvoiceById, getInvoiceByInvoiceId } from '@/lib/invoices'

/**
 * POST /api/admin/invoices/[id]/mark-paid
 * Simple endpoint: mark an invoice as paid.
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
      // Fallback: try invoice number lookup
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

    if (existing.status === 'PAID') {
      const invoice = await getInvoiceById(numericId)
      return NextResponse.json({
        success: true,
        message: 'Invoice is already paid',
        invoice
      })
    }

    const updatedInvoice = await updateInvoiceStatus(numericId, 'paid', {
      paid_date: new Date().toISOString(),
      payment_method: 'manual',
      payment_reference: `Marked paid by admin ${user.email || user.id}`
    })

    if (!updatedInvoice) {
      return NextResponse.json({ error: 'Failed to mark invoice as paid' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Invoice ${existing.invoiceId} marked as paid`,
      invoice: updatedInvoice
    })
  } catch (error) {
    console.error('Mark invoice paid error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
