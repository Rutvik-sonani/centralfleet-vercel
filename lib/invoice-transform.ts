/**
 * Shared transform: API Invoice -> view model for invoice popup and PDF (same design as invoice-INV-*.html).
 */
import type { Invoice } from './api/invoices'
import { formatAddressLine } from './format-address'

export interface InvoiceViewData {
  number: string
  issueDate: string
  dueDate: string
  subtotal: number
  tax: number
  taxRate: number
  amount: number
  customer: {
    name: string
    company: string
    phone: string
    email: string
    billingAddress: { street: string; city: string; province: string; postalCode: string }
  }
  company: {
    name: string
    address: { street: string; city: string; province: string; postalCode: string }
    phone: string
    email: string
    taxId: string
  }
  billToName: string
  billToDetails: string
  pickupName: string
  pickupDetails: string
  deliveryName: string
  deliveryDetails: string
  lineItems: Array<{
    vehicleName: string
    vin: string
    serviceLabel: string
    amount: string
  }>
  fuelSurcharge: string
  subtotalLabel: string
  taxLabel: string
  taxAmountFormatted: string
  taxRows: Array<{
    label: string
    amountFormatted: string
  }>
  totalDue: string
  footerText: string
  footerLegal: string
}

const currency = (v: number) =>
  `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Remove "Vehicle Transport - " prefix and optional leading VIN from description so vehicle column shows only year/make/model. */
function cleanVehicleDisplayName(description: string): string {
  let s = description.trim()
  const prefix = 'Vehicle Transport - '
  if (s.toLowerCase().startsWith(prefix.toLowerCase())) s = s.slice(prefix.length).trim()
  const vinLike = /^[A-HJ-NPR-Z0-9]{17}\s+/i
  const m = s.match(vinLike)
  if (m) s = s.slice(m[0].length).trim()
  return s || 'Vehicle'
}

export function transformInvoiceForView(apiInvoice: Invoice): InvoiceViewData {
  const specificVehicle = apiInvoice.order?.vehicle

  const pickupLocation = apiInvoice.order?.quote
    ? {
        name: apiInvoice.order.quote.pickupAddress || 'Pickup address',
        details: formatAddressLine({
          address: apiInvoice.order.quote.pickupAddress,
          city: apiInvoice.order.quote.pickupCity,
          state: apiInvoice.order.quote.pickupState,
          zip: (apiInvoice.order.quote as { pickupZip?: string }).pickupZip,
          country: 'Canada',
        }),
      }
    : { name: '—', details: '—' }
  const deliveryLocation = apiInvoice.order?.quote
    ? {
        name: apiInvoice.order.quote.deliveryAddress || 'Delivery address',
        details: formatAddressLine({
          address: apiInvoice.order.quote.deliveryAddress,
          city: apiInvoice.order.quote.deliveryCity,
          state: apiInvoice.order.quote.deliveryState,
          zip: (apiInvoice.order.quote as { deliveryZip?: string }).deliveryZip,
          country: 'Canada',
        }),
      }
    : { name: '—', details: '—' }

  const orderUser = (apiInvoice as { order?: { user?: { firstName?: string; lastName?: string; email?: string; phone?: string; company?: string; billingAddress?: { address?: string; street?: string; city?: string; province?: string; postalCode?: string } } } }).order?.user
  const user = apiInvoice.user || orderUser
  const billingAddr: {
    street?: string
    address?: string
    city?: string
    province?: string
    postal_code?: string
    postalCode?: string
  } | undefined = (apiInvoice.customer?.billing_address as any) ?? (user?.billingAddress as any)
  const street = billingAddr?.street ?? billingAddr?.address ?? ''
  const city = billingAddr?.city ?? ''
  const province = billingAddr?.province ?? ''
  const postalCode = billingAddr?.postal_code ?? (billingAddr as { postalCode?: string })?.postalCode ?? ''
  const cityProvincePostal = [city, province, postalCode].filter(Boolean).join(', ')
  const customerName =
    apiInvoice.customer?.company || user?.company ||
    [apiInvoice.customer?.first_name ?? user?.firstName, apiInvoice.customer?.last_name ?? user?.lastName].filter(Boolean).join(' ').trim() ||
    'Customer'
  const customerDetailsParts = [
    [apiInvoice.customer?.first_name ?? user?.firstName, apiInvoice.customer?.last_name ?? user?.lastName].filter(Boolean).join(' ').trim(),
    street,
    cityProvincePostal,
    apiInvoice.customer?.phone || user?.phone,
    apiInvoice.customer?.email || user?.email,
  ].filter(Boolean)
  const customerDetails = customerDetailsParts.length > 0 ? customerDetailsParts.join('\n') : (customerName !== 'Customer' ? customerName : '—')

  // Company block is static across all invoices for consistency with design.
  const company = {
    name: 'Central Fleet Transport',
    address: {
      street: '1680 Bd Marie-Victorin',
      city: 'Longueuil',
      province: 'QC',
      postalCode: 'J4G 1A5',
    },
    phone: '(514) 556-3597',
    email: 'billing@centralfleet.ca',
    taxId: '123456789 RT0001',
  }

  const vehicles = apiInvoice.order?.vehicle ? [apiInvoice.order.vehicle] : []

  const lineItemsFromApi =
    apiInvoice.lineItems && apiInvoice.lineItems.length > 0
      ? apiInvoice.lineItems.map((item: { description?: string; total_price?: number; totalPrice?: number }, i: number) => {
          const v = vehicles[i]
          const fromVehicle = v ? `${(v as { year?: number }).year ?? ''} ${(v as { make?: string }).make ?? ''} ${(v as { model?: string }).model ?? ''}`.trim() : ''
          const vehicleName = fromVehicle || (item.description ? cleanVehicleDisplayName(item.description) : 'Vehicle')
          const total = item.total_price ?? (typeof item.totalPrice === 'number' ? item.totalPrice : Number(item.totalPrice)) ?? 0
          return {
            vehicleName,
            vin: (v as { vin?: string })?.vin || '—',
            serviceLabel: 'Vehicle Transport',
            amount: currency(total),
          }
        })
      : specificVehicle
        ? [
            {
              vehicleName: `${specificVehicle.year} ${specificVehicle.make} ${specificVehicle.model}`.trim(),
              vin: specificVehicle.vin || '—',
              serviceLabel: 'Vehicle Transport',
              amount: currency(apiInvoice.subtotal),
            },
          ]
        : [
            {
              vehicleName: apiInvoice.lineItems?.[0]?.description ? cleanVehicleDisplayName(apiInvoice.lineItems[0].description) : 'Vehicle',
              vin: '—',
              serviceLabel: 'Vehicle Transport',
              amount: currency(apiInvoice.subtotal),
            },
          ]

  const formatPercentValue = (rate: number) => {
    const r = Math.round(rate * 100) / 100
    return Number.isInteger(r) ? `${r}` : `${r}`
  }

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

  const taxSource = apiInvoice as any
  // Support both snake_case and camelCase payloads.
  const gstRate = toNum(taxSource.gst_rate ?? taxSource.gstRate)
  const hstRate = toNum(taxSource.hst_rate ?? taxSource.hstRate)
  const pstRate = toNum(taxSource.pst_rate ?? taxSource.pstRate)
  const qstRate = toNum(taxSource.qst_rate ?? taxSource.qstRate)
  const gstAmount = toNum(taxSource.gst_amount ?? taxSource.gstAmount)
  const hstAmount = toNum(taxSource.hst_amount ?? taxSource.hstAmount)
  const pstAmount = toNum(taxSource.pst_amount ?? taxSource.pstAmount)
  const qstAmount = toNum(taxSource.qst_amount ?? taxSource.qstAmount)
  const taxRate = toNum(taxSource.tax_rate ?? taxSource.taxRate)
  const taxAmountNum = toNum(taxSource.tax_amount ?? taxSource.taxAmount)
  const taxRows: Array<{ label: string; amountFormatted: string }> = []
  if (gstRate > 0 && gstAmount > 0) {
    taxRows.push({
      label: `GST (${formatPercentValue(gstRate)}%)`,
      amountFormatted: currency(gstAmount),
    })
  }
  if (qstRate > 0 && qstAmount > 0) {
    taxRows.push({
      label: `QST (${formatPercentValue(qstRate)}%)`,
      amountFormatted: currency(qstAmount),
    })
  }
  if (hstRate > 0 && hstAmount > 0) {
    taxRows.push({
      label: `HST (${formatPercentValue(hstRate)}%)`,
      amountFormatted: currency(hstAmount),
    })
  }
  if (pstRate > 0 && pstAmount > 0) {
    taxRows.push({
      label: `PST (${formatPercentValue(pstRate)}%)`,
      amountFormatted: currency(pstAmount),
    })
  }

  const taxLabel = taxRows.length > 0 ? taxRows[0].label : `Tax (${taxRate.toFixed(1)}%)`

  return {
    number: apiInvoice.invoice_id,
    issueDate: new Date(apiInvoice.issue_date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    dueDate: new Date(apiInvoice.due_date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    subtotal: apiInvoice.subtotal,
    tax: apiInvoice.tax_amount,
    // DB stores tax_rate/gst_rate/etc as *percent* values (e.g. 13 for 13%)
    // so we keep them as-is for UI/PDF display.
    taxRate,
    amount: apiInvoice.total_amount,
    customer: {
      name: customerName,
      company: customerName,
      phone: apiInvoice.customer?.phone || apiInvoice.user?.phone || 'N/A',
      email: apiInvoice.customer?.email || apiInvoice.user?.email || 'N/A',
      billingAddress: {
        street:
          apiInvoice.customer?.billing_address?.street ||
          apiInvoice.user?.billingAddress?.address ||
          '',
        city:
          apiInvoice.customer?.billing_address?.city ||
          apiInvoice.user?.billingAddress?.city ||
          '',
        province:
          apiInvoice.customer?.billing_address?.province ||
          apiInvoice.user?.billingAddress?.province ||
          '',
        postalCode:
          apiInvoice.customer?.billing_address?.postal_code ||
          apiInvoice.user?.billingAddress?.postalCode ||
          '',
      },
    },
    company,
    billToName: customerName,
    billToDetails: customerDetails,
    pickupName: pickupLocation.name,
    pickupDetails: pickupLocation.details,
    deliveryName: deliveryLocation.name,
    deliveryDetails: deliveryLocation.details,
    lineItems: lineItemsFromApi,
    fuelSurcharge: currency((apiInvoice as { fuel_surcharge?: number }).fuel_surcharge ?? 0),
  subtotalLabel: currency(apiInvoice.subtotal),
  taxLabel,
  taxAmountFormatted: currency(apiInvoice.tax_amount),
  taxRows: taxRows.length > 0
    ? taxRows
    : [
        {
          label: taxLabel,
          amountFormatted: currency(taxAmountNum),
        },
      ],
  totalDue: currency(apiInvoice.total_amount),
  footerText: `Questions about this invoice? Contact our accounting team at <strong>${company.phone}</strong> or email ${company.email}`,
    footerLegal: `Payment is due within 30 days of the invoice date. ${company.name} — ${company.address.city}, ${company.address.province}`,
  }
}
