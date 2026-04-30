import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'

function toNum(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function normalize(value: unknown): string {
  return String(value || '').trim()
}

function deriveOrderIdFromPurchaseOrderNumber(purchaseOrderNumber: string): string {
  const raw = normalize(purchaseOrderNumber)
  if (!raw) return ''
  if (raw.startsWith('PO-')) return normalize(raw.slice(3))
  return ''
}

function derivePurchaseOrderNetAmount(purchaseOrder: any): number {
  const subTotal = toNum(purchaseOrder?.sub_total)
  if (subTotal > 0) return subTotal

  const lineItems = Array.isArray(purchaseOrder?.line_items) ? purchaseOrder.line_items : []
  return lineItems.reduce((acc: number, item: any) => {
    const itemTotal = toNum(item?.item_total) || toNum(item?.total) || toNum(item?.amount)
    if (itemTotal > 0) return acc + itemTotal
    const rate = toNum(item?.rate)
    const quantity = toNum(item?.quantity) || 1
    return acc + rate * quantity
  }, 0)
}

type CarrierCostSemantics = 'total' | 'per_vehicle'

function detectCarrierCostSemantics(input: {
  vehicleCount: number
  carrierCost: number
  carrierCostPerVehicle: number
}): CarrierCostSemantics {
  const vehicleCount = Math.max(1, Math.round(input.vehicleCount || 1))
  const carrierCost = toNum(input.carrierCost)
  const perVehicle = toNum(input.carrierCostPerVehicle)

  if (vehicleCount <= 1) return 'total'
  if (carrierCost <= 0 && perVehicle > 0) return 'per_vehicle'
  if (perVehicle <= 0 && carrierCost > 0) return 'total'

  const totalFromPerVehicle = perVehicle * vehicleCount
  const epsilon = 0.01
  if (Math.abs(totalFromPerVehicle - carrierCost) <= epsilon) return 'total'
  if (Math.abs(perVehicle - carrierCost) <= epsilon) return 'per_vehicle'

  return 'total'
}

// POST /api/webhooks/zoho-books/purchase-order
// Body: { zohoPurchaseOrderId: string } (or purchaseOrderId / purchaseorder_id)
export async function POST(request: NextRequest) {
  const requestId = `zoho-po-${Date.now()}`
  const trace: string[] = []
  const addTrace = (message: string) => {
    const line = `[${new Date().toISOString()}][${requestId}] ${message}`
    trace.push(line)
    console.log(line)
  }

  addTrace('Purchase order webhook request received')
  try {
    const body = await request.json()
    addTrace('Parsed JSON body')
    const zohoPurchaseOrderId = normalize(
      body?.zohoPurchaseOrderId || body?.purchaseOrderId || body?.purchaseorder_id
    )
    if (!zohoPurchaseOrderId) {
      addTrace('Validation failed: missing zohoPurchaseOrderId')
      return NextResponse.json(
        { error: 'zohoPurchaseOrderId is required', requestId, trace },
        { status: 400 }
      )
    }
    addTrace(`Processing zohoPurchaseOrderId=${zohoPurchaseOrderId}`)

    const poResponse = await zohoBooksService.getPurchaseOrder(zohoPurchaseOrderId)
    const purchaseOrder = poResponse.purchaseorder as any
    const referenceOrderId = normalize(purchaseOrder?.reference_number)
    const purchaseOrderNumber = normalize(purchaseOrder?.purchaseorder_number)
    const fallbackOrderId = deriveOrderIdFromPurchaseOrderNumber(purchaseOrderNumber)
    const poNetAmount = derivePurchaseOrderNetAmount(purchaseOrder)
    addTrace(
      `Zoho PO fetched: reference=${referenceOrderId || 'N/A'}, po_number=${purchaseOrderNumber || 'N/A'}, net_amount=${poNetAmount}`
    )

    let order = await prisma.order.findFirst({
      where: {
        zohoPurchaseOrderId,
        deletedAt: null
      },
      orderBy: { createdAt: 'desc' },
      include: {
        quote: { include: { vehicles: true } }
      }
    })
    addTrace(order ? 'Matched local order by zohoPurchaseOrderId' : 'No local order by zohoPurchaseOrderId')

    if (!order && referenceOrderId) {
      order = await prisma.order.findFirst({
        where: {
          orderId: referenceOrderId,
          deletedAt: null
        },
        orderBy: { createdAt: 'desc' },
        include: {
          quote: { include: { vehicles: true } }
        }
      })
      addTrace(order ? 'Matched local order by reference_number fallback' : 'No local order by reference_number fallback')
    }

    if (!order && fallbackOrderId) {
      order = await prisma.order.findFirst({
        where: {
          orderId: fallbackOrderId,
          deletedAt: null
        },
        orderBy: { createdAt: 'desc' },
        include: {
          quote: { include: { vehicles: true } }
        }
      })
      addTrace(order ? 'Matched local order by purchaseorder_number fallback' : 'No local order by purchaseorder_number fallback')
    }

    if (!order) {
      addTrace('Local order not found, returning 404')
      return NextResponse.json(
        {
          error: 'Local order not found',
          zohoPurchaseOrderId,
          referenceOrderId: referenceOrderId || null,
          purchaseOrderNumber: purchaseOrderNumber || null,
          requestId,
          trace
        },
        { status: 404 }
      )
    }

    if (poNetAmount <= 0) {
      addTrace('PO net amount is zero/invalid, skipping financial update')
      return NextResponse.json({
        success: true,
        skipped: true,
        message: 'Purchase order net amount is empty; no pricing update applied',
        requestId,
        trace,
        data: {
          orderId: order.orderId,
          zohoPurchaseOrderId
        }
      })
    }

    const vehicleCount = Math.max(1, order.quote?.vehicles?.length || 1)
    const semantics = detectCarrierCostSemantics({
      vehicleCount,
      carrierCost: toNum(order.carrierCost),
      carrierCostPerVehicle: toNum(order.carrierCostPerVehicle)
    })

    const nextCarrierCostPerVehicle = poNetAmount / vehicleCount
    const nextCarrierCost = semantics === 'per_vehicle' ? nextCarrierCostPerVehicle : poNetAmount
    const customerPrice = toNum(order.customerPrice)
    const nextMargin = customerPrice - nextCarrierCostPerVehicle
    const nextMarginPercentage = customerPrice > 0 ? (nextMargin / customerPrice) * 100 : 0
    addTrace(
      `Computed update semantics=${semantics}, carrierCost=${nextCarrierCost}, carrierCostPerVehicle=${nextCarrierCostPerVehicle}, margin=${nextMargin}`
    )

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          zohoPurchaseOrderId,
          carrierCost: nextCarrierCost,
          carrierCostPerVehicle: nextCarrierCostPerVehicle,
          margin: nextMargin,
          marginPercentage: nextMarginPercentage
        }
      })

      await tx.orderNote.create({
        data: {
          orderId: order.id,
          content: `Zoho PO webhook sync applied from PO ${zohoPurchaseOrderId}. Carrier pricing refreshed (carrier cost ${nextCarrierCost.toFixed(2)}, per-vehicle ${nextCarrierCostPerVehicle.toFixed(2)}).`,
          type: 'SYSTEM_UPDATE',
          authorName: 'Zoho PO Webhook',
          activityType: 'zoho_po_sync',
          isInternal: true
        }
      })
    })
    addTrace(`Updated order ${order.orderId} carrier pricing from Zoho PO`)

    return NextResponse.json({
      success: true,
      message: 'Order carrier pricing synced from Zoho purchase order successfully',
      requestId,
      trace,
      data: {
        orderId: order.orderId,
        zohoPurchaseOrderId,
        matchedBy: order.zohoPurchaseOrderId === zohoPurchaseOrderId ? 'zohoPurchaseOrderId' : 'fallback',
        poNetAmount,
        vehicleCount,
        semanticsApplied: semantics,
        updatedCarrierCost: nextCarrierCost,
        updatedCarrierCostPerVehicle: nextCarrierCostPerVehicle,
        updatedMargin: nextMargin
      }
    })
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error)
    const missingInZoho =
      errMsg.includes('Zoho API Error 1002') &&
      errMsg.toLowerCase().includes('purchase order does not exist')
    if (missingInZoho) {
      addTrace('Zoho purchase order not found, returning 404')
      return NextResponse.json(
        {
          success: false,
          error: 'Zoho purchase order not found',
          requestId,
          trace
        },
        { status: 404 }
      )
    }

    addTrace(`Webhook failed: ${errMsg}`)
    console.error('Zoho purchase order webhook sync failed:', error)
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
    message: 'Zoho purchase order webhook endpoint is active',
    route: '/api/webhooks/zoho-books/purchase-order'
  })
}
