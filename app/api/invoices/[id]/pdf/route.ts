import { NextRequest, NextResponse } from 'next/server'
import { getInvoiceById, getInvoiceByInvoiceId } from '@/lib/invoices'
import { transformInvoiceToReactPDF } from '@/lib/invoice-to-react-pdf'
import { generateInvoicePDFBuffer } from '@/lib/pdf-react'
import { requireAuth } from '@/lib/middleware/auth'

/**
 * Customer-facing invoice PDF (same design as admin PDF / popup).
 * Returns PDF only if the invoice belongs to the current user.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth(request)
  if (authError) return authError

  const { user } = await import('@/lib/auth').then((m) => m.getAuth())
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  try {
    const { id } = await params
    let invoice: Awaited<ReturnType<typeof getInvoiceById>> = null

    if (id.startsWith('INV-')) {
      invoice = await getInvoiceByInvoiceId(id)
    } else {
      const numericId = parseInt(id, 10)
      if (!Number.isNaN(numericId)) invoice = await getInvoiceById(numericId)
    }

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const userId = typeof user.id === 'string' ? parseInt(user.id, 10) : user.id
    const invoiceUserId = (invoice as { userId?: number; user_id?: number }).userId ?? (invoice as { user_id?: number }).user_id
    if (invoiceUserId !== undefined && invoiceUserId !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const pdfData = transformInvoiceToReactPDF(invoice)
    const pdf = await generateInvoicePDFBuffer(pdfData)

    return new NextResponse(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${pdfData.number}.pdf"`,
        'Content-Length': String(pdf.length),
      },
    })
  } catch (error) {
    console.error('Invoice PDF error:', error)
    return NextResponse.json(
      { error: 'Failed to generate invoice PDF' },
      { status: 500 }
    )
  }
}
