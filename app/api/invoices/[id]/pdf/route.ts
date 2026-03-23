import { NextRequest, NextResponse } from 'next/server'
import { getInvoiceById, getInvoiceByInvoiceId } from '@/lib/invoices'
import { transformInvoiceToReactPDF } from '@/lib/invoice-to-react-pdf'
import { generateInvoicePDFBuffer } from '@/lib/pdf-react'
import { requireAuth } from '@/lib/middleware/auth'
import { getOrganizationInfo, getOrganizationUserIds } from '@/lib/organization'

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
    if (user.role !== 'ADMIN') {
      const orgInfo = await getOrganizationInfo(userId)
      const organizationUserIds = await getOrganizationUserIds(userId)
      const invoiceOrgId = (invoice as { organizationId?: number; organization_id?: number }).organizationId
        ?? (invoice as { organization_id?: number }).organization_id
      const invoiceUserId = (invoice as { userId?: number; user_id?: number }).userId
        ?? (invoice as { user_id?: number }).user_id

      const hasAccess =
        (orgInfo && invoiceOrgId ? invoiceOrgId === orgInfo.organizationId : false) ||
        (invoiceUserId !== undefined && organizationUserIds.includes(invoiceUserId))

      if (!hasAccess) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    const pdfData = transformInvoiceToReactPDF(invoice)
    const pdf = await generateInvoicePDFBuffer(pdfData)

    const pdfBytes: Uint8Array =
      pdf instanceof Uint8Array ? pdf : Buffer.isBuffer(pdf as any) ? new Uint8Array(pdf) : Uint8Array.from(pdf as any)
    const pdfSize = pdfBytes.byteLength ?? pdfBytes.length ?? 0

    if (!pdfBytes || pdfSize === 0) {
      console.error('Invoice PDF was empty:', {
        invoiceId: id,
        invoiceNumber: pdfData?.number,
        bytes: pdfSize ?? null,
      })
      return NextResponse.json({ error: 'Generated PDF was empty' }, { status: 500 })
    }

    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        // Use `inline` so browsers can preview in DevTools instead of forcing a download-only flow.
        'Content-Disposition': `inline; filename="invoice-${pdfData.number}.pdf"`,
        'Content-Length': String(pdfSize),
      },
    })
  } catch (error) {
    console.error('Invoice PDF error:', error)
    const message = error instanceof Error ? error.message : String(error)
    const details =
      process.env.NODE_ENV !== 'production' && error instanceof Error
        ? { message, stack: error.stack }
        : { message }
    return NextResponse.json({ error: 'Failed to generate invoice PDF', details }, { status: 500 })
  }
}
