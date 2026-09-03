import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'
import { updateInvoiceStatus } from '@/lib/invoices'

function getConfiguredWebhookToken(): string {
  return (
    process.env.ZOHO_INVOICE_PAID_WEBHOOK_TOKEN?.trim() ||
    process.env.ZOHO_INVOICE_WEBHOOK_SECRET?.trim() ||
    ''
  )
}

function extractProvidedToken(request: NextRequest, body: Record<string, unknown>): string {
  const header = request.headers.get('authorization') || ''
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim()
  }
  return String(
    body.auth_token ||
    body.token ||
    request.headers.get('x-webhook-secret') ||
    ''
  ).trim()
}

function tokensMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expected)
  if (providedBuffer.length !== expectedBuffer.length) return false
  return timingSafeEqual(providedBuffer, expectedBuffer)
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    const text = String(value || '').trim()
    if (text) return text
  }
  return ''
}

/**
 * POST /api/webhooks/zoho-books/invoice/paid
 * Auth: static env token via Authorization: Bearer <token> or body.auth_token
 * Env: ZOHO_INVOICE_PAID_WEBHOOK_TOKEN (fallback: ZOHO_INVOICE_WEBHOOK_SECRET)
 * Body: { zohoInvoiceId } or { invoice_id } or { invoice_number }
 * Marks the matching local invoice as paid. Does not call Zoho Books.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const invoicePayload = (body.invoice && typeof body.invoice === 'object'
      ? (body.invoice as Record<string, unknown>)
      : {}) as Record<string, unknown>

    const expectedToken = getConfiguredWebhookToken()
    if (!expectedToken) {
      return NextResponse.json({ error: 'Webhook token is not configured' }, { status: 500 })
    }

    const providedToken = extractProvidedToken(request, body)
    if (!tokensMatch(providedToken, expectedToken)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const zohoInvoiceId = firstString(
      body.zohoInvoiceId,
      body.invoice_id,
      body.invoiceId,
      invoicePayload.invoice_id,
      invoicePayload.invoiceId
    )
    const invoiceNumber = firstString(
      body.invoice_number,
      body.invoiceNumber,
      invoicePayload.invoice_number,
      invoicePayload.invoiceNumber
    )

    if (!zohoInvoiceId && !invoiceNumber) {
      return NextResponse.json({ error: 'zohoInvoiceId is required' }, { status: 400 })
    }

    const localInvoice = await prisma.invoice.findFirst({
      where: {
        deletedAt: null,
        status: { not: 'CANCELLED' },
        OR: [
          ...(zohoInvoiceId ? [{ zohoInvoiceId }] : []),
          ...(invoiceNumber ? [{ invoiceId: invoiceNumber }] : [])
        ]
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, invoiceId: true, status: true }
    })

    if (!localInvoice) {
      return NextResponse.json({ error: 'Local invoice not found' }, { status: 404 })
    }

    if (localInvoice.status === 'PAID') {
      return NextResponse.json({
        success: true,
        message: 'Invoice is already paid',
        invoiceId: localInvoice.invoiceId
      })
    }

    const updated = await updateInvoiceStatus(
      localInvoice.id,
      'paid',
      {
        payment_method: 'zoho',
        payment_reference: 'Marked paid in Zoho Books',
        paid_date: new Date().toISOString()
      },
      { skipZohoSync: true }
    )

    if (!updated) {
      return NextResponse.json({ error: 'Failed to mark invoice as paid' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Invoice ${localInvoice.invoiceId} marked as paid`,
      invoiceId: localInvoice.invoiceId
    })
  } catch (error) {
    console.error('Zoho invoice paid webhook failed:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Zoho invoice paid webhook endpoint is active',
    route: '/api/webhooks/zoho-books/invoice/paid'
  })
}
