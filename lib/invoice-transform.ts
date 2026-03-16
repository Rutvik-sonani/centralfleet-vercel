/**
 * Shared transform: API Invoice -> view model for invoice popup and PDF (same design as invoice-INV-*.html).
 */
import type { Invoice } from './api/invoices'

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
  const specificVehicle =
    apiInvoice.order?.vehicleId && apiInvoice.order?.quote?.vehicles
      ? apiInvoice.order.quote.vehicles.find((v: { id: number }) => v.id === apiInvoice.order?.vehicleId)
      : apiInvoice.order?.quote?.vehicles?.[0] || apiInvoice.order?.vehicle

  const pickupLocation = apiInvoice.order?.quote
    ? {
        name: apiInvoice.order.quote.pickupAddress || 'Pickup address',
        details: [
          apiInvoice.order.quote.pickupCity,
          apiInvoice.order.quote.pickupState,
          (apiInvoice.order.quote as { pickupZip?: string }).pickupZip,
        ]
          .filter(Boolean)
          .join(', '),
      }
    : { name: '—', details: '—' }
  const deliveryLocation = apiInvoice.order?.quote
    ? {
        name: apiInvoice.order.quote.deliveryAddress || 'Delivery address',
        details: [
          apiInvoice.order.quote.deliveryCity,
          apiInvoice.order.quote.deliveryState,
          (apiInvoice.order.quote as { deliveryZip?: string }).deliveryZip,
        ]
          .filter(Boolean)
          .join(', '),
      }
    : { name: '—', details: '—' }

  const orderUser = (apiInvoice as { order?: { user?: { firstName?: string; lastName?: string; email?: string; phone?: string; company?: string; billingAddress?: { address?: string; street?: string; city?: string; province?: string; postalCode?: string } } } }).order?.user
  const user = apiInvoice.user || orderUser
  const billingAddr = apiInvoice.customer?.billing_address ?? (user?.billingAddress as { street?: string; address?: string; city?: string; province?: string; postal_code?: string; postalCode?: string } | undefined)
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

  const company = {
    name: (apiInvoice as { fromCompanyName?: string }).fromCompanyName || 'Central Fleet Transport',
    address: {
      street: (apiInvoice as { fromStreetAddress?: string }).fromStreetAddress || '1680 Bd Marie-Victorin',
      city: (apiInvoice as { fromCity?: string }).fromCity || 'Longueuil',
      province: (apiInvoice as { fromProvince?: string }).fromProvince || 'QC',
      postalCode: (apiInvoice as { fromPostalCode?: string }).fromPostalCode || 'J4G 1A5',
    },
    phone: (apiInvoice as { fromPhone?: string }).fromPhone || '(514) 556-3597',
    email: (apiInvoice as { fromEmail?: string }).fromEmail || 'billing@centralfleet.ca',
    taxId: (apiInvoice as { fromTaxId?: string }).fromTaxId || '123456789 RT0001',
  }

  const vehicles = apiInvoice.order?.quote?.vehicles || (apiInvoice.order?.vehicle ? [apiInvoice.order.vehicle] : [])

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

  const taxLabel =
    (apiInvoice as { gst_rate?: number }).gst_rate != null
      ? `GST (${((apiInvoice as { gst_rate?: number }).gst_rate || 0) * 100}%)`
      : (apiInvoice as { hst_rate?: number }).hst_rate != null
        ? `HST (${((apiInvoice as { hst_rate?: number }).hst_rate || 0) * 100}%)`
        : `Tax (${((apiInvoice.tax_rate || 0) * 100).toFixed(1)}%)`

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
    taxRate: (apiInvoice.tax_rate || 0) * 100,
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
  totalDue: currency(apiInvoice.total_amount),
  footerText: `Questions about this invoice? Contact our accounting team at <strong>${company.phone}</strong> or email ${company.email}`,
    footerLegal: `Payment is due within 30 days of the invoice date. ${company.name} — ${company.address.city}, ${company.address.province}`,
  }
}
