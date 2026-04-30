import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { getTaxRates } from '@/lib/invoices'

type TaxBreakdown = {
  gstRate: number
  gstAmount: number
  qstRate: number
  qstAmount: number
  hstRate: number
  hstAmount: number
  pstRate: number
  pstAmount: number
}
``
function toNum(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function detectTaxType(name: string): 'gst' | 'qst' | 'hst' | 'pst' | null {
  const upper = String(name || '').toUpperCase()
  if (!upper) return null
  if (upper.includes('HST')) return 'hst'
  if (upper.includes('QST')) return 'qst'
  if (upper.includes('PST')) return 'pst'
  if (upper.includes('GST')) return 'gst'
  return null
}

function sumTaxAmounts(tax: TaxBreakdown): number {
  return tax.gstAmount + tax.qstAmount + tax.hstAmount + tax.pstAmount
}

function buildZeroTaxBreakdown(): TaxBreakdown {
  return {
    gstRate: 0,
    gstAmount: 0,
    qstRate: 0,
    qstAmount: 0,
    hstRate: 0,
    hstAmount: 0,
    pstRate: 0,
    pstAmount: 0,
  }
}

// POST /api/webhooks/zoho-books/invoice
// Body: { zohoInvoiceId: string }
export async function POST(request: NextRequest) {
  const requestId = `zoho-inv-${Date.now()}`
  const trace: string[] = []
  const addTrace = (message: string) => {
    const line = `[${new Date().toISOString()}][${requestId}] ${message}`
    trace.push(line)
    console.log(line)
  }

  addTrace('Webhook request received')
  try {
    const webhookSecret = process.env.ZOHO_INVOICE_WEBHOOK_SECRET
    if (webhookSecret) {
      const provided = request.headers.get('x-webhook-secret')
      if (!provided || provided !== webhookSecret) {
        addTrace('Webhook secret validation failed')
        return NextResponse.json(
          { error: 'Invalid webhook secret', requestId, trace },
          { status: 401 }
        )
      }
      addTrace('Webhook secret validated')
    }

    const body = await request.json()
    addTrace('Parsed JSON body')
    const zohoInvoiceId = String(body?.zohoInvoiceId || '').trim()
    if (!zohoInvoiceId) {
      addTrace('Validation failed: missing zohoInvoiceId')
      return NextResponse.json(
        { error: 'zohoInvoiceId is required', requestId, trace },
        { status: 400 }
      )
    }
    addTrace(`Processing zohoInvoiceId=${zohoInvoiceId}`)

    const zohoInvoiceResponse = await zohoBooksService.getInvoice(zohoInvoiceId)
    addTrace('Fetched invoice from Zoho Books')
    const zohoInvoice = zohoInvoiceResponse.invoice as any
    const invoiceNumber = String(zohoInvoice?.invoice_number || '').trim()
    addTrace(`Zoho invoice_number=${invoiceNumber || 'N/A'}`)

    let localInvoice = await prisma.invoice.findFirst({
      where: {
        zohoInvoiceId,
        deletedAt: null,
        status: { not: 'CANCELLED' }
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        order: {
          include: {
            quote: true
          }
        }
      }
    })
    addTrace(localInvoice ? 'Matched local invoice by zohoInvoiceId' : 'No local invoice match by zohoInvoiceId')

    if (!localInvoice && invoiceNumber) {
      localInvoice = await prisma.invoice.findFirst({
        where: {
          invoiceId: invoiceNumber,
          deletedAt: null,
          status: { not: 'CANCELLED' }
        },
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          order: {
            include: {
              quote: true
            }
          }
        }
      })
      addTrace(localInvoice ? 'Matched local invoice by invoice_number fallback' : 'No local invoice match by invoice_number fallback')
    }

    if (!localInvoice) {
      addTrace('Local invoice not found, returning 404')
      return NextResponse.json(
        {
          error: 'Local invoice not found',
          zohoInvoiceId,
          invoiceNumber: invoiceNumber || null,
          requestId,
          trace
        },
        { status: 404 }
      )
    }

    const subTotal = toNum(zohoInvoice?.sub_total)
    const taxTotal = toNum(zohoInvoice?.tax_total)
    const total = toNum(zohoInvoice?.total) || subTotal + taxTotal
    const effectiveRate = subTotal > 0 ? (taxTotal / subTotal) * 100 : 0
    addTrace(`Zoho totals parsed: subtotal=${subTotal}, tax=${taxTotal}, total=${total}`)

    const breakdown = buildZeroTaxBreakdown()
    const taxesFromZoho = Array.isArray(zohoInvoice?.taxes) ? zohoInvoice.taxes : []
    addTrace(`Zoho tax rows count=${taxesFromZoho.length}`)

    // 1) Prefer explicit tax split from Zoho payload.
    if (taxesFromZoho.length > 0) {
      for (const taxRow of taxesFromZoho) {
        const amount = toNum((taxRow as any)?.tax_amount)
        const rate = toNum((taxRow as any)?.tax_percentage)
        const kind = detectTaxType(String((taxRow as any)?.tax_name || (taxRow as any)?.name || ''))
        if (!kind) continue

        if (kind === 'gst') {
          breakdown.gstAmount += amount
          if (rate > 0) breakdown.gstRate = rate
        } else if (kind === 'qst') {
          breakdown.qstAmount += amount
          if (rate > 0) breakdown.qstRate = rate
        } else if (kind === 'hst') {
          breakdown.hstAmount += amount
          if (rate > 0) breakdown.hstRate = rate
        } else if (kind === 'pst') {
          breakdown.pstAmount += amount
          if (rate > 0) breakdown.pstRate = rate
        }
      }
      addTrace('Applied explicit Zoho tax split')
    }

    // 2) If Zoho did not return split taxes but tax total exists, infer from line item tax name.
    if (sumTaxAmounts(breakdown) <= 0 && taxTotal > 0) {
      const firstLine = Array.isArray(zohoInvoice?.line_items) ? zohoInvoice.line_items[0] : null
      const guessedKind = detectTaxType(String(firstLine?.tax_name || ''))
      if (guessedKind === 'hst') {
        breakdown.hstAmount = taxTotal
        breakdown.hstRate = firstLine?.tax_percentage ? toNum(firstLine.tax_percentage) : 0
      } else if (guessedKind === 'qst') {
        breakdown.qstAmount = taxTotal
        breakdown.qstRate = firstLine?.tax_percentage ? toNum(firstLine.tax_percentage) : 0
      } else if (guessedKind === 'pst') {
        breakdown.pstAmount = taxTotal
        breakdown.pstRate = firstLine?.tax_percentage ? toNum(firstLine.tax_percentage) : 0
      } else if (guessedKind === 'gst') {
        breakdown.gstAmount = taxTotal
        breakdown.gstRate = firstLine?.tax_percentage ? toNum(firstLine.tax_percentage) : 0
      }
      addTrace(`Tax split inferred from line item tax_name kind=${guessedKind || 'unknown'}`)
    }

    // 3) Fallback: derive split from our province tax mapping when Zoho split is absent.
    if (sumTaxAmounts(breakdown) <= 0 && taxTotal > 0) {
      const province = localInvoice.order?.quote?.deliveryState
      addTrace(`Tax split fallback via province mapping for province=${province || 'N/A'}`)
      const derived = await getTaxRates({ province, country: 'Canada' })
      const totalRate = toNum(derived.gstRate) + toNum(derived.qstRate) + toNum(derived.hstRate) + toNum(derived.pstRate)

      if (totalRate > 0 && subTotal > 0) {
        breakdown.gstRate = toNum(derived.gstRate)
        breakdown.qstRate = toNum(derived.qstRate)
        breakdown.hstRate = toNum(derived.hstRate)
        breakdown.pstRate = toNum(derived.pstRate)
        breakdown.gstAmount = (subTotal * breakdown.gstRate) / 100
        breakdown.qstAmount = (subTotal * breakdown.qstRate) / 100
        breakdown.hstAmount = (subTotal * breakdown.hstRate) / 100
        breakdown.pstAmount = (subTotal * breakdown.pstRate) / 100

        // Keep consistency with Zoho tax_total (rounding/precision alignment).
        const computed = sumTaxAmounts(breakdown)
        const delta = taxTotal - computed
        if (Math.abs(delta) > 0.0001) {
          if (breakdown.hstAmount > 0) breakdown.hstAmount += delta
          else if (breakdown.qstAmount > 0) breakdown.qstAmount += delta
          else if (breakdown.pstAmount > 0) breakdown.pstAmount += delta
          else breakdown.gstAmount += delta
        }
        addTrace(`Adjusted tax rounding delta=${delta}`)
      }
    }
    addTrace(
      `Final tax breakdown gst=${breakdown.gstAmount}, qst=${breakdown.qstAmount}, hst=${breakdown.hstAmount}, pst=${breakdown.pstAmount}`
    )

    const zohoLineItems = Array.isArray(zohoInvoice?.line_items) ? zohoInvoice.line_items : []
    const normalizedLineItems = zohoLineItems.map((item: any) => {
      const quantity = Math.max(1, Math.round(toNum(item?.quantity) || 1))
      const unitPrice = toNum(item?.rate)
      const totalPrice = toNum(item?.item_total) || unitPrice * quantity
      return {
        unitPrice,
        totalPrice
      }
    })
    addTrace(`Zoho line items parsed count=${normalizedLineItems.length}`)

    await prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: { id: localInvoice.id },
        data: {
          zohoInvoiceId,
          subtotal: subTotal,
          taxRate: effectiveRate,
          taxAmount: taxTotal,
          totalAmount: total,
          gstRate: breakdown.gstRate,
          gstAmount: breakdown.gstAmount,
          qstRate: breakdown.qstRate,
          qstAmount: breakdown.qstAmount,
          hstRate: breakdown.hstRate,
          hstAmount: breakdown.hstAmount,
          pstRate: breakdown.pstRate,
          pstAmount: breakdown.pstAmount,
        }
      })

      await tx.order.update({
        where: { id: localInvoice.orderId },
        data: {
          customerPrice: subTotal
        }
      })

      if (normalizedLineItems.length > 0) {
        const existingLineItems = await tx.invoiceLineItem.findMany({
          where: { invoiceId: localInvoice.id },
          orderBy: { id: 'asc' }
        })

        const countToUpdate = Math.min(existingLineItems.length, normalizedLineItems.length)
        for (let i = 0; i < countToUpdate; i++) {
          const target = existingLineItems[i]
          const incoming = normalizedLineItems[i]
          await tx.invoiceLineItem.update({
            where: { id: target.id },
            data: {
              unitPrice: incoming.unitPrice,
              totalPrice: incoming.totalPrice
            }
          })
        }
      }

      await tx.invoiceNote.create({
        data: {
          invoiceId: localInvoice.id,
          content: `Zoho webhook sync applied from Zoho invoice ${zohoInvoiceId}. Totals, order customer price, and line item amounts refreshed for consistency.`,
          type: 'SYSTEM_UPDATE',
          authorName: 'Zoho Webhook',
          activityType: 'zoho_sync',
          isInternal: true
        }
      })
    })
    addTrace(`Updated local invoice ${localInvoice.invoiceId} financial fields`)
    addTrace(`Updated order ${localInvoice.order.orderId} customer price to ${subTotal} (subtotal before tax)`)
    if (normalizedLineItems.length > 0) {
      addTrace(`Updated local line item amounts from Zoho count=${normalizedLineItems.length}`)
    } else {
      addTrace('Skipped line item replacement because Zoho line items are empty')
    }
    addTrace('Created invoice note for webhook sync')

    return NextResponse.json({
      success: true,
      message: 'Invoice synced from Zoho Books successfully',
      requestId,
      trace,
      data: {
        localInvoiceId: localInvoice.invoiceId,
        zohoInvoiceId,
        syncedTotals: {
          subtotal: subTotal,
          taxAmount: taxTotal,
          totalAmount: total
        },
        syncedTaxBreakdown: breakdown
      }
    })
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error)
    addTrace(`Webhook failed: ${errMsg}`)
    console.error('Zoho invoice webhook sync failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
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
    message: 'Zoho invoice webhook endpoint is active',
    route: '/api/webhooks/zoho-books/invoice'
  })
}

