import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'

function toPositiveNumber(value: unknown): number | null {
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null
}

export async function createZohoPurchaseOrderForOrder(
  orderId: number,
  source: 'order_creation' | 'dispatch' = 'order_creation'
): Promise<void> {
  try {
    const orderForZoho = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: {
        Carrier: true,
        quote: {
          include: {
            carrierQuotes: {
              include: {
                carrier: true
              }
            }
          }
        },
        assignedCarrierQuote: {
          include: {
            carrier: true
          }
        }
      }
    })

    if (!orderForZoho) {
      await logZohoSyncEvent({
        entity: 'quote_vendor_po_create',
        status: 'info',
        message: 'Skipped vendor PO creation: order not found',
        metadata: { orderId, source }
      })
      return
    }

    const assignedCarrierQuote = orderForZoho.assignedCarrierQuote
    const carrierQuotes = orderForZoho.quote?.carrierQuotes || []
    const selectedCarrierQuote = carrierQuotes.find(
      (quote) =>
        quote.id === orderForZoho.quote?.selectedCarrierQuoteId ||
        quote.carrierQuoteId === orderForZoho.quote?.selectedCarrierQuoteId
    )
    const fallbackCarrierQuote = carrierQuotes.reduce((lowest, current) => {
      const lowestAmount = toPositiveNumber(lowest?.carrierAmount)
      const currentAmount = toPositiveNumber(current?.carrierAmount)
      if (!currentAmount) return lowest
      if (!lowestAmount) return current
      return currentAmount < lowestAmount ? current : lowest
    }, undefined as (typeof carrierQuotes)[number] | undefined)

    const resolvedCarrierQuote = assignedCarrierQuote || selectedCarrierQuote || fallbackCarrierQuote
    // Always trust order-level carrier first (carrier can be reassigned after dispatch).
    const carrier = orderForZoho.Carrier || resolvedCarrierQuote?.carrier

    let zohoVendorId = carrier?.carrierExternalId || null
    const carrierName = carrier?.name || orderForZoho.carrierName || 'Unknown Carrier'
    const rate =
      toPositiveNumber(orderForZoho.carrierCost) ||
      toPositiveNumber(resolvedCarrierQuote?.carrierAmount) ||
      null

    if (carrier) {
      const vendorPayload = {
        name: carrier.name,
        contactName: carrier.contactName || carrier.name,
        contactEmail: carrier.contactEmail,
        contactPhone: carrier.contactPhone || undefined,
        streetAddress: carrier.streetAddress || undefined,
        city: carrier.city || undefined,
        province: carrier.province || undefined,
        postalCode: carrier.postalCode || undefined,
        country: carrier.country || 'Canada'
      }

      const persistCarrierExternalId = async (vendorId: string) => {
        if (carrier.carrierExternalId === vendorId) return
        await prisma.carrier.update({
          where: { id: carrier.id },
          data: { carrierExternalId: vendorId }
        })
      }

      if (!zohoVendorId) {
        const createdVendor = await zohoBooksService.createVendorFromCarrier(vendorPayload)
        zohoVendorId = createdVendor.vendorId
        await persistCarrierExternalId(createdVendor.vendorId)
        await logZohoSyncEvent({
          entity: 'carrier_vendor_create',
          status: 'success',
          message: 'Carrier synced to Zoho vendor during PO flow',
          metadata: {
            carrierId: carrier.id,
            carrierName: carrier.name,
            zohoVendorId: createdVendor.vendorId,
            orderId: orderForZoho.orderId,
            source
          }
        })
      } else {
        try {
          const updatedVendor = await zohoBooksService.updateVendorFromCarrier(zohoVendorId, vendorPayload)
          zohoVendorId = updatedVendor.vendorId
          await persistCarrierExternalId(updatedVendor.vendorId)
        } catch (updateError) {
          // If stored external ID is stale/deleted, recover by finding/creating vendor.
          const recoveredVendor = await zohoBooksService.createVendorFromCarrier(vendorPayload)
          zohoVendorId = recoveredVendor.vendorId
          await persistCarrierExternalId(recoveredVendor.vendorId)
          await logZohoSyncEvent({
            entity: 'carrier_vendor_create',
            status: 'success',
            message: 'Recovered stale carrierExternalId by re-linking Zoho vendor during PO flow',
            metadata: {
              carrierId: carrier.id,
              carrierName: carrier.name,
              previousVendorId: carrier.carrierExternalId,
              recoveredVendorId: recoveredVendor.vendorId,
              orderId: orderForZoho.orderId,
              source,
              updateError: updateError instanceof Error ? updateError.message : String(updateError)
            }
          })
        }
      }
    }

    if (!zohoVendorId) {
      await logZohoSyncEvent({
        entity: 'quote_vendor_po_create',
        status: 'info',
        message: 'Skipped vendor PO creation: vendor sync failed',
        metadata: {
          orderId: orderForZoho.orderId,
          quoteNumber: orderForZoho.quote?.quoteId,
          source
        }
      })
      return
    }

    if (!rate) {
      await logZohoSyncEvent({
        entity: 'quote_vendor_po_create',
        status: 'info',
        message: 'Skipped vendor PO creation: carrier cost is missing or zero',
        metadata: {
          orderId: orderForZoho.orderId,
          quoteNumber: orderForZoho.quote?.quoteId,
          source
        }
      })
      return
    }

    const poItemId = process.env.ZOHO_PO_ITEM_ID || process.env.ZOHO_PURCHASE_ITEM_ID
    const poAccountId = process.env.ZOHO_PO_ACCOUNT_ID || process.env.ZOHO_PURCHASE_ACCOUNT_ID
    const allowManualPoNumber = process.env.ZOHO_PO_ALLOW_MANUAL_NUMBER === 'true'
    const poPickupFieldId = process.env.ZOHO_PO_CF_PICKUP_LOCATION_ID || '30379000001898001'
    const poDropoffFieldId = process.env.ZOHO_PO_CF_DROPOFF_LOCATION_ID || '30379000001898007'

    const pickupLocation = [
      orderForZoho.quote?.pickupAddress,
      [orderForZoho.quote?.pickupCity, orderForZoho.quote?.pickupState].filter(Boolean).join(', '),
      orderForZoho.quote?.pickupZip
    ].filter(Boolean).join(' | ')

    const dropoffLocation = [
      orderForZoho.quote?.deliveryAddress,
      [orderForZoho.quote?.deliveryCity, orderForZoho.quote?.deliveryState].filter(Boolean).join(', '),
      orderForZoho.quote?.deliveryZip
    ].filter(Boolean).join(' | ')

    const poPayload = {
      vendor_id: zohoVendorId,
      ...(allowManualPoNumber ? { purchaseorder_number: `PO-${orderForZoho.orderId}` } : {}),
      reference_number: orderForZoho.orderId,
      date: new Date().toISOString().split('T')[0],
      line_items: [
        {
          description: `Carrier charge for order ${orderForZoho.orderId}`,
          rate,
          quantity: 1,
          tax_id: process.env.ZOHO_PO_TAX_ID || process.env.ZOHO_BILL_TAX_ID,
          ...(poItemId ? { item_id: poItemId } : {}),
          ...(poAccountId ? { account_id: poAccountId } : {})
        }
      ],
      notes: `Auto-generated PO for order ${orderForZoho.orderId}. Quote: ${orderForZoho.quote?.quoteId}. Carrier: ${carrierName}.`,
      custom_fields: [
        { customfield_id: poPickupFieldId, value: pickupLocation || 'N/A' },
        { customfield_id: poDropoffFieldId, value: dropoffLocation || 'N/A' }
      ]
    }

    let poRes
    if (orderForZoho.zohoPurchaseOrderId) {
      console.log('Updating Zoho PO for order with vendor:', {
        orderId: orderForZoho.orderId,
        zohoPurchaseOrderId: orderForZoho.zohoPurchaseOrderId,
        carrierId: carrier?.id,
        zohoVendorId
      })
      poRes = await zohoBooksService.updatePurchaseOrder(orderForZoho.zohoPurchaseOrderId, poPayload)
    } else {
      console.log('Creating Zoho PO for order with vendor:', {
        orderId: orderForZoho.orderId,
        carrierId: carrier?.id,
        zohoVendorId
      })
      poRes = await zohoBooksService.createPurchaseOrder(poPayload)
      await prisma.order.update({
        where: { id: orderForZoho.id },
        data: { zohoPurchaseOrderId: poRes.purchaseorder.purchaseorder_id }
      })
    }

    await logZohoSyncEvent({
      entity: 'quote_vendor_po_create',
      status: 'success',
      message: orderForZoho.zohoPurchaseOrderId
        ? 'Zoho vendor purchase order updated for order'
        : 'Zoho vendor purchase order created for order',
      metadata: {
        orderId: orderForZoho.orderId,
        quoteNumber: orderForZoho.quote?.quoteId,
        carrierName,
        zohoVendorId,
        purchaseOrderId: poRes.purchaseorder.purchaseorder_id,
        purchaseOrderNumber: poRes.purchaseorder.purchaseorder_number,
        amount: rate,
        source
      }
    })
  } catch (error) {
    await logZohoSyncEvent({
      entity: 'quote_vendor_po_create',
      status: 'error',
      message: 'Failed to create Zoho vendor purchase order for order',
      metadata: {
        orderId,
        source,
        error: error instanceof Error ? error.message : String(error)
      }
    })
  }
}

