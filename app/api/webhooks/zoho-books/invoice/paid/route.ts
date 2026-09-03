import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'
import { updateInvoiceStatus } from '@/lib/invoices'
import { zohoBooksService } from '@/lib/services/zoho-books-service'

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

function toZohoDate(value?: string): string {
  if (!value) return new Date().toISOString().split('T')[0]
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10)
  return parsed.toISOString().split('T')[0]
}

/**
 * POST /api/webhooks/zoho-books/invoice/paid
 * Auth: static env token via Authorization: Bearer <token> or body.auth_token
 * Env: ZOHO_INVOICE_PAID_WEBHOOK_TOKEN (fallback: ZOHO_INVOICE_WEBHOOK_SECRET)
 * Body: { zohoInvoiceId } (also accepts invoice_id / invoice.invoice_id)
 */
export async function POST(request: NextRequest) {
  const requestId = `zoho-paid-${Date.now()}`
  const trace: string[] = []
  const addTrace = (message: string) => {
    const line = `[${new Date().toISOString()}][${requestId}] ${message}`
    trace.push(line)
    console.log(line)
  }

  try {
    addTrace('Zoho invoice paid webhook received')
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const invoicePayload = (body.invoice && typeof body.invoice === 'object'
      ? (body.invoice as Record<string, unknown>)
      : {}) as Record<string, unknown>

    const expectedToken = getConfiguredWebhookToken()
    if (!expectedToken) {
      addTrace('ZOHO_INVOICE_PAID_WEBHOOK_TOKEN is not configured')
      return NextResponse.json(
        { error: 'Webhook token is not configured', requestId },
        { status: 500 }
      )
    }

    const providedToken = extractProvidedToken(request, body)
    if (!tokensMatch(providedToken, expectedToken)) {
      addTrace('Webhook token authentication failed')
      return NextResponse.json(
        { error: 'Authentication required', requestId },
        { status: 401 }
      )
    }
    addTrace('Webhook token authenticated')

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
      addTrace('Validation failed: missing zohoInvoiceId / invoice number')
      return NextResponse.json(
        { error: 'zohoInvoiceId is required', requestId, trace },
        { status: 400 }
      )
    }

    let zohoStatus = firstString(body.status, invoicePayload.status).toLowerCase()
    let paidDate = firstString(
      body.paid_date,
      body.last_payment_date,
      invoicePayload.last_payment_date,
      invoicePayload.date
    )
    let resolvedZohoInvoiceId = zohoInvoiceId

    if (resolvedZohoInvoiceId) {
      try {
        const zohoInvoiceResponse = await zohoBooksService.getInvoice(resolvedZohoInvoiceId)
        const zohoInvoice = zohoInvoiceResponse.invoice
        zohoStatus = String(zohoInvoice.status || zohoStatus).toLowerCase()
        const balance = Number(zohoInvoice.balance ?? 0)
        if (!invoiceNumber && zohoInvoice.invoice_number) {
          addTrace(`Zoho invoice_number=${zohoInvoice.invoice_number}`)
        }
        if (zohoStatus !== 'paid' && balance > 0) {
          addTrace(`Zoho invoice is not paid (status=${zohoStatus}, balance=${balance})`)
          return NextResponse.json(
            {
              success: false,
              error: 'Zoho invoice is not paid',
              requestId,
              trace,
              data: { zohoInvoiceId: resolvedZohoInvoiceId, status: zohoStatus, balance }
            },
            { status: 409 }
          )
        }
        zohoStatus = zohoStatus === 'paid' || balance <= 0 ? 'paid' : zohoStatus
        addTrace(`Zoho invoice confirmed paid (status=${zohoStatus}, balance=${balance})`)
      } catch (zohoError) {
        addTrace(
          `Could not fetch Zoho invoice, using payload status: ${
            zohoError instanceof Error ? zohoError.message : String(zohoError)
          }`
        )
      }
    }

    let localInvoice = resolvedZohoInvoiceId
      ? await prisma.invoice.findFirst({
          where: {
            zohoInvoiceId: resolvedZohoInvoiceId,
            deletedAt: null,
            status: { not: 'CANCELLED' }
          },
          orderBy: { createdAt: 'desc' }
        })
      : null

    if (!localInvoice && invoiceNumber) {
      localInvoice = await prisma.invoice.findFirst({
        where: {
          invoiceId: invoiceNumber,
          deletedAt: null,
          status: { not: 'CANCELLED' }
        },
        orderBy: { createdAt: 'desc' }
      })
      addTrace(
        localInvoice
          ? `Matched local invoice by invoice number ${invoiceNumber}`
          : `No local invoice match for invoice number ${invoiceNumber}`
      )
    } else {
      addTrace(
        localInvoice
          ? `Matched local invoice ${localInvoice.invoiceId} by zohoInvoiceId`
          : 'No local invoice match by zohoInvoiceId'
      )
    }

    if (!localInvoice) {
      return NextResponse.json(
        {
          error: 'Local invoice not found',
          zohoInvoiceId: resolvedZohoInvoiceId || null,
          invoiceNumber: invoiceNumber || null,
          requestId,
          trace
        },
        { status: 404 }
      )
    }

    if (localInvoice.status === 'PAID') {
      addTrace(`Local invoice ${localInvoice.invoiceId} is already paid`)
      return NextResponse.json({
        success: true,
        message: 'Invoice is already paid',
        requestId,
        trace,
        data: {
          localInvoiceId: localInvoice.invoiceId,
          zohoInvoiceId: resolvedZohoInvoiceId || localInvoice.zohoInvoiceId
        }
      })
    }

    const updated = await updateInvoiceStatus(
      localInvoice.id,
      'paid',
      {
        payment_method: 'zoho',
        payment_reference: `Marked paid in Zoho Books${resolvedZohoInvoiceId ? ` (${resolvedZohoInvoiceId})` : ''}`,
        paid_date: toZohoDate(paidDate)
      },
      { skipZohoSync: true }
    )

    if (!updated) {
      addTrace('Failed to update local invoice status')
      return NextResponse.json(
        { error: 'Failed to mark local invoice as paid', requestId, trace },
        { status: 500 }
      )
    }

    if (resolvedZohoInvoiceId && !localInvoice.zohoInvoiceId) {
      await prisma.invoice.update({
        where: { id: localInvoice.id },
        data: { zohoInvoiceId: resolvedZohoInvoiceId }
      })
    }

    await prisma.invoiceNote.create({
      data: {
        invoiceId: localInvoice.id,
        content: `Invoice marked as paid from Zoho Books webhook${
          resolvedZohoInvoiceId ? ` (${resolvedZohoInvoiceId})` : ''
        }.`,
        type: 'SYSTEM_UPDATE',
        authorName: 'Zoho Webhook',
        activityType: 'zoho_mark_paid',
        isInternal: true
      }
    }).catch((noteError) => {
      console.warn('Failed to write Zoho paid webhook note:', noteError)
    })

    addTrace(`Local invoice ${localInvoice.invoiceId} marked as paid`)
    return NextResponse.json({
      success: true,
      message: `Invoice ${localInvoice.invoiceId} marked as paid`,
      requestId,
      trace,
      data: {
        localInvoiceId: localInvoice.invoiceId,
        zohoInvoiceId: resolvedZohoInvoiceId || localInvoice.zohoInvoiceId
      }
    })
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error)
    addTrace(`Webhook failed: ${errMsg}`)
    console.error('Zoho invoice paid webhook failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: errMsg,
        requestId,
        trace
      },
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
