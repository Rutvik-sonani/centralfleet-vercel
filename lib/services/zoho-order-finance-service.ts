import { prisma } from '@/lib/prisma'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { logZohoSyncEvent } from '@/lib/utils/zoho-sync-logger'
import { getTaxRates } from '@/lib/invoices'
import { CANADA_TAX_RATES_BY_PROVINCE, normalizeProvinceToCode } from '@/lib/config/canada-tax-rates'

function toPositiveNumber(value: unknown): number | null {
  const numeric = Number(value)
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null
}

function resolvePickupProvinceFromQuote(quote: {
  pickupAddress?: string | null
  pickupCity?: string | null
  pickupState?: string | null
  pickupZip?: string | null
} | null | undefined): string {
  const direct = String(quote?.pickupState || '').trim()
  if (direct) {
    const normalizedDirect = normalizeProvinceToCode(direct)
    if (CANADA_TAX_RATES_BY_PROVINCE[normalizedDirect]) return normalizedDirect
  }

  const combinedPickupText = [
    String(quote?.pickupAddress || ''),
    String(quote?.pickupCity || ''),
    String(quote?.pickupState || ''),
    String(quote?.pickupZip || '')
  ]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(' ')
    .toUpperCase()

  if (!combinedPickupText) return ''

  const codeMatch = combinedPickupText.match(/\b(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\b/)
  if (codeMatch?.[1]) return codeMatch[1]

  const provinceNames = [
    'ALBERTA',
    'BRITISH COLUMBIA',
    'MANITOBA',
    'NEW BRUNSWICK',
    'NEWFOUNDLAND AND LABRADOR',
    'NEWFOUNDLAND',
    'LABRADOR',
    'NOVA SCOTIA',
    'NORTHWEST TERRITORIES',
    'NUNAVUT',
    'ONTARIO',
    'PRINCE EDWARD ISLAND',
    'QUEBEC',
    'SASKATCHEWAN',
    'YUKON'
  ]

  const name = provinceNames.find((p) => combinedPickupText.includes(p))
  if (!name) return ''
  const normalized = normalizeProvinceToCode(name)
  return CANADA_TAX_RATES_BY_PROVINCE[normalized] ? normalized : ''
}

export async function createZohoPurchaseOrderForOrder(
  orderId: number,
  source: 'order_creation' | 'dispatch' | 'manual_sync' = 'order_creation'
): Promise<{
  synced: boolean
  mode: 'created' | 'updated' | 'skipped'
  zohoPurchaseOrderId?: string
  purchaseOrderNumber?: string
  reason?: string
}> {
  try {
    const orderForZoho = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: {
        Carrier: true,
        vehicle: true,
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
      if (source === 'manual_sync') {
        throw new Error('Order not found for Zoho purchase order sync')
      }
      return { synced: false, mode: 'skipped', reason: 'order_not_found' }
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
      if (source === 'manual_sync') {
        throw new Error('Failed to sync carrier as Zoho vendor. Ensure the order has a carrier assigned.')
      }
      return { synced: false, mode: 'skipped', reason: 'vendor_missing' }
    }

    // Zoho rejects PO create/update when the vendor contact is inactive (error 3021).
    try {
      await zohoBooksService.markContactAsActive(zohoVendorId)
    } catch (activateError) {
      await logZohoSyncEvent({
        entity: 'carrier_vendor_activate',
        status: 'error',
        message: 'Failed to activate Zoho vendor before PO create; will still attempt PO sync',
        metadata: {
          orderId: orderForZoho.orderId,
          zohoVendorId,
          error: activateError instanceof Error ? activateError.message : String(activateError),
          source
        }
      })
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
      if (source === 'manual_sync') {
        throw new Error('Carrier cost is missing or zero. Set carrier cost before syncing the PO.')
      }
      return { synced: false, mode: 'skipped', reason: 'carrier_cost_missing' }
    }

    const poItemId = process.env.ZOHO_PO_ITEM_ID || process.env.ZOHO_PURCHASE_ITEM_ID
    const poAccountId = process.env.ZOHO_PO_ACCOUNT_ID || process.env.ZOHO_PURCHASE_ACCOUNT_ID
    const allowManualPoNumber = process.env.ZOHO_PO_ALLOW_MANUAL_NUMBER === 'true'
    const poPickupFieldId = process.env.ZOHO_PO_CF_PICKUP_LOCATION_ID || '30379000001898001'
    const poDropoffFieldId = process.env.ZOHO_PO_CF_DROPOFF_LOCATION_ID || '30379000001898007'
    const poVinFieldId = process.env.ZOHO_PO_CF_VIN_ID || '30379000001930632'
    const poPickupCityFieldId = process.env.ZOHO_PO_CF_PICKUP_CITY_ID || '30379000001930638'
    const poDropoffCityFieldId = process.env.ZOHO_PO_CF_DROPOFF_CITY_ID || '30379000001930644'
    const pickupProvinceForPo = resolvePickupProvinceFromQuote(orderForZoho.quote)
    const poTaxRates = await getTaxRates({
      province: pickupProvinceForPo,
      country: 'Canada'
    })
    const resolvedPoTaxId =
      poTaxRates.zohoTaxId ||
      process.env.ZOHO_PO_TAX_ID ||
      process.env.ZOHO_BILL_TAX_ID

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

    // PO is order-level; use the order's assigned vehicle only.
    const vehicleForDescription = orderForZoho.vehicle
    const vehicleSummary = [
      vehicleForDescription?.year,
      vehicleForDescription?.make,
      vehicleForDescription?.model
    ]
      .filter(Boolean)
      .join(' ')
    const poLineDescription = [
      'Carrier charge for dispatched order',
      vehicleSummary || 'Vehicle: N/A',
      `VIN: ${vehicleForDescription?.vin || 'N/A'}`,
      `Pickup: ${orderForZoho.quote?.pickupAddress || 'N/A'}`,
      `Drop-off: ${orderForZoho.quote?.deliveryAddress || 'N/A'}`
    ].join('\n')

    const poPayload = {
      vendor_id: zohoVendorId,
      ...(allowManualPoNumber ? { purchaseorder_number: `PO-${orderForZoho.orderId}` } : {}),
      reference_number: orderForZoho.orderId,
      date: new Date().toISOString().split('T')[0],
      line_items: [
        {
          description: poLineDescription,
          rate,
          quantity: 1,
          ...(resolvedPoTaxId ? { tax_id: resolvedPoTaxId } : {}),
          ...(poItemId ? { item_id: poItemId } : {}),
          ...(poAccountId ? { account_id: poAccountId } : {})
        }
      ],
      notes: `Auto-generated PO for order ${orderForZoho.orderId}. Quote: ${orderForZoho.quote?.quoteId}. Carrier: ${carrierName}.`,
      custom_fields: [
        { customfield_id: poPickupFieldId, value: pickupLocation || 'N/A' },
        { customfield_id: poDropoffFieldId, value: dropoffLocation || 'N/A' },
        { customfield_id: poVinFieldId, value: vehicleForDescription?.vin || 'N/A' },
        { customfield_id: poPickupCityFieldId, value: orderForZoho.quote?.pickupCity || 'N/A' },
        { customfield_id: poDropoffCityFieldId, value: orderForZoho.quote?.deliveryCity || 'N/A' }
      ]
    }

    let poRes
    const existingPoId = orderForZoho.zohoPurchaseOrderId
    const createOrUpdatePo = async () => {
      if (existingPoId) {
        console.log('Updating Zoho PO for order with vendor:', {
          orderId: orderForZoho.orderId,
          zohoPurchaseOrderId: existingPoId,
          carrierId: carrier?.id,
          zohoVendorId
        })
        return zohoBooksService.updatePurchaseOrder(existingPoId, poPayload)
      }
      console.log('Creating Zoho PO for order with vendor:', {
        orderId: orderForZoho.orderId,
        carrierId: carrier?.id,
        zohoVendorId
      })
      return zohoBooksService.createPurchaseOrder(poPayload)
    }

    try {
      poRes = await createOrUpdatePo()
    } catch (poError) {
      const poErrorMessage = poError instanceof Error ? poError.message : String(poError)
      const isInactiveVendorError =
        poErrorMessage.includes('Zoho API Error 3021') ||
        poErrorMessage.toLowerCase().includes('customer is inactive') ||
        poErrorMessage.toLowerCase().includes('vendor is inactive')

      if (!isInactiveVendorError || !zohoVendorId) {
        throw poError
      }

      // Recover: force-activate vendor, then retry PO once.
      await zohoBooksService.markContactAsActive(zohoVendorId)
      await logZohoSyncEvent({
        entity: 'carrier_vendor_activate',
        status: 'success',
        message: 'Reactivated inactive Zoho vendor after PO sync failure; retrying PO',
        metadata: {
          orderId: orderForZoho.orderId,
          zohoVendorId,
          source
        }
      })
      poRes = await createOrUpdatePo()
    }

    if (!existingPoId) {
      await prisma.order.update({
        where: { id: orderForZoho.id },
        data: { zohoPurchaseOrderId: poRes.purchaseorder.purchaseorder_id }
      })
    }

    const syncedZohoPurchaseOrderId = poRes.purchaseorder.purchaseorder_id
    const mode = existingPoId ? 'updated' as const : 'created' as const

    await logZohoSyncEvent({
      entity: 'quote_vendor_po_create',
      status: 'success',
      message: existingPoId
        ? 'Zoho vendor purchase order updated for order'
        : 'Zoho vendor purchase order created for order',
      metadata: {
        orderId: orderForZoho.orderId,
        quoteNumber: orderForZoho.quote?.quoteId,
        carrierName,
        zohoVendorId,
        purchaseOrderId: syncedZohoPurchaseOrderId,
        purchaseOrderNumber: poRes.purchaseorder.purchaseorder_number,
        amount: rate,
        source
      }
    })

    return {
      synced: true,
      mode,
      zohoPurchaseOrderId: syncedZohoPurchaseOrderId,
      purchaseOrderNumber: poRes.purchaseorder.purchaseorder_number
    }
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
    if (source === 'manual_sync') {
      throw error
    }
    return {
      synced: false,
      mode: 'skipped',
      reason: error instanceof Error ? error.message : String(error)
    }
  }
}

export async function syncZohoPurchaseOrderForOrder(orderId: number): Promise<{
  synced: boolean
  mode: 'created' | 'updated'
  zohoPurchaseOrderId: string
  purchaseOrderNumber?: string
}> {
  const result = await createZohoPurchaseOrderForOrder(orderId, 'manual_sync')
  if (!result.synced || !result.zohoPurchaseOrderId || result.mode === 'skipped') {
    throw new Error(result.reason || 'Failed to sync Zoho purchase order')
  }
  return {
    synced: true,
    mode: result.mode === 'updated' ? 'updated' : 'created',
    zohoPurchaseOrderId: result.zohoPurchaseOrderId,
    purchaseOrderNumber: result.purchaseOrderNumber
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

export async function syncZohoInvoiceForOrder(
  orderId: number
): Promise<{ synced: boolean; mode: 'updated' | 'created'; invoiceId: string; zohoInvoiceId: string; logs: string[] }> {
  const logs: string[] = []
  const addLog = (message: string) => {
    const ts = new Date().toISOString()
    logs.push(`[${ts}] ${message}`)
  }

  addLog(`Starting Zoho invoice sync for local order ID ${orderId}`)
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      deletedAt: null
    },
    include: {
      quote: {
        include: {
          vehicles: true
        }
      },
      vehicle: true,
      user: {
        include: {
          addresses: {
            where: { isMain: true },
            orderBy: { createdAt: 'asc' },
            take: 1,
            select: {
              name: true,
              address: true,
              contactPerson: true,
              placeDetails: true
            }
          }
        }
      }
    }
  })

  if (!order || !order.quote || !order.user) {
    throw new Error('Order, quote, or user data missing for Zoho invoice sync')
  }
  addLog(`Loaded order ${order.orderId} with quote and customer data`)

  const invoice = await prisma.invoice.findFirst({
    where: {
      orderId,
      deletedAt: null,
      status: { not: 'CANCELLED' }
    },
    orderBy: { createdAt: 'desc' },
    include: {
      lineItems: true
    }
  })

  if (!invoice) {
    throw new Error('No active local invoice found for order')
  }
  addLog(`Using invoice ${invoice.invoiceId} as sync source`)

  let zohoContactId = order.user.zohoContactId || undefined
  let zohoBillingAddressId = order.user.zohoBillingAddressId || undefined

  const existingBillingAddress = (order.user.billingAddress as any) || null
  const mainAddress = order.user.addresses?.[0] || null
  const mainAddressDetails = (mainAddress?.placeDetails as any) || {}
  const fallbackBillingAddress =
    existingBillingAddress?.address
      ? existingBillingAddress
      : mainAddress?.address
        ? {
          fullName:
            (mainAddress.contactPerson || mainAddress.name || `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() || 'Customer').trim(),
          address: String(mainAddress.address || '').trim(),
          city: String(mainAddressDetails.city || mainAddressDetails.locality || '').trim(),
          province: String(
            mainAddressDetails.province ||
            mainAddressDetails.state ||
            mainAddressDetails.administrative_area_level_1 ||
            ''
          ).trim().toUpperCase(),
          postalCode: String(
            mainAddressDetails.postalCode ||
            mainAddressDetails.postal_code ||
            mainAddressDetails.zip ||
            ''
          ).trim().toUpperCase(),
          country: String(mainAddressDetails.country || 'Canada').trim(),
          placeDetails: mainAddress.placeDetails || null
        }
        : undefined

  if (!existingBillingAddress?.address && fallbackBillingAddress?.address) {
    await prisma.user.update({
      where: { id: order.user.id },
      data: {
        billingAddress: fallbackBillingAddress
      }
    })
    addLog('Filled missing user billing address from main address for Zoho contact sync')
  }

  const customerPayload = {
    firstName: order.user.firstName || 'Customer',
    lastName: order.user.lastName || 'User',
    email: order.user.email,
    company: order.user.company || `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() || order.user.email,
    phone: order.user.phone || undefined,
    billingAddress: fallbackBillingAddress || undefined
  }

  if (!zohoContactId) {
    const createdContact = await zohoBooksService.createContactFromUser(customerPayload)
    zohoContactId = createdContact.contactId
    zohoBillingAddressId = createdContact.billingAddressId
    await prisma.user.update({
      where: { id: order.user.id },
      data: {
        zohoContactId,
        zohoBillingAddressId: zohoBillingAddressId || null
      }
    })
    addLog(`Created Zoho contact ${zohoContactId} for customer`)
  } else {
    try {
      const updatedContact = await zohoBooksService.updateContactFromUser(zohoContactId, customerPayload)
      zohoContactId = updatedContact.contactId || zohoContactId
      zohoBillingAddressId = updatedContact.billingAddressId || zohoBillingAddressId
      await prisma.user.update({
        where: { id: order.user.id },
        data: {
          zohoContactId,
          zohoBillingAddressId: zohoBillingAddressId || null
        }
      })
      addLog(`Updated existing Zoho contact ${zohoContactId}`)
    } catch {
      const recreatedContact = await zohoBooksService.createContactFromUser(customerPayload)
      zohoContactId = recreatedContact.contactId
      zohoBillingAddressId = recreatedContact.billingAddressId
      await prisma.user.update({
        where: { id: order.user.id },
        data: {
          zohoContactId,
          zohoBillingAddressId: zohoBillingAddressId || null
        }
      })
      addLog(`Recreated Zoho contact ${zohoContactId} after update failure`)
    }
  }

  if (!zohoContactId) {
    throw new Error('Failed to resolve Zoho customer contact for invoice sync')
  }

  const vehicleForItem = order.vehicle || order.quote.vehicles?.[0]
  if (!vehicleForItem) {
    throw new Error('Vehicle data is required for Zoho invoice sync')
  }

  const createdItem = await zohoBooksService.createItemFromVehicle({
    vehicle: {
      make: vehicleForItem.make,
      model: vehicleForItem.model,
      year: vehicleForItem.year,
      vin: vehicleForItem.vin
    },
    salesRate: Number(invoice.subtotal || 0),
    purchaseRate: Number(order.carrierCost || 0),
    description: `Vehicle transport item for order ${order.orderId}`
  })
  addLog(`Created Zoho item ${createdItem.itemId} for invoice line item mapping`)

  const pickupLocation = [
    order.quote.pickupAddress,
    [order.quote.pickupCity, order.quote.pickupState].filter(Boolean).join(', '),
    order.quote.pickupZip
  ].filter(Boolean).join(' | ')

  const dropoffLocation = [
    order.quote.deliveryAddress,
    [order.quote.deliveryCity, order.quote.deliveryState].filter(Boolean).join(', '),
    order.quote.deliveryZip
  ].filter(Boolean).join(' | ')

  const pickupFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_LOCATION_ID
  const dropoffFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_LOCATION_ID
  const invoiceVinFieldId = process.env.ZOHO_INVOICE_CF_VIN_ID || '30379000001873140'
  const invoicePickupCityFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_CITY_ID || '30379000001930620'
  const invoiceDropoffCityFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_CITY_ID || '30379000001930626'

  const lineItemsForSync = invoice.lineItems.length
    ? invoice.lineItems.map((item) => ({
      description: item.description || 'Vehicle Transport Service',
      details: item.details || undefined,
      quantity: Number(item.quantity || 1),
      unitPrice: Number(item.unitPrice || 0),
      totalPrice: Number(item.totalPrice || 0),
      itemId: createdItem.itemId
    }))
    : [{
      description: 'Vehicle Transport Service',
      details: `${vehicleForItem.year || ''} ${vehicleForItem.make || ''} ${vehicleForItem.model || ''}`.trim() || 'Vehicle transport',
      quantity: 1,
      unitPrice: Number(invoice.subtotal || 0),
      totalPrice: Number(invoice.subtotal || 0),
      itemId: createdItem.itemId
    }]

  const pickupProvinceForSync = resolvePickupProvinceFromQuote(order.quote)
  addLog(
    `Resolved invoice sync pickup province from quote: "${pickupProvinceForSync || '(empty)'}" (raw pickupState="${order.quote.pickupState || ''}", pickupAddress="${order.quote.pickupAddress || ''}")`
  )
  const taxRates = await getTaxRates({
    province: pickupProvinceForSync,
    country: 'Canada'
  })
  const zohoTaxId = taxRates.zohoTaxId || process.env.ZOHO_DEFAULT_TAX_ID || '30379000000251047'

  const invoicePayload = {
    userId: order.userId,
    invoiceNumber: invoice.invoiceId,
    referenceNumber: order.orderId,
    issueDate: invoice.issueDate,
    subtotal: Number(invoice.subtotal || 0),
    taxAmount: Number(invoice.taxAmount || 0),
    totalAmount: Number(invoice.totalAmount || 0),
    notes: invoice.notes || `Invoice for order ${order.orderId}`,
    terms: invoice.terms || 'Terms & Conditions apply',
    lineItems: lineItemsForSync,
    customFields: [
      ...(pickupFieldId ? [{ customfield_id: pickupFieldId, value: pickupLocation || 'N/A' }] : []),
      ...(dropoffFieldId ? [{ customfield_id: dropoffFieldId, value: dropoffLocation || 'N/A' }] : []),
      ...(invoiceVinFieldId ? [{ customfield_id: invoiceVinFieldId, value: vehicleForItem.vin || 'N/A' }] : []),
      ...(invoicePickupCityFieldId ? [{ customfield_id: invoicePickupCityFieldId, value: order.quote.pickupCity || 'N/A' }] : []),
      ...(invoiceDropoffCityFieldId ? [{ customfield_id: invoiceDropoffCityFieldId, value: order.quote.deliveryCity || 'N/A' }] : []),
    ]
  }

  // Match Zoho row only when BOTH match: our invoice id (invoice_number) and order id (reference_number)
  const existingZohoInvoice = await zohoBooksService.findInvoiceByNumberAndReference(
    invoice.invoiceId,
    order.orderId,
    invoice.zohoInvoiceId
  )
  addLog(
    existingZohoInvoice?.invoiceId
      ? `Found Zoho invoice ${existingZohoInvoice.invoiceId} where invoice_number="${invoice.invoiceId}" and reference_number="${order.orderId}" — will UPDATE`
      : `No Zoho invoice with invoice_number="${invoice.invoiceId}" AND reference_number="${order.orderId}" — will CREATE with these fields and full local line/tax details`
  )

  let syncedZohoInvoiceId: string
  let mode: 'updated' | 'created'

  if (existingZohoInvoice?.invoiceId) {
    const updated = await zohoBooksService.updateInvoiceFromInvoice(
      existingZohoInvoice.invoiceId,
      invoicePayload,
      {
        zohoContactId,
        zohoBillingAddressId: zohoBillingAddressId || undefined
      },
      zohoTaxId
    )
    syncedZohoInvoiceId = updated.invoiceId
    mode = 'updated'
    addLog(`Updated Zoho invoice ${syncedZohoInvoiceId} with current local invoice payload`)
  } else {
    const created = await zohoBooksService.createInvoiceFromInvoice(
      invoicePayload,
      {
        zohoContactId,
        zohoBillingAddressId: zohoBillingAddressId || undefined
      },
      zohoTaxId
    )
    syncedZohoInvoiceId = created.invoiceId
    mode = 'created'
    addLog(
      `Created new Zoho invoice ${syncedZohoInvoiceId} with invoice_number=${invoice.invoiceId}, reference_number=${order.orderId}, and full local payload`
    )
  }

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      zohoInvoiceId: syncedZohoInvoiceId
    }
  })
  addLog(`Stored Zoho invoice ID ${syncedZohoInvoiceId} on local invoice ${invoice.invoiceId}`)

  await logZohoSyncEvent({
    entity: 'order_invoice_sync_manual',
    status: 'success',
    message: mode === 'updated'
      ? 'Zoho invoice synced and updated from local data'
      : 'Zoho invoice not found; created new Zoho invoice from local data',
    metadata: {
      orderId: order.orderId,
      invoiceId: invoice.invoiceId,
      zohoInvoiceId: syncedZohoInvoiceId,
      mode
    }
  })

  return {
    synced: true,
    mode,
    invoiceId: invoice.invoiceId,
    zohoInvoiceId: syncedZohoInvoiceId,
    logs
  }
}

