import { NextRequest, NextResponse } from 'next/server'
import { getInvoiceById, getInvoiceByInvoiceId } from '@/lib/invoices'
import { transformInvoiceForView } from '@/lib/invoice-transform'
import { generateInvoicePDFHTML } from '@/lib/invoice-pdf-html'
import { generatePDFFromHTML } from '@/lib/pdf-puppeteer'
import { requireAdmin } from '@/lib/middleware/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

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

    const viewData = transformInvoiceForView(invoice as Parameters<typeof transformInvoiceForView>[0])
    const baseUrl = request.nextUrl.origin
    const html = generateInvoicePDFHTML(viewData, baseUrl)
    const pdf = await generatePDFFromHTML(html)

    return new NextResponse(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${viewData.number}.pdf"`,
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
