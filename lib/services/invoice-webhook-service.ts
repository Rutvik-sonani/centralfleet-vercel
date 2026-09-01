import { prisma } from '@/lib/prisma'
import { normalizeProvinceToCode } from '@/lib/config/canada-tax-rates'

const INVOICE_BRIDGE_ID_MAX_LENGTH = 30
const ORDER_BRIDGE_ID_MAX_LENGTH = 30
const INQUIRY_BRIDGE_ID_MAX_LENGTH = 20

export type InvoiceWebhookAction = 'create' | 'update'

export interface InvoiceWebhookPayload {
  auth_token: string
  action: InvoiceWebhookAction
  invoice_id: string
  order_id: string
  inquiry_id?: string
  amount: number
  subtotal_before_tax: number
  gst_rate: number
  gst_amount: number
  pst_rate: number
  pst_amount: number
  qst_rate: number
  qst_amount: number
  hst_rate: number
  hst_amount: number
  tax_amount: number
  tax_rate: number
  tax_province: string
  tax_code: string
  total_due: number
  invoice_date: string
  due_date: string
  status: string
  notes?: string
}

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037').replace(
    /\/$/,
    ''
  )
}

function getInvoiceWebhookUrl(): string {
  const explicit = process.env.INVOICE_WEBHOOK_URL?.trim()
  if (explicit) return explicit
  return `${getWebhookBaseUrl()}/api/webhook/invoices/admin`
}

function getWebhookSecret(): string | undefined {
  return (
    process.env.INVOICE_WEBHOOK_ADMIN_SECRET?.trim() ||
    process.env.ORDER_WEBHOOK_ADMIN_SECRET?.trim() ||
    undefined
  )
}

function trimId(id: string | undefined, max: number): string {
  if (!id) return ''
  return id.trim().slice(0, max)
}

function decimalToNumber(value: unknown): number {
  if (value == null) return 0
  const num = Number(value)
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0
}

function formatDateOnly(value: Date | string | null | undefined): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function formatRatePart(label: string, rate: number): string | null {
  if (!(rate > 0)) return null
  const display = Number.isInteger(rate) ? String(rate) : String(rate)
  return `${label} ${display}`
}

function buildTaxCode(
  gstRate: number,
  pstRate: number,
  qstRate: number,
  hstRate: number
): string {
  const parts = [
    formatRatePart('HST', hstRate),
    formatRatePart('GST', gstRate),
    formatRatePart('QST', qstRate),
    formatRatePart('PST', pstRate),
  ].filter(Boolean)

  return parts.length > 0 ? parts.join(' ') : 'GST 0'
}

function resolveTaxProvince(pickupState?: string | null, pickupAddress?: string | null): string {
  const fromState = normalizeProvinceToCode(pickupState)
  if (fromState && fromState.length <= 2) return fromState

  const combined = `${pickupState || ''} ${pickupAddress || ''}`.toUpperCase()
  const codeMatch = combined.match(/\b(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\b/)
  return codeMatch?.[1] || fromState || ''
}

async function loadInvoiceBridgeContext(invoiceId: number) {
  return prisma.invoice.findFirst({
    where: { id: invoiceId, deletedAt: null },
    include: {
      order: {
        select: {
          orderId: true,
          quote: {
            select: {
              quoteId: true,
              pickupState: true,
              pickupAddress: true,
            },
          },
        },
      },
    },
  })
}

export async function buildInvoiceWebhookPayload(
  invoiceId: number,
  authToken: string,
  action: InvoiceWebhookAction
): Promise<InvoiceWebhookPayload | null> {
  const invoice = await loadInvoiceBridgeContext(invoiceId)
  if (!invoice) return null

  const gstRate = decimalToNumber(invoice.gstRate)
  const gstAmount = decimalToNumber(invoice.gstAmount)
  const pstRate = decimalToNumber(invoice.pstRate)
  const pstAmount = decimalToNumber(invoice.pstAmount)
  const qstRate = decimalToNumber(invoice.qstRate)
  const qstAmount = decimalToNumber(invoice.qstAmount)
  const hstRate = decimalToNumber(invoice.hstRate)
  const hstAmount = decimalToNumber(invoice.hstAmount)
  const subtotal = decimalToNumber(invoice.subtotal)
  const taxAmount = decimalToNumber(invoice.taxAmount)
  const taxRate = decimalToNumber(invoice.taxRate)
  const totalDue = decimalToNumber(invoice.totalAmount)
  const taxProvince = resolveTaxProvince(
    invoice.order?.quote?.pickupState,
    invoice.order?.quote?.pickupAddress
  )

  return {
    auth_token: authToken,
    action,
    invoice_id: trimId(invoice.invoiceId, INVOICE_BRIDGE_ID_MAX_LENGTH),
    order_id: trimId(invoice.order?.orderId, ORDER_BRIDGE_ID_MAX_LENGTH),
    inquiry_id: trimId(invoice.order?.quote?.quoteId, INQUIRY_BRIDGE_ID_MAX_LENGTH) || undefined,
    amount: subtotal,
    subtotal_before_tax: subtotal,
    gst_rate: gstRate,
    gst_amount: gstAmount,
    pst_rate: pstRate,
    pst_amount: pstAmount,
    qst_rate: qstRate,
    qst_amount: qstAmount,
    hst_rate: hstRate,
    hst_amount: hstAmount,
    tax_amount: taxAmount,
    tax_rate: taxRate,
    tax_province: taxProvince,
    tax_code: buildTaxCode(gstRate, pstRate, qstRate, hstRate),
    total_due: totalDue,
    invoice_date: formatDateOnly(invoice.issueDate),
    due_date: formatDateOnly(invoice.dueDate),
    status: String(invoice.status || 'unpaid').toLowerCase(),
    notes: invoice.notes || undefined,
  }
}

async function postInvoiceWebhook(
  payload: InvoiceWebhookPayload,
  label: string
): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) {
    console.warn(
      '[INVOICE WEBHOOK] INVOICE_WEBHOOK_ADMIN_SECRET is not set; skipping invoice webhook'
    )
    return
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(getInvoiceWebhookUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[INVOICE WEBHOOK] ${label} failed (${response.status}) for invoice ${payload.invoice_id}:`,
        body || response.statusText
      )
      return
    }

    console.log(
      `[INVOICE WEBHOOK] ${label} sent for invoice ${payload.invoice_id} (${payload.action})`
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[INVOICE WEBHOOK] ${label} error for invoice ${payload.invoice_id}:`,
      message
    )
  } finally {
    clearTimeout(timeout)
  }
}

async function runInvoiceBridgeSync(
  invoiceId: number,
  action: InvoiceWebhookAction
): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) return

  const payload = await buildInvoiceWebhookPayload(invoiceId, secret, action)
  if (!payload) {
    console.warn(`[INVOICE WEBHOOK] Invoice ${invoiceId} not found for bridge ${action}`)
    return
  }

  await postInvoiceWebhook(payload, `Invoice bridge ${action}`)
}

/**
 * Fire-and-forget: sync invoice create/update to bridge API.
 * Never throws; does not block the caller.
 */
export function syncInvoiceBridgeOnInvoiceChange(
  invoiceId: number,
  action: InvoiceWebhookAction = 'update'
): void {
  if (!invoiceId) return
  setImmediate(() => {
    void runInvoiceBridgeSync(invoiceId, action)
  })
}