function mapLocalPaymentModeToZoho(method?: string): string {
  const value = String(method || '').toLowerCase()
  if (value.includes('credit')) return 'creditcard'
  if (value.includes('check') || value.includes('cheque')) return 'check'
  if (value.includes('cash')) return 'cash'
  if (value.includes('wire') || value.includes('bank') || value.includes('transfer')) return 'banktransfer'
  return 'banktransfer'
}

function toZohoDate(value?: string): string {
  if (!value) return new Date().toISOString().split('T')[0]
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return value.slice(0, 10)
  }
  return parsed.toISOString().split('T')[0]
}

export type ZohoInvoicePaidResult = {
  synced: boolean
  skipped: boolean
  alreadyPaid: boolean
  zohoInvoiceId?: string
  paymentId?: string
  message: string
}

/**
 * Record a payment in Zoho Books for a local invoice that was marked paid.
 * Syncs the invoice to Zoho first if it is not linked yet. Never throws.
 */
export async function markZohoInvoicePaidForLocalInvoice(
  localInvoiceId: number,
  paymentData?: {
    payment_method?: string
    payment_reference?: string
    paid_date?: string
  }
): Promise<ZohoInvoicePaidResult> {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id: localInvoiceId, deletedAt: null },
      select: {
        invoiceId: true,
        orderId: true,
        zohoInvoiceId: true
      }
    })

    if (!invoice) {
      return {
        synced: false,
        skipped: true,
        alreadyPaid: false,
        message: 'Local invoice not found for Zoho payment sync'
      }
    }

    let zohoInvoiceId = invoice.zohoInvoiceId || null

    if (!zohoInvoiceId) {
      try {
        const syncResult = await syncZohoInvoiceForOrder(invoice.orderId)
        zohoInvoiceId = syncResult.zohoInvoiceId
        await logZohoSyncEvent({
          entity: 'invoice_mark_paid',
          status: 'info',
          message: 'Synced local invoice to Zoho before recording payment',
          metadata: {
            invoiceId: invoice.invoiceId,
            zohoInvoiceId,
            mode: syncResult.mode
          }
        })
      } catch (syncError) {
        const message = syncError instanceof Error ? syncError.message : String(syncError)
        await logZohoSyncEvent({
          entity: 'invoice_mark_paid',
          status: 'error',
          message: 'Cannot record Zoho payment: invoice is not linked and sync failed',
          metadata: {
            invoiceId: invoice.invoiceId,
            error: message
          }
        })
        return {
          synced: false,
          skipped: true,
          alreadyPaid: false,
          message: `Invoice is not linked to Zoho Books (${message})`
        }
      }
    }

    if (!zohoInvoiceId) {
      return {
        synced: false,
        skipped: true,
        alreadyPaid: false,
        message: 'Invoice is not linked to Zoho Books'
      }
    }

    const zohoResult = await zohoBooksService.markInvoicePaid({
      zohoInvoiceId,
      paymentMode: mapLocalPaymentModeToZoho(paymentData?.payment_method),
      paymentDate: toZohoDate(paymentData?.paid_date),
      referenceNumber: paymentData?.payment_reference || invoice.invoiceId,
      description: `Payment recorded from Central Fleet for ${invoice.invoiceId}`
    })

    await logZohoSyncEvent({
      entity: 'invoice_mark_paid',
      status: 'success',
      message: zohoResult.alreadyPaid
        ? 'Zoho invoice was already paid'
        : 'Recorded customer payment in Zoho Books',
      metadata: {
        invoiceId: invoice.invoiceId,
        zohoInvoiceId,
        paymentId: zohoResult.paymentId,
        amountApplied: zohoResult.amountApplied,
        alreadyPaid: zohoResult.alreadyPaid
      }
    })

    return {
      synced: true,
      skipped: false,
      alreadyPaid: zohoResult.alreadyPaid,
      zohoInvoiceId,
      paymentId: zohoResult.paymentId,
      message: zohoResult.alreadyPaid
        ? 'Zoho Books invoice was already paid'
        : 'Zoho Books invoice marked as paid'
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await logZohoSyncEvent({
      entity: 'invoice_mark_paid',
      status: 'error',
      message: 'Failed to record Zoho Books payment',
      metadata: {
        localInvoiceId,
        error: message
      }
    })
    return {
      synced: false,
      skipped: false,
      alreadyPaid: false,
      message
    }
  }
}
