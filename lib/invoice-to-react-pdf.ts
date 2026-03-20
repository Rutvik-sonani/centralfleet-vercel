/**
 * Transforms API invoice (getInvoiceById / getInvoiceByInvoiceId) into ReactPDFInvoice
 * for server-side PDF generation with @react-pdf/renderer (no Puppeteer).
 */
import type { Invoice } from '@/lib/invoices'
import type { ReactPDFInvoice } from '@/lib/pdf-react'

export function transformInvoiceToReactPDF(apiInvoice: Invoice): ReactPDFInvoice {
  const inv = apiInvoice as Invoice & {
    gst_rate?: number
    gst_amount?: number
    qst_rate?: number
    qst_amount?: number
    hst_rate?: number
    hst_amount?: number
    pst_rate?: number
    pst_amount?: number
    fromCompanyName?: string
    fromStreetAddress?: string
    fromCity?: string
    fromProvince?: string
    fromPostalCode?: string
    fromPhone?: string
    fromEmail?: string
    fromTaxId?: string
  }
  const quote = inv.order?.quote
  const specificVehicle =
    inv.order?.vehicleId && inv.order?.quote?.vehicles
      ? inv.order.quote.vehicles.find((v: { id: number }) => v.id === inv.order?.vehicleId)
      : inv.order?.quote?.vehicles?.[0] || inv.order?.vehicle

  const pickupLocation = quote
    ? {
        address: quote.pickupAddress || 'Address not available',
        city: quote.pickupCity || '',
        state: quote.pickupState || '',
        zip: (quote as { pickupZip?: string }).pickupZip || '',
        country: 'Canada',
      }
    : null

  const deliveryLocation = quote
    ? {
        address: quote.deliveryAddress || 'Address not available',
        city: quote.deliveryCity || '',
        state: quote.deliveryState || '',
        zip: (quote as { deliveryZip?: string }).deliveryZip || '',
        country: 'Canada',
      }
    : null

  const customer = inv.customer || inv.user
  const billingAddr = inv.customer?.billing_address ?? (inv.user as { billingAddress?: { street?: string; address?: string; city?: string; province?: string; postalCode?: string } })?.billingAddress

  // Prisma may return Decimal instances; normalize everything to plain numbers.
  const toNum = (v: any): number => {
    if (v == null) return 0
    if (typeof v === 'number') return v
    if (typeof v === 'string') return parseFloat(v) || 0
    if (typeof v === 'object') {
      if (typeof (v as any).toNumber === 'function') return (v as any).toNumber()
      // Prisma Decimal often stringifies to the numeric value.
      if (typeof (v as any).toString === 'function') {
        const s = (v as any).toString()
        const n = parseFloat(s)
        if (Number.isFinite(n)) return n
      }
    }
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  }

  const subtotalNum = toNum(inv.subtotal)
  const taxAmountNum = toNum(inv.tax_amount)
  const totalAmountNum = toNum(inv.total_amount)
  const taxRateNum = toNum(inv.tax_rate)
  const effectiveTaxRate = subtotalNum > 0 ? (taxAmountNum / subtotalNum) * 100 : 0
  const inferredHstRate = effectiveTaxRate >= 14.5 && effectiveTaxRate <= 15.5 ? 15 : 0

  const gstRateDb = toNum(inv.gst_rate)
  const pstRateDb = toNum(inv.pst_rate)
  const qstRateDb = toNum(inv.qst_rate)
  const hstRateDb = toNum(inv.hst_rate)

  const gstAmountDb = toNum(inv.gst_amount)
  const pstAmountDb = toNum(inv.pst_amount)
  const qstAmountDb = toNum(inv.qst_amount)
  const hstAmountDb = toNum(inv.hst_amount)

  const computeAmount = (rate: number, amountDb: number) => {
    if (rate <= 0) return 0
    if (amountDb > 0) return amountDb
    return (subtotalNum * rate) / 100
  }

  const resolvedTax = (() => {
    // If HST is active, suppress GST/PST label rows even if those fields still contain defaults.
    if (hstRateDb > 0 || inferredHstRate > 0) {
      const hstRateResolved = hstRateDb > 0 ? hstRateDb : inferredHstRate
      const hstAmountResolved =
        computeAmount(hstRateResolved, hstAmountDb) || taxAmountNum || (subtotalNum * hstRateResolved) / 100
      return {
        gstRate: undefined as number | undefined,
        gstAmount: 0,
        qstRate: undefined as number | undefined,
        qstAmount: 0,
        hstRate: hstRateResolved,
        hstAmount: hstAmountResolved,
        pstRate: undefined as number | undefined,
        pstAmount: 0,
      }
    }

    return {
      gstRate: gstRateDb > 0 ? gstRateDb : undefined,
      gstAmount: computeAmount(gstRateDb, gstAmountDb),
      qstRate: qstRateDb > 0 ? qstRateDb : undefined,
      qstAmount: computeAmount(qstRateDb, qstAmountDb),
      hstRate: hstRateDb > 0 ? hstRateDb : undefined,
      hstAmount: computeAmount(hstRateDb, hstAmountDb),
      pstRate: pstRateDb > 0 ? pstRateDb : undefined,
      pstAmount: computeAmount(pstRateDb, pstAmountDb),
    }
  })()

  return {
    number: inv.invoice_id,
    issueDate: new Date(inv.issue_date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    dueDate: new Date(inv.due_date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    subtotal: subtotalNum,
    tax: taxAmountNum,
    taxRate: taxRateNum,
    amount: totalAmountNum,
    customer: {
      name: inv.customer
        ? `${inv.customer.first_name} ${inv.customer.last_name}`.trim() || 'Customer'
        : inv.user
          ? `${inv.user.firstName} ${inv.user.lastName}`.trim() || 'Customer'
          : 'Customer',
      company: customer?.company ?? (inv.user as { company?: string })?.company ?? 'Individual',
      phone: inv.customer?.phone ?? (inv.user as { phone?: string })?.phone ?? 'N/A',
      email: inv.customer?.email ?? (inv.user as { email?: string })?.email ?? 'N/A',
      billingAddress: {
        street: billingAddr?.street ?? (billingAddr as { address?: string })?.address ?? 'Address not provided',
        city: billingAddr?.city ?? 'City not provided',
        province: billingAddr?.province ?? 'Province not provided',
        postalCode: (billingAddr as { postal_code?: string })?.postal_code ?? (billingAddr as { postalCode?: string })?.postalCode ?? 'Postal code not provided',
      },
    },
    company: {
      name: inv.fromCompanyName ?? 'Central Fleet Transport',
      address: {
        street: inv.fromStreetAddress ?? '1680 Bd Marie-Victorin',
        city: inv.fromCity ?? 'Longueuil',
        province: inv.fromProvince ?? 'QC',
        postalCode: inv.fromPostalCode ?? 'J4G 1A5',
      },
      phone: inv.fromPhone ?? '(514) 556-3597',
      email: inv.fromEmail ?? 'info@centralfleet.ca',
      taxId: inv.fromTaxId ?? '123456789 RT0001',
    },
    lineItems: specificVehicle
      ? [
          {
            description: 'Vehicle Transport Service',
            details: `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}`.trim(),
            quantity: 1,
            unitPrice: subtotalNum,
            total: subtotalNum,
          },
        ]
      : (inv.lineItems?.map((item: { description?: string; total_price?: number; totalPrice?: number; quantity?: number; unit_price?: number }) => ({
          description: (item.description && item.description.length > 30 ? item.description.substring(0, 30) + '...' : item.description) || 'Vehicle Transport Service',
          details: (item as { details?: string }).details ?? item.description ?? '',
          quantity: item.quantity ?? 1,
          unitPrice: toNum((item as { unit_price?: number }).unit_price ?? item.total_price ?? subtotalNum),
          total: toNum(
            item.total_price ??
              (typeof (item as { totalPrice?: number }).totalPrice === 'number'
                ? (item as { totalPrice: number }).totalPrice
                : subtotalNum)
          ),
        })) as ReactPDFInvoice['lineItems']) ?? [
        {
          description: 'Vehicle Transport Service',
          details: 'Vehicle Transport Service',
          quantity: 1,
          unitPrice: subtotalNum,
          total: subtotalNum,
        },
      ],
    pickupLocation,
    deliveryLocation,
    vehicles: specificVehicle
      ? [
          {
            id: specificVehicle.id ?? 0,
            year: String(specificVehicle.year ?? ''),
            make: specificVehicle.make ?? '',
            model: specificVehicle.model ?? '',
            vin: specificVehicle.vin ?? '',
          },
        ]
      : null,
    order: {
      id: inv.order?.orderId ?? 'N/A',
      status: inv.order?.status ?? 'N/A',
      vehicle: specificVehicle ? `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}` : 'N/A',
      route: quote ? `${quote.pickupCity}, ${quote.pickupState} → ${quote.deliveryCity}, ${quote.deliveryState}` : 'N/A',
      vehicleId: inv.order?.vehicleId,
    },
    // DB stores rates as percents (e.g. 13 for 13%); renderer expects percents for labeling.
    gstRate: resolvedTax.gstRate,
    gstAmount: resolvedTax.gstAmount,
    qstRate: resolvedTax.qstRate,
    qstAmount: resolvedTax.qstAmount,
    hstRate: resolvedTax.hstRate,
    hstAmount: resolvedTax.hstAmount,
    pstRate: resolvedTax.pstRate,
    pstAmount: resolvedTax.pstAmount,
    fuelSurcharge: toNum((inv as { fuel_surcharge?: number }).fuel_surcharge ?? 0),
  }
}