export async function markZohoInvoiceConfirmedForOrder(orderId: number): Promise<void> {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: {
        orderId,
        deletedAt: null,
        status: { not: 'CANCELLED' }
      },
      orderBy: { createdAt: 'desc' },
      select: {
        invoiceId: true,
        zohoInvoiceId: true
      }
    })

    if (!invoice) {
      await logZohoSyncEvent({
        entity: 'order_invoice_confirm',
        status: 'info',
        message: 'Skipped Zoho invoice confirmation: no active local invoice found',
        metadata: { orderId }
      })
      return
    }

    if (!invoice.zohoInvoiceId) {
      await logZohoSyncEvent({
        entity: 'order_invoice_confirm',
        status: 'info',
        message: 'Skipped Zoho invoice confirmation: local invoice not linked to Zoho',
        metadata: {
          orderId,
          invoiceId: invoice.invoiceId
        }
      })
      return
    }

    await zohoBooksService.markInvoiceAsSent(invoice.zohoInvoiceId)

    await logZohoSyncEvent({
      entity: 'order_invoice_confirm',
      status: 'success',
      message: 'Zoho invoice marked as confirmed/sent on delivery',
      metadata: {
        orderId,
        invoiceId: invoice.invoiceId,
        zohoInvoiceId: invoice.zohoInvoiceId
      }
    })
  } catch (error) {
    await logZohoSyncEvent({
      entity: 'order_invoice_confirm',
      status: 'error',
      message: 'Failed to confirm Zoho invoice on delivery',
      metadata: {
        orderId,
        error: error instanceof Error ? error.message : String(error)
      }
    })
  }
}
