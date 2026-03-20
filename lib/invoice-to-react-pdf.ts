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
    subtotal: inv.subtotal,
    tax: inv.tax_amount,
    taxRate: inv.tax_rate || 0,
    amount: inv.total_amount,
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
            unitPrice: inv.subtotal,
            total: inv.subtotal,
          },
        ]
      : (inv.lineItems?.map((item: { description?: string; total_price?: number; totalPrice?: number; quantity?: number; unit_price?: number }) => ({
          description: (item.description && item.description.length > 30 ? item.description.substring(0, 30) + '...' : item.description) || 'Vehicle Transport Service',
          details: (item as { details?: string }).details ?? item.description ?? '',
          quantity: item.quantity ?? 1,
          unitPrice: (item as { unit_price?: number }).unit_price ?? item.total_price ?? inv.subtotal,
          total: item.total_price ?? (typeof (item as { totalPrice?: number }).totalPrice === 'number' ? (item as { totalPrice: number }).totalPrice : inv.subtotal),
        })) as ReactPDFInvoice['lineItems']) ?? [
        {
          description: 'Vehicle Transport Service',
          details: 'Vehicle Transport Service',
          quantity: 1,
          unitPrice: inv.subtotal,
          total: inv.subtotal,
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
    // DB stores gst_rate as percent (e.g. 13 for 13%), renderer expects percent for labeling.
    gstRate: inv.gst_rate != null ? inv.gst_rate : undefined,
    gstAmount: inv.gst_amount,
    qstRate: inv.qst_rate != null ? inv.qst_rate : undefined,
    qstAmount: inv.qst_amount,
    hstRate: inv.hst_rate != null ? inv.hst_rate : undefined,
    hstAmount: inv.hst_amount,
    pstRate: inv.pst_rate != null ? inv.pst_rate : undefined,
    pstAmount: inv.pst_amount,
    fuelSurcharge: Number((inv as { fuel_surcharge?: number }).fuel_surcharge ?? 0),
  }
}
