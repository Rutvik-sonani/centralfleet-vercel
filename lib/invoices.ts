import { prisma } from './prisma'
import { Prisma, Invoice as PrismaInvoice, InvoiceLineItem as PrismaInvoiceLineItem, DraftInvoice as PrismaDraftInvoice, DraftInvoiceLineItem as PrismaDraftInvoiceLineItem } from '@prisma/client'
import { zohoBooksService } from '@/lib/services/zoho-books-service'
import { getOrganizationInfo, getOrganizationUserIds } from './organization'
import {
  CANADA_TAX_RATES_BY_PROVINCE,
  DEFAULT_CANADA_TAX_RATE,
  normalizeProvinceToCode,
  ZERO_RATE_ZOHO_TAX_ID,
} from '@/lib/config/canada-tax-rates'

// Tax rate lookup function based on delivery address
export async function getTaxRates(deliveryAddress: any): Promise<{
  gstRate: number,
  qstRate: number,
  hstRate: number,
  pstRate: number,
  zohoTaxId?: string
}> {
  const DEFAULT_ZOHO_TAX_ID = DEFAULT_CANADA_TAX_RATE.zohoTaxId

  if (!deliveryAddress || !deliveryAddress.province || !deliveryAddress.country) {
    console.warn('Invalid delivery address for tax lookup, using default rates')
    return {
      gstRate: DEFAULT_CANADA_TAX_RATE.gstRate,
      qstRate: DEFAULT_CANADA_TAX_RATE.qstRate,
      hstRate: DEFAULT_CANADA_TAX_RATE.hstRate,
      pstRate: DEFAULT_CANADA_TAX_RATE.pstRate,
      zohoTaxId: DEFAULT_ZOHO_TAX_ID
    }
  }

  console.log('Delivery address:', deliveryAddress)

  const rawProvinceInput = String(deliveryAddress.province || '').trim()
  const country = deliveryAddress.country.trim().toUpperCase()
  let province = normalizeProvinceToCode(rawProvinceInput)

  if ((country === 'CANADA' || country === 'CA') && !CANADA_TAX_RATES_BY_PROVINCE[province]) {
    const upperRaw = rawProvinceInput.toUpperCase()
    const codeMatch = upperRaw.match(/\b(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\b/)
    if (codeMatch?.[1]) {
      province = codeMatch[1]
    } else {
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
      const detectedName = provinceNames.find((name) => upperRaw.includes(name))
      if (detectedName) {
        const normalizedFromName = normalizeProvinceToCode(detectedName)
        if (CANADA_TAX_RATES_BY_PROVINCE[normalizedFromName]) {
          province = normalizedFromName
        }
      }
    }
  }

  console.log('Province:', province)
  console.log('Country:', country)

  // Use fixed JSON mapping as source of truth for Canadian invoice taxes + Zoho tax IDs.
  const isCanada = country === 'CANADA' || country === 'CA'
  if (isCanada) {
    const mapped = CANADA_TAX_RATES_BY_PROVINCE[province]
    if (mapped) {
      return {
        gstRate: mapped.gstRate,
        qstRate: mapped.qstRate,
        hstRate: mapped.hstRate,
        pstRate: mapped.pstRate,
        zohoTaxId: mapped.zohoTaxId,
      }
    }
    console.warn(`No JSON tax mapping found for province ${province}, using default GST mapping`)
    return {
      gstRate: DEFAULT_CANADA_TAX_RATE.gstRate,
      qstRate: DEFAULT_CANADA_TAX_RATE.qstRate,
      hstRate: DEFAULT_CANADA_TAX_RATE.hstRate,
      pstRate: DEFAULT_CANADA_TAX_RATE.pstRate,
      zohoTaxId: DEFAULT_CANADA_TAX_RATE.zohoTaxId,
    }
  }

  try {
    const taxRate = await prisma.taxRate.findFirst({
      where: {
        stateCode: province,
        country: country === 'CANADA' ? 'CA' : country
      }
    })

    console.log('Tax rate:', taxRate)
    console.log('Tax rate gstRate:', taxRate?.gstRate)
    console.log('Tax rate qstRate:', taxRate?.qstRate)
    console.log('Tax rate hstRate:', taxRate?.hstRate)
    console.log('Tax rate pstRate:', taxRate?.pstRate)
    console.log('Tax rate zohoTaxId:', taxRate?.zohoTaxId)
    if (taxRate) {
      return {
        gstRate: Number(taxRate.gstRate || 0),
        qstRate: Number(taxRate.qstRate || 0),
        hstRate: Number(taxRate.hstRate || 0),
        pstRate: Number(taxRate.pstRate || 0),
        zohoTaxId: taxRate.zohoTaxId || DEFAULT_ZOHO_TAX_ID // Use stored Zoho tax ID or fallback
      }
    } else {
      if (!isCanada) {
        const zeroRateTaxId = process.env.ZOHO_ZERO_TAX_ID || ZERO_RATE_ZOHO_TAX_ID
        console.warn(`No tax rates found for ${province}, ${country}, using zero rate`)
        return {
          gstRate: 0,
          qstRate: 0,
          hstRate: 0,
          pstRate: 0,
          zohoTaxId: zeroRateTaxId
        }
      }
      console.warn(`No tax rates found for ${province}, ${country}, using defaults`)
      return {
        gstRate: DEFAULT_CANADA_TAX_RATE.gstRate,
        qstRate: DEFAULT_CANADA_TAX_RATE.qstRate,
        hstRate: DEFAULT_CANADA_TAX_RATE.hstRate,
        pstRate: DEFAULT_CANADA_TAX_RATE.pstRate,
        zohoTaxId: DEFAULT_ZOHO_TAX_ID
      }
    }
  } catch (error) {
    console.error('Error fetching tax rates:', error)
    if (!isCanada) {
      const zeroRateTaxId = process.env.ZOHO_ZERO_TAX_ID || ZERO_RATE_ZOHO_TAX_ID
      return {
        gstRate: 0,
        qstRate: 0,
        hstRate: 0,
        pstRate: 0,
        zohoTaxId: zeroRateTaxId
      }
    }
    return {
      gstRate: DEFAULT_CANADA_TAX_RATE.gstRate,
      qstRate: DEFAULT_CANADA_TAX_RATE.qstRate,
      hstRate: DEFAULT_CANADA_TAX_RATE.hstRate,
      pstRate: DEFAULT_CANADA_TAX_RATE.pstRate,
      zohoTaxId: DEFAULT_ZOHO_TAX_ID
    }
  }
}

function resolvePickupProvinceFromQuote(quote: any): string {
  const direct = String(quote?.pickupState || '').trim()
  if (direct) {
    const normalizedDirect = normalizeProvinceToCode(direct)
    if (CANADA_TAX_RATES_BY_PROVINCE[normalizedDirect]) return normalizedDirect
  }

  const parts = [
    String(quote?.pickupAddress || ''),
    String(quote?.pickupCity || ''),
    String(quote?.pickupState || ''),
    String(quote?.pickupZip || '')
  ]
    .map((v) => v.trim())
    .filter(Boolean)
  const combinedPickupText = parts.join(' ').toUpperCase()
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
  if (name) {
    const normalized = normalizeProvinceToCode(name)
    if (CANADA_TAX_RATES_BY_PROVINCE[normalized]) return normalized
  }

  return ''
}

function getPickupProvinceDebug(quote: any): {
  resolvedProvince: string
  provinceSource: 'pickupState' | 'pickupAddress' | 'missing'
  rawPickupState: string
  rawPickupAddress: string
} {
  const rawPickupState = String(quote?.pickupState || '').trim()
  const rawPickupAddress = String(quote?.pickupAddress || '').trim()
  const resolvedProvince = resolvePickupProvinceFromQuote(quote)
  const normalizedDirect = normalizeProvinceToCode(rawPickupState)
  const hasValidDirectState = Boolean(rawPickupState) && Boolean(CANADA_TAX_RATES_BY_PROVINCE[normalizedDirect])
  const provinceSource: 'pickupState' | 'pickupAddress' | 'missing' = hasValidDirectState
    ? 'pickupState'
    : (resolvedProvince ? 'pickupAddress' : 'missing')

  return {
    resolvedProvince,
    provinceSource,
    rawPickupState,
    rawPickupAddress
  }
}

export interface Invoice extends PrismaInvoice {
  lineItems?: InvoiceLineItem[]
  invoiceNotes?: InvoiceNote[]
  order?: {
    id: number
    orderId: string
    quoteId: number
    vehicleId?: number
    status: string
    vehicle?: {
      id: number
      year: number
      make: string
      model: string
      vin?: string
      condition: string
      transportType: string
    }
    quote?: {
      id: number
      quoteId: string
      pickupAddress: string
      pickupCity: string
      pickupState: string
      deliveryAddress: string
      deliveryCity: string
      deliveryState: string
      totalPrice?: number
      vehicles?: Array<{
        id: number
        year: number
        make: string
        model: string
        vin?: string
        condition: string
        transportType: string
      }>
    }
  }
  customer?: {
    id: number
    first_name: string
    last_name: string
    email: string
    company: string
  }
  user?: {
    id: number
    firstName: string
    lastName: string
    email: string
    company: string
  }
}

export interface InvoiceLineItem extends PrismaInvoiceLineItem { }

export interface InvoiceNote {
  id: string
  invoiceId: number
  content: string
  type: string
  authorId?: number
  authorName: string
  activityType?: string
  oldValue?: string
  newValue?: string
  isInternal: boolean
  priority?: string
  createdAt: Date
  updatedAt: Date
  author?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
}

export interface DraftInvoice {
  id: number
  draft_invoice_id: string
  order_id: number
  user_id: number
  status: string
  issue_date: string
  due_date: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  total_amount: number
  terms?: string
  notes?: string
  created_at: string
  updated_at: string
  gst_amount?: number
  gst_rate?: number
  pst_amount?: number
  pst_rate?: number
  from_city?: string
  from_company_name?: string
  from_country?: string
  from_email?: string
  from_phone?: string
  from_postal_code?: string
  from_province?: string
  from_street_address?: string
  from_tax_id?: string
  qst_amount?: number
  qst_rate?: number
  hst_amount?: number
  hst_rate?: number
  line_items: DraftInvoiceLineItem[]
  order?: any
}

export interface DraftInvoiceLineItem {
  id: number
  draft_invoice_id: number
  description: string
  details?: string
  quantity: number
  unit_price: number
  total_price: number
  created_at: string
}

export interface CreateInvoiceData {
  order_id: number
  user_id: number
  organization_id?: number
  issue_date?: string
  due_date?: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  gst_rate?: number
  gst_amount?: number
  qst_rate?: number
  qst_amount?: number
  hst_rate?: number
  hst_amount?: number
  pst_rate?: number
  pst_amount?: number
  total_amount: number
  terms?: string
  notes?: string
  from_company_name?: string
  from_street_address?: string
  from_city?: string
  from_province?: string
  from_postal_code?: string
  from_country?: string
  from_phone?: string
  from_email?: string
  from_tax_id?: string
  zoho_tax_id?: string
  line_items: {
    description: string
    details?: string
    quantity: number
    unit_price: number
    total_price: number
  }[]
}

function isInvoiceIdUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false
  }
  const target = error.meta?.target
  if (!Array.isArray(target)) return false
  return target.includes('invoice_id') || target.includes('invoiceId')
}

// Next sequential human-readable ID for today (must run inside same DB transaction as create).
async function generateInvoiceId(tx: Prisma.TransactionClient): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const prefix = `INV-${today}-`

  const lastInvoice = await tx.invoice.findFirst({
    where: { invoiceId: { startsWith: prefix } },
    orderBy: { invoiceId: 'desc' }
  })

  let counter = 1
  if (lastInvoice) {
    const suffix = lastInvoice.invoiceId.slice(prefix.length)
    const lastNumber = parseInt(suffix, 10)
    counter = Number.isFinite(lastNumber) ? lastNumber + 1 : 1
  }

  return `${prefix}${counter.toString().padStart(4, '0')}`
}

const INVOICE_ID_ALLOCATION_RETRIES = 12

export async function createInvoice(data: CreateInvoiceData): Promise<Invoice | null> {
  try {
    console.log('DB: Starting invoice creation transaction')

    let result: { invoice: PrismaInvoice; lineItems: PrismaInvoiceLineItem[] } | null = null
    for (let attempt = 0; attempt < INVOICE_ID_ALLOCATION_RETRIES; attempt++) {
      try {
        result = await prisma.$transaction(async (tx) => {
          console.log('DB: Generating invoice ID')
          const invoiceId = await generateInvoiceId(tx)
          console.log('DB: Generated invoice ID:', invoiceId)

          const issueDate = data.issue_date ? new Date(data.issue_date) : new Date()
          const dueDate = data.due_date
            ? new Date(data.due_date)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

          console.log('DB: Creating invoice with data:', {
            invoiceId,
            orderId: data.order_id,
            userId: data.user_id,
            subtotal: data.subtotal,
            totalAmount: data.total_amount
          })

          const sourceOrder = data.organization_id
            ? null
            : await tx.order.findUnique({
              where: { id: data.order_id },
              select: { organizationId: true }
            })

          const invoice = await tx.invoice.create({
            data: {
              invoiceId,
              orderId: data.order_id,
              userId: data.user_id,
              organizationId: data.organization_id || sourceOrder?.organizationId || null,
              issueDate,
              dueDate,
              subtotal: data.subtotal,
              taxRate: data.tax_rate,
              taxAmount: data.tax_amount,
              gstRate: data.gst_rate || 0,
              gstAmount: data.gst_amount || 0,
              qstRate: data.qst_rate || 0,
              qstAmount: data.qst_amount || 0,
              hstRate: data.hst_rate || 0,
              hstAmount: data.hst_amount || 0,
              pstRate: data.pst_rate || 0,
              pstAmount: data.pst_amount || 0,
              totalAmount: data.total_amount,
              terms: data.terms,
              notes: data.notes,
              fromCompanyName: data.from_company_name,
              fromStreetAddress: data.from_street_address,
              fromCity: data.from_city,
              fromProvince: data.from_province,
              fromPostalCode: data.from_postal_code,
              fromCountry: data.from_country,
              fromPhone: data.from_phone,
              fromEmail: data.from_email,
              fromTaxId: data.from_tax_id
            }
          })

          console.log('DB: Invoice created successfully with ID:', invoice.id)

          console.log('DB: Creating', data.line_items.length, 'line items')
          const lineItems = await Promise.all(
            data.line_items.map((item) => {
              console.log('DB: Creating line item:', {
                invoiceId: invoice.id,
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unit_price,
                totalPrice: item.total_price
              })

              return tx.invoiceLineItem.create({
                data: {
                  invoiceId: invoice.id,
                  description: item.description,
                  details: item.details,
                  quantity: item.quantity,
                  unitPrice: item.unit_price,
                  totalPrice: item.total_price
                }
              })
            })
          )

          console.log('DB: All line items created successfully')

          return { invoice, lineItems }
        })
        break
      } catch (e) {
        if (isInvoiceIdUniqueViolation(e)) {
          console.warn(
            `DB: invoice_id collision (attempt ${attempt + 1}/${INVOICE_ID_ALLOCATION_RETRIES}), retrying with a new id`
          )
          continue
        }
        throw e
      }
    }

    if (!result) {
      console.error('Error creating invoice: exhausted retries after invoice_id collisions')
      return null
    }

    console.log('DB: Transaction completed successfully')

    // Create Zoho Books invoice
    try {
      console.log('Creating Zoho Books invoice for invoice ID:', result.invoice.id);

      // Get user and sync customer contact in Zoho if needed
      const user = await prisma.user.findUnique({
        where: { id: data.user_id },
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
      });

      if (user && user.role === 'CUSTOMER') {
        let zohoContactId = user.zohoContactId || undefined
        let zohoBillingAddressId = user.zohoBillingAddressId || undefined
        const existingBillingAddress = (user.billingAddress as any) || null
        const mainAddress = user.addresses?.[0] || null
        const mainAddressDetails = (mainAddress?.placeDetails as any) || {}
        const fallbackBillingAddress =
          existingBillingAddress?.address
            ? existingBillingAddress
            : mainAddress?.address
              ? {
                fullName:
                  (mainAddress.contactPerson || mainAddress.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Customer').trim(),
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
            where: { id: user.id },
            data: {
              billingAddress: fallbackBillingAddress
            }
          })
        }

        const customerPayload = {
          firstName: user.firstName || 'Customer',
          lastName: user.lastName || 'User',
          email: user.email,
          company: user.company || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
          phone: user.phone || undefined,
          billingAddress: fallbackBillingAddress || undefined
        }

        if (!zohoContactId) {
          const createdContact = await zohoBooksService.createContactFromUser(customerPayload)
          zohoContactId = createdContact.contactId
          zohoBillingAddressId = createdContact.billingAddressId
          await prisma.user.update({
            where: { id: user.id },
            data: {
              zohoContactId,
              zohoBillingAddressId: zohoBillingAddressId || null
            }
          })
          console.log('Zoho customer contact created for invoice flow:', {
            userId: user.id,
            email: user.email,
            zohoContactId
          })
        } else {
          try {
            const updatedContact = await zohoBooksService.updateContactFromUser(zohoContactId, customerPayload)
            zohoContactId = updatedContact.contactId || zohoContactId
            zohoBillingAddressId = updatedContact.billingAddressId || zohoBillingAddressId
            await prisma.user.update({
              where: { id: user.id },
              data: {
                zohoContactId,
                zohoBillingAddressId: zohoBillingAddressId || null
              }
            })
          } catch (updateError) {
            console.warn('Existing Zoho contact update failed during invoice sync, creating a new Zoho contact:', {
              userId: user.id,
              email: user.email,
              zohoContactId,
              error: updateError instanceof Error ? updateError.message : String(updateError)
            })
            const recreatedContact = await zohoBooksService.createContactFromUser(customerPayload)
            zohoContactId = recreatedContact.contactId
            zohoBillingAddressId = recreatedContact.billingAddressId
            await prisma.user.update({
              where: { id: user.id },
              data: {
                zohoContactId,
                zohoBillingAddressId: zohoBillingAddressId || null
              }
            })
            console.log('Zoho customer contact recreated for invoice flow:', {
              userId: user.id,
              email: user.email,
              zohoContactId
            })
          }
        }

        const orderForZoho = await prisma.order.findFirst({
          where: { id: data.order_id, deletedAt: null },
          include: {
            quote: {
              include: {
                vehicles: true
              }
            },
            vehicle: true
          }
        })

        if (!orderForZoho || !orderForZoho.quote) {
          throw new Error(`Order ${data.order_id} with quote data is required for Zoho item-first invoice flow`)
        }

        const vehicleForItem = orderForZoho.vehicle || orderForZoho.quote.vehicles?.[0]
        if (!vehicleForItem) {
          throw new Error(`Vehicle data is required for Zoho item creation before invoice (order ${data.order_id})`)
        }

        const pickupLocation = [
          orderForZoho.quote.pickupAddress,
          [orderForZoho.quote.pickupCity, orderForZoho.quote.pickupState].filter(Boolean).join(', '),
          orderForZoho.quote.pickupZip
        ].filter(Boolean).join(' | ')

        const dropoffLocation = [
          orderForZoho.quote.deliveryAddress,
          [orderForZoho.quote.deliveryCity, orderForZoho.quote.deliveryState].filter(Boolean).join(', '),
          orderForZoho.quote.deliveryZip
        ].filter(Boolean).join(' | ')

        const pickupFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_LOCATION_ID
        const dropoffFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_LOCATION_ID
        const invoiceVinFieldId = process.env.ZOHO_INVOICE_CF_VIN_ID || '30379000001873140'
        const invoicePickupCityFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_CITY_ID || '30379000001930620'
        const invoiceDropoffCityFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_CITY_ID || '30379000001930626'

        // Strict order: create item first, then create invoice with returned item_id.
        const createdItem = await zohoBooksService.createItemFromVehicle({
          vehicle: {
            make: vehicleForItem.make,
            model: vehicleForItem.model,
            year: vehicleForItem.year,
            vin: vehicleForItem.vin
          },
          salesRate: Number(data.subtotal || 0),
          purchaseRate: Number(orderForZoho.carrierCost || 0),
          description: `Vehicle transport item for order ${orderForZoho.orderId}`
        })
        console.log('Created Zoho item for invoice sync:', createdItem.itemId, createdItem.itemName)

        const invoiceCustomFields = [
          ...(pickupFieldId ? [{ customfield_id: pickupFieldId, value: pickupLocation || 'N/A' }] : []),
          ...(dropoffFieldId ? [{ customfield_id: dropoffFieldId, value: dropoffLocation || 'N/A' }] : []),
          ...(invoiceVinFieldId ? [{ customfield_id: invoiceVinFieldId, value: vehicleForItem.vin || 'N/A' }] : []),
          ...(invoicePickupCityFieldId ? [{ customfield_id: invoicePickupCityFieldId, value: orderForZoho.quote.pickupCity || 'N/A' }] : []),
          ...(invoiceDropoffCityFieldId ? [{ customfield_id: invoiceDropoffCityFieldId, value: orderForZoho.quote.deliveryCity || 'N/A' }] : []),
        ]
        if (invoiceCustomFields.length === 0) {
          console.warn('Zoho invoice custom field IDs are missing; creating Zoho invoice without custom fields')
        }

        // Prepare invoice data for Zoho
        const zohoInvoiceData = {
          userId: data.user_id,
          invoiceNumber: result.invoice.invoiceId,
          referenceNumber: orderForZoho.orderId,
          issueDate: result.invoice.issueDate,
          subtotal: data.subtotal,
          taxAmount: data.tax_amount,
          totalAmount: data.total_amount,
          notes: data.notes,
          terms: data.terms,
          lineItems: data.line_items.map(item => ({
            description: item.description,
            details: item.details,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            totalPrice: item.total_price,
            itemId: createdItem.itemId
          })),
          ...(invoiceCustomFields.length
            ? {
              customFields: invoiceCustomFields
            }
            : {})
        };

        const zohoResult = await zohoBooksService.createInvoiceFromInvoice(
          zohoInvoiceData,
          {
            zohoContactId,
            zohoBillingAddressId: zohoBillingAddressId || undefined
          },
          data.zoho_tax_id || "30379000000251047"
        );

        // Update invoice with Zoho invoice ID
        await prisma.invoice.update({
          where: { id: result.invoice.id },
          data: {
            zohoInvoiceId: zohoResult.invoiceId
          }
        });

        console.log('Successfully created Zoho Books invoice:', zohoResult.invoiceId);
      } else {
        console.log('User is not a customer, skipping Zoho invoice creation', {
          userId: user?.id,
          email: user?.email,
          role: user?.role
        });
      }
    } catch (zohoError) {
      console.error('Failed to create Zoho Books invoice (continuing with local invoice):', zohoError);
      // Continue with invoice creation even if Zoho fails
    }

    // Fetch the complete invoice with relations
    const completeInvoice = await getInvoiceById(result.invoice.id)

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(result.invoice.id, 'create')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (create) failed:', webhookError)
    }

    return completeInvoice
  } catch (error) {
    console.error('Error creating invoice:', error)
    console.error('Error details:', error.message)
    if (error.stack) {
      console.error('Error stack:', error.stack)
    }
    return null
  }
}

export async function getInvoicesByUserId(
  userId: number,
  status?: string,
  options?: {
    limit?: number
    offset?: number
    search?: string
  }
): Promise<{ invoices: Invoice[]; total: number }> {
  try {
    const organizationInfo = await getOrganizationInfo(userId)
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    const activeMembershipCount = await (prisma as any).organizationMembership.count({
      where: { userId, portalStatus: 'ACTIVE' }
    })
    const useStrictOrganizationScope = activeMembershipCount > 1
    const activeOrganization = organizationInfo
      ? await (prisma as any).organization.findUnique({
        where: { id: organizationInfo.organizationId },
        select: { primaryUserId: true }
      })
      : null
    const legacyOwnerUserId = activeOrganization?.primaryUserId || null

    const whereClause: Prisma.InvoiceWhereInput = organizationInfo
      ? {
        deletedAt: null,
        ...(useStrictOrganizationScope
          ? {
            OR: [
              { organizationId: organizationInfo.organizationId },
              ...(legacyOwnerUserId
                ? [{ AND: [{ organizationId: null }, { userId: legacyOwnerUserId }] }]
                : []),
            ],
          }
          : {
            OR: [
              { organizationId: organizationInfo.organizationId },
              // Backward compatibility for legacy rows created before organizationId was populated.
              { AND: [{ organizationId: null }, { userId: { in: organizationUserIds } }] },
            ],
          }),
      }
      : {
        userId: { in: organizationUserIds },
        deletedAt: null,
      }

    if (status && status !== 'all') {
      whereClause.status = status.toUpperCase() as any
    }

    // Add search functionality
    if (options?.search) {
      ; (whereClause as any).AND = [
        ...((whereClause as any).AND || []),
        {
          OR: [
            { invoiceId: { contains: options.search, mode: 'insensitive' } },
            { paymentMethod: { contains: options.search, mode: 'insensitive' } },
            { paymentReference: { contains: options.search, mode: 'insensitive' } },
            { order: { orderId: { contains: options.search, mode: 'insensitive' } } },
            { order: { vehicle: { vin: { contains: options.search, mode: 'insensitive' } } } },
            { order: { vehicle: { make: { contains: options.search, mode: 'insensitive' } } } },
            { order: { vehicle: { model: { contains: options.search, mode: 'insensitive' } } } },
            { order: { quote: { vehicles: { some: { vin: { contains: options.search, mode: 'insensitive' } } } } } },
            { order: { quote: { vehicles: { some: { make: { contains: options.search, mode: 'insensitive' } } } } } },
            { order: { quote: { vehicles: { some: { model: { contains: options.search, mode: 'insensitive' } } } } } }
          ]
        }
      ]
    }

    // Get total count for pagination
    const total = await prisma.invoice.count({ where: whereClause })

    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      include: {
        lineItems: true,
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: options?.limit,
      skip: options?.offset
    })

    return {
      invoices: invoices.map(transformInvoice),
      total
    }
  } catch (error) {
    console.error('Error getting invoices by user ID:', error)
    return { invoices: [], total: 0 }
  }
}

export async function getInvoiceById(id: number): Promise<Invoice | null> {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: {
        lineItems: true,
        invoiceNotes: {
          orderBy: { createdAt: 'desc' }
        },
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        },
        user: true
      }
    })

    if (!invoice) return null

    const transformedInvoice = transformInvoice(invoice)

    // Add customer information for backward compatibility (include phone and billing for invoice view)
    const billing = invoice.user.billingAddress as { address?: string; street?: string; city?: string; province?: string; postalCode?: string } | null
    transformedInvoice.customer = {
      id: invoice.user.id,
      first_name: invoice.user.firstName,
      last_name: invoice.user.lastName,
      email: invoice.user.email,
      company: invoice.user.company,
      phone: invoice.user.phone ?? undefined,
      billing_address: billing ? { street: billing.street ?? billing.address, city: billing.city, province: billing.province, postal_code: billing.postalCode } : undefined
    }

    return transformedInvoice
  } catch (error) {
    console.error('Error getting invoice by ID:', error)
    return null
  }
}

export async function getInvoiceByInvoiceId(invoiceId: string): Promise<Invoice | null> {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: {
        invoiceId,
        deletedAt: null
      },
      include: {
        lineItems: true,
        invoiceNotes: {
          orderBy: { createdAt: 'desc' }
        },
        order: {
          include: {
            vehicle: true, // Include the specific vehicle for this order
            quote: {
              include: {
                vehicles: true
              }
            }
          }
        },
        user: true
      }
    })

    if (!invoice) return null

    const transformedInvoice = transformInvoice(invoice)

    // Add customer information for backward compatibility (include phone and billing for invoice view)
    const billing = invoice.user.billingAddress as { address?: string; street?: string; city?: string; province?: string; postalCode?: string } | null
    transformedInvoice.customer = {
      id: invoice.user.id,
      first_name: invoice.user.firstName,
      last_name: invoice.user.lastName,
      email: invoice.user.email,
      company: invoice.user.company,
      phone: invoice.user.phone ?? undefined,
      billing_address: billing ? { street: billing.street ?? billing.address, city: billing.city, province: billing.province, postal_code: billing.postalCode } : undefined
    }

    return transformedInvoice
  } catch (error) {
    console.error('Error getting invoice by invoice ID:', error)
    return null
  }
}

export async function updateInvoiceStatus(
  id: number,
  status: 'unpaid' | 'paid' | 'overdue' | 'processing' | 'cancelled',
  paymentData?: {
    payment_method?: string
    payment_reference?: string
    paid_date?: string
  },
  options?: {
    skipZohoSync?: boolean
  }
): Promise<Invoice | null> {
  try {
    const updateData: Prisma.InvoiceUpdateInput = {
      status: status.toUpperCase() as any
    }

    // Always set paid date when marking paid
    if (status === 'paid') {
      updateData.paidDate = paymentData?.paid_date
        ? new Date(paymentData.paid_date)
        : new Date()
    }

    // Add payment data if provided
    if (paymentData) {
      if (paymentData.payment_method) {
        updateData.paymentMethod = paymentData.payment_method
      }
      if (paymentData.payment_reference) {
        updateData.paymentReference = paymentData.payment_reference
      }
    }

    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData
    })

    // Create notification for invoice status change
    try {
      const invoiceForNotification = await getInvoiceById(id)
      if (invoiceForNotification) {
        const { createPaymentNotification, createReminderNotification } = await import('./notifications')

        const statusMessages = {
          'paid': `Payment for invoice ${invoiceForNotification.invoiceId} has been received and processed`,
          'processing': `Payment for invoice ${invoiceForNotification.invoiceId} is being processed`,
          'overdue': `Invoice ${invoiceForNotification.invoiceId} is now overdue. Please make payment as soon as possible`,
          'cancelled': `Invoice ${invoiceForNotification.invoiceId} has been cancelled`
        }

        const isImportant = ['paid', 'overdue'].includes(status.toLowerCase())

        if (status.toLowerCase() === 'paid') {
          await createPaymentNotification(
            invoiceForNotification.userId,
            invoiceForNotification.orderId?.toString() || '',
            invoiceForNotification.invoiceId,
            'Payment Received',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            isImportant,
            { skipDelivery: true }
          )
        } else if (status.toLowerCase() === 'overdue') {
          await createReminderNotification(
            invoiceForNotification.userId,
            'Payment Overdue',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages],
            undefined,
            invoiceForNotification.invoiceId,
            isImportant
          )
        } else {
          // For other status changes, create a system notification
          const { createSystemNotification } = await import('./notifications')
          await createSystemNotification(
            invoiceForNotification.userId,
            'Invoice Update',
            statusMessages[status.toLowerCase() as keyof typeof statusMessages] ||
            `Invoice ${invoiceForNotification.invoiceId} status has been updated to ${status}`,
            `/invoices/${invoiceForNotification.invoiceId}`,
            isImportant
          )
        }

        console.log(`✅ Notification created for invoice ${invoiceForNotification.invoiceId} status: ${status}`)
      }
    } catch (notifError) {
      console.error('Error creating invoice status notification:', notifError)
    }

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(id, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (status update) failed:', webhookError)
    }

    if (status === 'paid' && !options?.skipZohoSync) {
      try {
        const { markZohoInvoicePaidForLocalInvoice } = await import(
          '@/lib/services/zoho-order-finance-service'
        )
        const zohoResult = await markZohoInvoicePaidForLocalInvoice(id, paymentData)
        if (!zohoResult.synced) {
          console.error('Zoho mark-paid sync did not complete:', zohoResult.message)
        }
      } catch (zohoError) {
        console.error('Zoho mark-paid sync failed:', zohoError)
      }
    }

    return await getInvoiceById(id)
  } catch (error) {
    console.error('Error updating invoice status:', error)
    return null
  }
}

export async function getInvoiceSummary(userId: number) {
  try {
    const organizationInfo = await getOrganizationInfo(userId)
    // Get all user IDs in the organization
    const organizationUserIds = await getOrganizationUserIds(userId)
    const activeMembershipCount = await (prisma as any).organizationMembership.count({
      where: { userId, portalStatus: 'ACTIVE' }
    })
    const useStrictOrganizationScope = activeMembershipCount > 1
    const activeOrganization = organizationInfo
      ? await (prisma as any).organization.findUnique({
        where: { id: organizationInfo.organizationId },
        select: { primaryUserId: true }
      })
      : null
    const legacyOwnerUserId = activeOrganization?.primaryUserId || null
    const baseWhere: Prisma.InvoiceWhereInput = organizationInfo
      ? {
        deletedAt: null,
        ...(useStrictOrganizationScope
          ? {
            OR: [
              { organizationId: organizationInfo.organizationId },
              ...(legacyOwnerUserId
                ? [{ AND: [{ organizationId: null }, { userId: legacyOwnerUserId }] }]
                : []),
            ],
          }
          : {
            OR: [
              { organizationId: organizationInfo.organizationId },
              // Backward compatibility for legacy rows created before organizationId was populated.
              { AND: [{ organizationId: null }, { userId: { in: organizationUserIds } }] },
            ],
          }),
      }
      : { userId: { in: organizationUserIds }, deletedAt: null }

    const [
      totalInvoices,
      unpaidInvoices,
      paidInvoices,
      overdueInvoices,
      processingInvoices,
      totalAmountResult,
      unpaidAmountResult
    ] = await Promise.all([
      prisma.invoice.count({
        where: baseWhere
      }),
      prisma.invoice.count({
        where: { AND: [baseWhere, { status: 'UNPAID' }] }
      }),
      prisma.invoice.count({
        where: { AND: [baseWhere, { status: 'PAID' }] }
      }),
      prisma.invoice.count({
        where: { AND: [baseWhere, { status: 'OVERDUE' }] }
      }),
      prisma.invoice.count({
        where: { AND: [baseWhere, { status: 'PROCESSING' }] }
      }),
      prisma.invoice.aggregate({
        where: baseWhere,
        _sum: {
          totalAmount: true
        }
      }),
      prisma.invoice.aggregate({
        where: {
          AND: [
            baseWhere,
            {
              status: {
                in: ['UNPAID', 'OVERDUE']
              }
            }
          ]
        },
        _sum: {
          totalAmount: true
        }
      })
    ])

    return {
      total_invoices: totalInvoices,
      unpaid_invoices: unpaidInvoices,
      paid_invoices: paidInvoices,
      overdue_invoices: overdueInvoices,
      processing_invoices: processingInvoices,
      unpaid_count: unpaidInvoices + overdueInvoices,
      total_amount: totalAmountResult._sum.totalAmount || 0,
      unpaid_amount: unpaidAmountResult._sum.totalAmount || 0
    }
  } catch (error) {
    console.error('Error getting invoice summary:', error)
    return {
      total_invoices: 0,
      unpaid_invoices: 0,
      paid_invoices: 0,
      overdue_invoices: 0,
      processing_invoices: 0,
      unpaid_count: 0,
      total_amount: 0,
      unpaid_amount: 0
    }
  }
}

// Helper function to automatically create invoice when order is delivered
export async function createInvoiceForOrder(orderId: number): Promise<Invoice | null> {
  try {
    // Get the order with quote and vehicle information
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
        vehicle: true, // Include the specific vehicle for this order
        user: true
      }
    })

    if (!order || !order.quote) {
      console.error('Order or quote not found for invoice creation')
      return null
    }

    // Check if invoice already exists for this order (excluding cancelled ones)
    const existingInvoice = await prisma.invoice.findFirst({
      where: {
        orderId,
        deletedAt: null,
        status: { not: 'CANCELLED' }
      }
    })

    if (existingInvoice) {
      // cancel the existing invoice
      await prisma.invoice.update({
        where: { id: existingInvoice.id },
        data: { status: 'CANCELLED' }
      })
      console.log('Invoice already exists for order:', orderId)
      console.log('Cancelling existing invoice:', existingInvoice.id)
      try {
        const { syncInvoiceBridgeOnInvoiceChange } = await import(
          '@/lib/services/invoice-webhook-service'
        )
        syncInvoiceBridgeOnInvoiceChange(existingInvoice.id, 'update')
      } catch (webhookError) {
        console.error('Invoice bridge webhook (cancel existing) failed:', webhookError)
      }
      // return await getInvoiceById(existingInvoice.id)
    }

    // Calculate amounts - prioritize order.customerPrice over quote prices
    let subtotal = 0
    const vehicleSpecific = order.vehicle || order.quote.vehicles?.[0] // Get the specific vehicle or fallback

    if (order.customerPrice) {
      // Use the latest customer price from the order (highest priority)
      subtotal = Number(order.customerPrice)
    } else if (order.quote.totalPrice && order.quote.vehicles && order.quote.vehicles.length > 0) {
      // Calculate per-vehicle price based on total quote price
      const pricePerVehicle = Number(order.quote.totalPrice) / order.quote.vehicles.length
      subtotal = pricePerVehicle
    } else if (order.quote.pricePerVehicle) {
      // Use per-vehicle price if available
      subtotal = Number(order.quote.pricePerVehicle)
    } else {
      console.warn('No pricing information available for order:', orderId)
      subtotal = 1000 // Default fallback price
    }

    // Get tax rates based on pickup address
    const provinceDebug = getPickupProvinceDebug(order.quote)
    const pickupProvince = provinceDebug.resolvedProvince
    const pickupAddress = {
      province: pickupProvince,
      country: 'Canada' // Default to Canada, could be enhanced to parse from pickupAddress
    }

    const taxRates = await getTaxRates(pickupAddress)
    const gstAmount = (subtotal * taxRates.gstRate) / 100
    const qstAmount = (subtotal * taxRates.qstRate) / 100
    const hstAmount = (subtotal * taxRates.hstRate) / 100
    const pstAmount = (subtotal * taxRates.pstRate) / 100
    const totalTaxAmount = gstAmount + qstAmount + hstAmount + pstAmount
    const totalAmount = subtotal + totalTaxAmount

    console.log('[InvoiceTaxDebug][createInvoiceForOrder]', {
      orderId,
      orderNumber: order.orderId,
      subtotal,
      provinceSource: provinceDebug.provinceSource,
      rawPickupState: provinceDebug.rawPickupState,
      rawPickupAddress: provinceDebug.rawPickupAddress,
      resolvedProvince: provinceDebug.resolvedProvince || '(empty)',
      taxRates,
      taxAmounts: { gstAmount, qstAmount, hstAmount, pstAmount, totalTaxAmount },
      totalAmount
    })

    // Create line items based on the specific vehicle for this order
    const lineItems = []

    if (vehicleSpecific) {
      lineItems.push({
        description: 'Vehicle Transport Service',
        details: `${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}${vehicleSpecific.type ? ` ${vehicleSpecific.type}` : ''} - ${vehicleSpecific.transportType} Transport${vehicleSpecific.vin ? ` (VIN: ${vehicleSpecific.vin})` : ''}`.trim(),
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    } else {
      lineItems.push({
        description: 'Vehicle Transport Service',
        details: `Transport from ${order.quote.pickupCity}, ${order.quote.pickupState} to ${order.quote.deliveryCity}, ${order.quote.deliveryState}`,
        quantity: 1,
        unit_price: subtotal,
        total_price: subtotal
      })
    }

    console.log(`Creating invoice for order ${order.orderId} with vehicle-specific pricing: $${subtotal}`)

    // Create the invoice
    const invoiceData: CreateInvoiceData = {
      order_id: orderId,
      user_id: order.userId,
      organization_id: order.organizationId || undefined,
      subtotal,
      tax_rate: taxRates.gstRate + taxRates.qstRate + taxRates.hstRate + taxRates.pstRate, // Combined for legacy compatibility
      tax_amount: totalTaxAmount,
      gst_rate: taxRates.gstRate,
      gst_amount: gstAmount,
      qst_rate: taxRates.qstRate,
      qst_amount: qstAmount,
      hst_rate: taxRates.hstRate,
      hst_amount: hstAmount,
      pst_rate: taxRates.pstRate,
      pst_amount: pstAmount,
      total_amount: totalAmount,
      terms: 'Payment is due within 30 days of invoice date. Late payments may incur additional fees. All services are subject to our Terms of Service. Insurance coverage: $100,000 per vehicle.',
      notes: `Invoice automatically generated for completed order ${order.orderId}${vehicleSpecific ? ` - ${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}` : ''}`,
      // Default From address information
      from_company_name: 'Central Fleet Transport',
      from_street_address: '1680 Bd Marie-Victorin',
      from_city: 'Longueuil',
      from_province: 'QC',
      from_postal_code: 'J4G 1A5',
      from_country: 'Canada',
      from_phone: '(514) 556-3597',
      from_email: 'billing@centralfleet.ca',
      from_tax_id: '123456789 RT0001',
      zoho_tax_id: taxRates.zohoTaxId,
      line_items: lineItems
    }

    console.log('Invoice data:', invoiceData);

    return await createInvoice(invoiceData)
  } catch (error) {
    console.error('Error creating invoice for order:', error)
    return null
  }
}

/**
 * After order customer/carrier pricing changes: refresh local invoice amounts and sync Zoho Books
 * when linked. Skips paid/cancelled invoices.
 */
export async function updateInvoicePricingForOrder(orderId: number): Promise<{
  updated: boolean
  invoiceId?: string
  zohoSynced?: boolean
  zohoError?: string
}> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, deletedAt: null },
    include: {
      quote: { include: { vehicles: true } },
      vehicle: true,
      user: true
    }
  })

  if (!order || !order.quote) {
    return { updated: false }
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      orderId,
      deletedAt: null,
      status: { in: ['UNPAID', 'OVERDUE', 'PROCESSING'] }
    },
    orderBy: { createdAt: 'desc' },
    include: { lineItems: true }
  })

  if (!invoice) {
    return { updated: false }
  }

  let subtotal = 0
  const vehicleSpecific = order.vehicle || order.quote.vehicles?.[0]

  if (order.customerPrice) {
    subtotal = Number(order.customerPrice)
  } else if (order.quote.totalPrice && order.quote.vehicles && order.quote.vehicles.length > 0) {
    subtotal = Number(order.quote.totalPrice) / order.quote.vehicles.length
  } else if (order.quote.pricePerVehicle) {
    subtotal = Number(order.quote.pricePerVehicle)
  } else {
    subtotal = Number(invoice.subtotal)
  }

  const provinceDebug = getPickupProvinceDebug(order.quote)
  const pickupProvince = provinceDebug.resolvedProvince
  const pickupAddress = {
    province: pickupProvince,
    country: 'Canada'
  }

  const taxRates = await getTaxRates(pickupAddress)
  const gstAmount = (subtotal * taxRates.gstRate) / 100
  const qstAmount = (subtotal * taxRates.qstRate) / 100
  const hstAmount = (subtotal * taxRates.hstRate) / 100
  const pstAmount = (subtotal * taxRates.pstRate) / 100
  const totalTaxAmount = gstAmount + qstAmount + hstAmount + pstAmount
  const totalAmount = subtotal + totalTaxAmount
  const combinedTaxRate = taxRates.gstRate + taxRates.qstRate + taxRates.hstRate + taxRates.pstRate

  console.log('[InvoiceTaxDebug][updateInvoicePricingForOrder]', {
    orderId,
    orderNumber: order.orderId,
    invoiceId: invoice.invoiceId,
    subtotal,
    provinceSource: provinceDebug.provinceSource,
    rawPickupState: provinceDebug.rawPickupState,
    rawPickupAddress: provinceDebug.rawPickupAddress,
    resolvedProvince: provinceDebug.resolvedProvince || '(empty)',
    taxRates,
    taxAmounts: { gstAmount, qstAmount, hstAmount, pstAmount, totalTaxAmount },
    totalAmount
  })

  const lineDescription = 'Vehicle Transport Service'
  let lineDetails: string
  if (vehicleSpecific) {
    lineDetails =
      `${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}${vehicleSpecific.type ? ` ${vehicleSpecific.type}` : ''} - ${vehicleSpecific.transportType} Transport${vehicleSpecific.vin ? ` (VIN: ${vehicleSpecific.vin})` : ''}`.trim()
  } else {
    lineDetails = `Transport from ${order.quote.pickupCity}, ${order.quote.pickupState} to ${order.quote.deliveryCity}, ${order.quote.deliveryState}`
  }

  await prisma.$transaction(async (tx) => {
    await tx.invoiceLineItem.deleteMany({ where: { invoiceId: invoice.id } })
    await tx.invoiceLineItem.create({
      data: {
        invoiceId: invoice.id,
        description: lineDescription,
        details: lineDetails,
        quantity: 1,
        unitPrice: subtotal,
        totalPrice: subtotal
      }
    })
    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        subtotal,
        taxRate: combinedTaxRate,
        taxAmount: totalTaxAmount,
        gstRate: taxRates.gstRate,
        gstAmount,
        qstRate: taxRates.qstRate,
        qstAmount,
        hstRate: taxRates.hstRate,
        hstAmount,
        pstRate: taxRates.pstRate,
        pstAmount,
        totalAmount
      }
    })
  })

  let zohoSynced = false
  let zohoError: string | undefined

  if (invoice.zohoInvoiceId && order.user.role === 'CUSTOMER' && order.user.zohoContactId) {
    try {
      let zohoLineItemId: string | undefined
      try {
        const zohoInv = await zohoBooksService.getInvoice(invoice.zohoInvoiceId)
        zohoLineItemId = zohoInv.invoice.line_items?.[0]?.line_item_id
      } catch {
        zohoLineItemId = undefined
      }

      const createdItem = await zohoBooksService.createItemFromVehicle({
        vehicle: {
          make: vehicleSpecific?.make,
          model: vehicleSpecific?.model,
          year: vehicleSpecific?.year,
          vin: vehicleSpecific?.vin
        },
        salesRate: subtotal,
        purchaseRate: Number(order.carrierCost || 0),
        description: `Vehicle transport item for order ${order.orderId}`
      })

      const pickupFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_LOCATION_ID
      const dropoffFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_LOCATION_ID
      const invoiceVinFieldId = process.env.ZOHO_INVOICE_CF_VIN_ID || '30379000001873140'
      const invoicePickupCityFieldId = process.env.ZOHO_INVOICE_CF_PICKUP_CITY_ID || '30379000001930620'
      const invoiceDropoffCityFieldId = process.env.ZOHO_INVOICE_CF_DROPOFF_CITY_ID || '30379000001930626'
      const pickupLocation = [
        order.quote.pickupAddress,
        [order.quote.pickupCity, order.quote.pickupState].filter(Boolean).join(', '),
        order.quote.pickupZip
      ]
        .filter(Boolean)
        .join(' | ')
      const dropoffLocation = [
        order.quote.deliveryAddress,
        [order.quote.deliveryCity, order.quote.deliveryState].filter(Boolean).join(', '),
        order.quote.deliveryZip
      ]
        .filter(Boolean)
        .join(' | ')

      const customFields = [
        ...(pickupFieldId ? [{ customfield_id: pickupFieldId, value: pickupLocation || 'N/A' }] : []),
        ...(dropoffFieldId ? [{ customfield_id: dropoffFieldId, value: dropoffLocation || 'N/A' }] : []),
        ...(invoiceVinFieldId ? [{ customfield_id: invoiceVinFieldId, value: vehicleSpecific?.vin || 'N/A' }] : []),
        ...(invoicePickupCityFieldId ? [{ customfield_id: invoicePickupCityFieldId, value: order.quote.pickupCity || 'N/A' }] : []),
        ...(invoiceDropoffCityFieldId ? [{ customfield_id: invoiceDropoffCityFieldId, value: order.quote.deliveryCity || 'N/A' }] : []),
      ]

      await zohoBooksService.updateInvoiceFromInvoice(
        invoice.zohoInvoiceId,
        {
          userId: order.userId,
          invoiceNumber: invoice.invoiceId,
          referenceNumber: order.orderId,
          issueDate: invoice.issueDate,
          subtotal,
          taxAmount: totalTaxAmount,
          totalAmount,
          notes: invoice.notes || undefined,
          terms: invoice.terms || undefined,
          lineItems: [
            {
              description: lineDescription,
              details: lineDetails,
              quantity: 1,
              unitPrice: subtotal,
              totalPrice: subtotal,
              itemId: createdItem.itemId,
              zohoLineItemId
            }
          ],
          customFields: customFields.length ? customFields : undefined
        },
        {
          zohoContactId: order.user.zohoContactId,
          zohoBillingAddressId: order.user.zohoBillingAddressId || undefined
        },
        taxRates.zohoTaxId || process.env.ZOHO_DEFAULT_TAX_ID || '30379000000251047'
      )
      zohoSynced = true
    } catch (e) {
      zohoError = e instanceof Error ? e.message : String(e)
      console.error('[updateInvoicePricingForOrder] Zoho Books update failed:', e)
    }
  }

  try {
    const { syncInvoiceBridgeOnInvoiceChange } = await import(
      '@/lib/services/invoice-webhook-service'
    )
    syncInvoiceBridgeOnInvoiceChange(invoice.id, 'update')
  } catch (webhookError) {
    console.error('Invoice bridge webhook (pricing update) failed:', webhookError)
  }

  return {
    updated: true,
    invoiceId: invoice.invoiceId,
    zohoSynced,
    zohoError
  }
}

// Helper function to transform Prisma invoice to legacy format
function transformInvoice(invoice: any): Invoice {
  return {
    ...invoice,
    invoice_id: invoice.invoiceId,
    order_id: invoice.orderId,
    user_id: invoice.userId,
    status: invoice.status.toLowerCase(),
    issue_date: invoice.issueDate.toISOString(),
    due_date: invoice.dueDate.toISOString(),
    paid_date: invoice.paidDate?.toISOString(),
    subtotal: invoice.subtotal.toNumber(),
    tax_rate: invoice.taxRate.toNumber(),
    tax_amount: invoice.taxAmount.toNumber(),
    gst_rate: invoice.gstRate?.toNumber(),
    gst_amount: invoice.gstAmount?.toNumber(),
    qst_rate: invoice.qstRate?.toNumber(),
    qst_amount: invoice.qstAmount?.toNumber(),
    hst_rate: invoice.hstRate?.toNumber(),
    hst_amount: invoice.hstAmount?.toNumber(),
    pst_rate: invoice.pstRate?.toNumber(),
    pst_amount: invoice.pstAmount?.toNumber(),
    total_amount: invoice.totalAmount.toNumber(),
    payment_method: invoice.paymentMethod,
    payment_reference: invoice.paymentReference,
    created_at: invoice.createdAt.toISOString(),
    updated_at: invoice.updatedAt.toISOString(),
    lineItems: invoice.lineItems?.map(transformInvoiceLineItem),
    order: invoice.order ? {
      ...invoice.order,
      order_id: invoice.order.orderId,
      quote_id: invoice.order.quoteId,
      user_id: invoice.order.userId,
      vehicle_id: invoice.order.vehicleId,
      status: invoice.order.status.toLowerCase(),
      created_at: invoice.order.createdAt.toISOString(),
      updated_at: invoice.order.updatedAt.toISOString(),
      vehicle: invoice.order.vehicle ? {
        ...invoice.order.vehicle,
        condition: invoice.order.vehicle.condition.toLowerCase(),
        transportType: invoice.order.vehicle.transportType.toLowerCase()
      } : undefined
    } : undefined
  }
}

// Section-specific update functions for invoice editing

export async function updateInvoiceDetails(
  id: number,
  updateData: {
    issue_date?: string
    due_date?: string
    subtotal?: number
    tax_rate?: number
    tax_amount?: number
    gst_rate?: number
    gst_amount?: number
    qst_rate?: number
    qst_amount?: number
    hst_rate?: number
    hst_amount?: number
    pst_rate?: number
    pst_amount?: number
    total_amount?: number
    terms?: string
    notes?: string
    from_company_name?: string
    from_street_address?: string
    from_city?: string
    from_province?: string
    from_postal_code?: string
    from_country?: string
    from_phone?: string
    from_email?: string
    from_tax_id?: string
  }
): Promise<Invoice | null> {
  try {
    const data: Prisma.InvoiceUpdateInput = {}

    if (updateData.issue_date) {
      data.issueDate = new Date(updateData.issue_date)
    }
    if (updateData.due_date) {
      data.dueDate = new Date(updateData.due_date)
    }
    if (updateData.subtotal !== undefined) {
      data.subtotal = updateData.subtotal
    }
    if (updateData.tax_rate !== undefined) {
      data.taxRate = updateData.tax_rate
    }
    if (updateData.tax_amount !== undefined) {
      data.taxAmount = updateData.tax_amount
    }
    if (updateData.gst_rate !== undefined) {
      data.gstRate = updateData.gst_rate
    }
    if (updateData.gst_amount !== undefined) {
      data.gstAmount = updateData.gst_amount
    }
    if (updateData.qst_rate !== undefined) {
      data.qstRate = updateData.qst_rate
    }
    if (updateData.qst_amount !== undefined) {
      data.qstAmount = updateData.qst_amount
    }
    if (updateData.hst_rate !== undefined) {
      data.hstRate = updateData.hst_rate
    }
    if (updateData.hst_amount !== undefined) {
      data.hstAmount = updateData.hst_amount
    }
    if (updateData.pst_rate !== undefined) {
      data.pstRate = updateData.pst_rate
    }
    if (updateData.pst_amount !== undefined) {
      data.pstAmount = updateData.pst_amount
    }
    if (updateData.total_amount !== undefined) {
      data.totalAmount = updateData.total_amount
    }
    if (updateData.terms !== undefined) {
      data.terms = updateData.terms
    }
    if (updateData.notes !== undefined) {
      data.notes = updateData.notes
    }
    if (updateData.from_company_name !== undefined) {
      data.fromCompanyName = updateData.from_company_name
    }
    if (updateData.from_street_address !== undefined) {
      data.fromStreetAddress = updateData.from_street_address
    }
    if (updateData.from_city !== undefined) {
      data.fromCity = updateData.from_city
    }
    if (updateData.from_province !== undefined) {
      data.fromProvince = updateData.from_province
    }
    if (updateData.from_postal_code !== undefined) {
      data.fromPostalCode = updateData.from_postal_code
    }
    if (updateData.from_country !== undefined) {
      data.fromCountry = updateData.from_country
    }
    if (updateData.from_phone !== undefined) {
      data.fromPhone = updateData.from_phone
    }
    if (updateData.from_email !== undefined) {
      data.fromEmail = updateData.from_email
    }
    if (updateData.from_tax_id !== undefined) {
      data.fromTaxId = updateData.from_tax_id
    }

    await prisma.invoice.update({
      where: { id },
      data
    })

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(id, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (details update) failed:', webhookError)
    }

    return await getInvoiceById(id)
  } catch (error) {
    console.error('Error updating invoice details:', error)
    return null
  }
}

export async function updateCustomerInfo(
  invoiceId: number,
  customerData: {
    first_name?: string
    last_name?: string
    email?: string
    company?: string
    phone?: string
  }
): Promise<Invoice | null> {
  try {
    // Get invoice to find the associated user
    const invoice = await prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        deletedAt: null
      },
      include: { user: true }
    })

    if (!invoice) {
      console.error('Invoice not found for customer update')
      return null
    }

    // Update user information
    const userData: Prisma.UserUpdateInput = {}

    if (customerData.first_name !== undefined) {
      userData.firstName = customerData.first_name
    }
    if (customerData.last_name !== undefined) {
      userData.lastName = customerData.last_name
    }
    if (customerData.email !== undefined) {
      userData.email = customerData.email
    }
    if (customerData.company !== undefined) {
      userData.company = customerData.company
    }
    if (customerData.phone !== undefined) {
      userData.phone = customerData.phone
    }

    await prisma.user.update({
      where: { id: invoice.userId },
      data: userData
    })

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating customer information:', error)
    return null
  }
}

export async function updateInvoiceLineItems(
  invoiceId: number,
  lineItems: Array<{
    id?: number
    description: string
    details?: string
    quantity: number
    unit_price: number
    total_price: number
  }>
): Promise<Invoice | null> {
  try {
    await prisma.$transaction(async (tx) => {
      // Delete existing line items
      await tx.invoiceLineItem.deleteMany({
        where: { invoiceId }
      })

      // Create new line items
      for (const item of lineItems) {
        await tx.invoiceLineItem.create({
          data: {
            invoiceId,
            description: item.description,
            details: item.details,
            quantity: item.quantity,
            unitPrice: item.unit_price,
            totalPrice: item.total_price
          }
        })
      }
    })

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(invoiceId, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (line items update) failed:', webhookError)
    }

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating invoice line items:', error)
    return null
  }
}

export async function updateInvoiceTermsOnly(
  invoiceId: number,
  terms: string[]
): Promise<Invoice | null> {
  try {
    // Convert array of terms to a single string
    const termsString = terms.join('. ')

    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { terms: termsString }
    })

    try {
      const { syncInvoiceBridgeOnInvoiceChange } = await import(
        '@/lib/services/invoice-webhook-service'
      )
      syncInvoiceBridgeOnInvoiceChange(invoiceId, 'update')
    } catch (webhookError) {
      console.error('Invoice bridge webhook (terms update) failed:', webhookError)
    }

    return await getInvoiceById(invoiceId)
  } catch (error) {
    console.error('Error updating invoice terms:', error)
    return null
  }
}

// Helper function to transform Prisma invoice line item to legacy format
function transformInvoiceLineItem(lineItem: any): InvoiceLineItem {
  return {
    ...lineItem,
    invoice_id: lineItem.invoiceId,
    unit_price: lineItem.unitPrice.toNumber(),
    total_price: lineItem.totalPrice.toNumber(),
    created_at: lineItem.createdAt.toISOString()
  }
}

// ==================== DRAFT INVOICE FUNCTIONS ====================

// Generate unique draft invoice ID
async function generateDraftInvoiceId(): Promise<string> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')

  // Get the highest counter for today (check both regular invoices and draft invoices)
  const [lastInvoice, lastDraftInvoice] = await Promise.all([
    prisma.invoice.findFirst({
      where: {
        invoiceId: {
          startsWith: `INV-${today}`
        }
      },
      orderBy: {
        invoiceId: 'desc'
      }
    }),
    prisma.draftInvoice.findFirst({
      where: {
        draftInvoiceId: {
          startsWith: `INV-${today}`
        }
      },
      orderBy: {
        draftInvoiceId: 'desc'
      }
    })
  ])

  let counter = 1

  // Check both regular and draft invoices to get the highest number
  const lastInvoiceNumber = lastInvoice ? parseInt(lastInvoice.invoiceId.split('-')[2]) : 0
  const lastDraftInvoiceNumber = lastDraftInvoice ? parseInt(lastDraftInvoice.draftInvoiceId.split('-')[2]) : 0

  const maxNumber = Math.max(lastInvoiceNumber, lastDraftInvoiceNumber)
  if (maxNumber > 0) {
    counter = maxNumber + 1
  }

  return `INV-${today}-${counter.toString().padStart(4, '0')}`
}

// Create draft invoice data interface
export interface CreateDraftInvoiceData {
  order_id: number
  user_id: number
  subtotal: number
  tax_rate: number
  tax_amount: number
  gst_rate: number
  gst_amount: number
  qst_rate: number
  qst_amount: number
  hst_rate: number
  hst_amount: number
  pst_rate: number
  pst_amount: number
  total_amount: number
  terms?: string
  notes?: string
  from_company_name?: string
  from_street_address?: string
  from_city?: string
  from_province?: string
  from_postal_code?: string
  from_country?: string
  from_phone?: string
  from_email?: string
  from_tax_id?: string
  line_items: Array<{
    description: string
    details?: string
    quantity: number
    unit_price: number
    total_price: number
  }>
}

// Create draft invoice
export async function createDraftInvoice(data: CreateDraftInvoiceData): Promise<DraftInvoice | null> {
  try {
    console.log('DB: Starting draft invoice creation transaction')

    const result = await prisma.$transaction(async (tx) => {
      // Generate unique draft invoice ID
      console.log('DB: Generating draft invoice ID')
      const draftInvoiceId = await generateDraftInvoiceId()
      console.log('DB: Generated draft invoice ID:', draftInvoiceId)

      // Set dates
      const issueDate = new Date()
      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now

      // Create draft invoice
      console.log('DB: Creating draft invoice with data:', {
        draftInvoiceId,
        orderId: data.order_id,
        userId: data.user_id,
        subtotal: data.subtotal,
        totalAmount: data.total_amount
      })

      const draftInvoice = await tx.draftInvoice.create({
        data: {
          draftInvoiceId,
          orderId: data.order_id,
          userId: data.user_id,
          issueDate,
          dueDate,
          subtotal: data.subtotal,
          taxRate: data.tax_rate,
          taxAmount: data.tax_amount,
          totalAmount: data.total_amount,
          terms: data.terms,
          notes: data.notes,
          gstAmount: data.gst_amount,
          gstRate: data.gst_rate,
          qstAmount: data.qst_amount,
          qstRate: data.qst_rate,
          hstAmount: data.hst_amount,
          hstRate: data.hst_rate,
          pstAmount: data.pst_amount,
          pstRate: data.pst_rate,
          fromCompanyName: data.from_company_name,
          fromStreetAddress: data.from_street_address,
          fromCity: data.from_city,
          fromProvince: data.from_province,
          fromPostalCode: data.from_postal_code,
          fromCountry: data.from_country,
          fromPhone: data.from_phone,
          fromEmail: data.from_email,
          fromTaxId: data.from_tax_id
        }
      })

      console.log('DB: Draft invoice created with ID:', draftInvoice.id)

      // Create line items
      if (data.line_items && data.line_items.length > 0) {
        console.log('DB: Creating draft invoice line items:', data.line_items.length)

        const lineItems = await Promise.all(
          data.line_items.map(item =>
            tx.draftInvoiceLineItem.create({
              data: {
                draftInvoiceId: draftInvoice.id,
                description: item.description,
                details: item.details,
                quantity: item.quantity,
                unitPrice: item.unit_price,
                totalPrice: item.total_price
              }
            })
          )
        )

        console.log('DB: Created draft invoice line items:', lineItems.length)
      }

      return draftInvoice
    })

    console.log('DB: Draft invoice creation transaction completed successfully')
    return await getDraftInvoiceById(result.id)
  } catch (error: any) {
    console.error('Error creating draft invoice:', error)
    return null
  }
}

// Get draft invoice by ID
export async function getDraftInvoiceById(id: number): Promise<DraftInvoice | null> {
  try {
    const draftInvoice = await prisma.draftInvoice.findUnique({
      where: { id },
      include: {
        lineItems: true,
        order: {
          include: {
            quote: {
              include: {
                vehicles: true
              }
            },
            vehicle: true,
            user: true
          }
        },
        user: true
      }
    })

    if (!draftInvoice) {
      return null
    }

    return transformDraftInvoice(draftInvoice)
  } catch (error: any) {
    console.error('Error getting draft invoice by ID:', error)
    return null
  }
}

// Get draft invoice by order ID
export async function getDraftInvoiceByOrderId(orderId: number): Promise<DraftInvoice | null> {
  try {
    const draftInvoice = await prisma.draftInvoice.findFirst({
      where: {
        orderId,
        status: 'draft'
      },
      include: {
        lineItems: true,
        order: {
          include: {
            quote: {
              include: {
                vehicles: true
              }
            },
            vehicle: true,
            user: true
          }
        },
        user: true
      }
    })

    if (!draftInvoice) {
      return null
    }

    return transformDraftInvoice(draftInvoice)
  } catch (error: any) {
    console.error('Error getting draft invoice by order ID:', error)
    return null
  }
}

// Get draft invoice by draft invoice ID
export async function getDraftInvoiceByDraftInvoiceId(draftInvoiceId: string): Promise<DraftInvoice | null> {
  try {
    const draftInvoice = await prisma.draftInvoice.findFirst({
      where: {
        draftInvoiceId,
        status: 'draft'
      },
      include: {
        lineItems: true,
        order: {
          include: {
            quote: {
              include: {
                vehicles: true
              }
            },
            vehicle: true,
            user: true
          }
        },
        user: true
      }
    })

    if (!draftInvoice) {
      return null
    }

    return transformDraftInvoice(draftInvoice)
  } catch (error: any) {
    console.error('Error getting draft invoice by draft invoice ID:', error)
    return null
  }
}

// Helper function to automatically create draft invoice when order is created
export async function createDraftInvoiceForOrder(orderId: number): Promise<DraftInvoice | null> {
  try {
    // Get the order with quote and vehicle information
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
        user: true
      }
    })

    if (!order || !order.quote) {
      console.error('Order or quote not found for draft invoice creation')
      return null
    }

    // Check if draft invoice already exists for this order
    const existingDraftInvoice = await prisma.draftInvoice.findFirst({
      where: {
        orderId,
        status: 'draft'
      }
    })

    if (existingDraftInvoice) {
      console.log('Draft invoice already exists for order:', orderId)
      return await getDraftInvoiceById(existingDraftInvoice.id)
    }

    // Calculate amounts - prioritize order.customerPrice over quote prices
    let subtotal = 0
    const vehicleSpecific = order.vehicle || order.quote.vehicles?.[0]

    if (order.customerPrice) {
      // Use the latest customer price from the order (highest priority)
      subtotal = Number(order.customerPrice)
    } else if (order.quote.totalPrice && order.quote.vehicles.length > 0) {
      // Use quote total price divided by number of vehicles
      subtotal = Number(order.quote.totalPrice) / order.quote.vehicles.length
    } else if (order.quote.pricePerVehicle) {
      // Use quote price per vehicle
      subtotal = Number(order.quote.pricePerVehicle)
    } else {
      console.error('No pricing information available for draft invoice creation')
      return null
    }

    // Get tax rates based on pickup address
    const provinceDebug = getPickupProvinceDebug(order.quote)
    const pickupProvince = provinceDebug.resolvedProvince
    const pickupAddress = {
      province: pickupProvince,
      country: 'Canada'
    }

    const taxRates = await getTaxRates(pickupAddress)

    // Calculate tax amounts
    const gstAmount = (subtotal * taxRates.gstRate) / 100
    const qstAmount = (subtotal * taxRates.qstRate) / 100
    const hstAmount = (subtotal * taxRates.hstRate) / 100
    const pstAmount = (subtotal * taxRates.pstRate) / 100
    const totalTaxAmount = gstAmount + qstAmount + hstAmount + pstAmount
    const totalAmount = subtotal + totalTaxAmount

    console.log('[InvoiceTaxDebug][createDraftInvoiceForOrder]', {
      orderId,
      orderNumber: order.orderId,
      subtotal,
      provinceSource: provinceDebug.provinceSource,
      rawPickupState: provinceDebug.rawPickupState,
      rawPickupAddress: provinceDebug.rawPickupAddress,
      resolvedProvince: provinceDebug.resolvedProvince || '(empty)',
      taxRates,
      taxAmounts: { gstAmount, qstAmount, hstAmount, pstAmount, totalTaxAmount },
      totalAmount
    })

    // Create line items
    const lineItems = [{
      description: `Vehicle Transport - ${vehicleSpecific ? `${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}${vehicleSpecific.type ? ` ${vehicleSpecific.type}` : ''}`.trim() : 'Vehicle'}`,
      details: `Transport from ${order.quote.pickupCity || 'Pickup Location'} to ${order.quote.deliveryCity || 'Delivery Location'}`,
      quantity: 1,
      unit_price: subtotal,
      total_price: subtotal
    }]

    console.log(`Creating draft invoice for order ${order.orderId} with vehicle-specific pricing: $${subtotal}`)

    // Create the draft invoice
    const draftInvoiceData: CreateDraftInvoiceData = {
      order_id: orderId,
      user_id: order.userId,
      subtotal,
      tax_rate: taxRates.gstRate + taxRates.qstRate + taxRates.hstRate + taxRates.pstRate,
      tax_amount: totalTaxAmount,
      gst_rate: taxRates.gstRate,
      gst_amount: gstAmount,
      qst_rate: taxRates.qstRate,
      qst_amount: qstAmount,
      hst_rate: taxRates.hstRate,
      hst_amount: hstAmount,
      pst_rate: taxRates.pstRate,
      pst_amount: pstAmount,
      total_amount: totalAmount,
      terms: 'Payment is due within 30 days of invoice date. Late payments may incur additional fees. All services are subject to our Terms of Service. Insurance coverage: $100,000 per vehicle.',
      notes: `Draft invoice for order ${order.orderId}${vehicleSpecific ? ` - ${vehicleSpecific.year} ${vehicleSpecific.make} ${vehicleSpecific.model}${vehicleSpecific.type ? ` ${vehicleSpecific.type}` : ''}`.trim() : ''}`,
      from_company_name: 'Central Fleet Transport',
      from_street_address: '1680 Bd Marie-Victorin',
      from_city: 'Longueuil',
      from_province: 'QC',
      from_postal_code: 'J4G 1A5',
      from_country: 'Canada',
      from_phone: '(514) 556-3597',
      from_email: 'billing@centralfleet.ca',
      from_tax_id: '123456789 RT0001',
      line_items: lineItems
    }

    console.log('Draft invoice data:', draftInvoiceData);

    return await createDraftInvoice(draftInvoiceData)
  } catch (error: any) {
    console.error('Error creating draft invoice for order:', error)
    return null
  }
}

// Delete draft invoice when order is dispatched
export async function deleteDraftInvoiceForOrder(orderId: number): Promise<boolean> {
  try {
    const result = await prisma.draftInvoice.deleteMany({
      where: {
        orderId,
        status: 'draft'
      }
    })

    console.log(`Deleted ${result.count} draft invoice(s) for order ${orderId}`)
    return true
  } catch (error: any) {
    console.error('Error deleting draft invoice for order:', error)
    return false
  }
}

// Helper function to transform Prisma draft invoice to legacy format
function transformDraftInvoice(draftInvoice: any): DraftInvoice {
  return {
    id: draftInvoice.id,
    draft_invoice_id: draftInvoice.draftInvoiceId,
    order_id: draftInvoice.orderId,
    user_id: draftInvoice.userId,
    status: draftInvoice.status,
    issue_date: draftInvoice.issueDate.toISOString().split('T')[0],
    due_date: draftInvoice.dueDate.toISOString().split('T')[0],
    subtotal: draftInvoice.subtotal.toNumber(),
    tax_rate: draftInvoice.taxRate.toNumber(),
    tax_amount: draftInvoice.taxAmount.toNumber(),
    total_amount: draftInvoice.totalAmount.toNumber(),
    terms: draftInvoice.terms,
    notes: draftInvoice.notes,
    created_at: draftInvoice.createdAt.toISOString(),
    updated_at: draftInvoice.updatedAt.toISOString(),
    gst_amount: draftInvoice.gstAmount?.toNumber(),
    gst_rate: draftInvoice.gstRate?.toNumber(),
    pst_amount: draftInvoice.pstAmount?.toNumber(),
    pst_rate: draftInvoice.pstRate?.toNumber(),
    from_city: draftInvoice.fromCity,
    from_company_name: draftInvoice.fromCompanyName,
    from_country: draftInvoice.fromCountry,
    from_email: draftInvoice.fromEmail,
    from_phone: draftInvoice.fromPhone,
    from_postal_code: draftInvoice.fromPostalCode,
    from_province: draftInvoice.fromProvince,
    from_street_address: draftInvoice.fromStreetAddress,
    from_tax_id: draftInvoice.fromTaxId,
    qst_amount: draftInvoice.qstAmount?.toNumber(),
    qst_rate: draftInvoice.qstRate?.toNumber(),
    hst_amount: draftInvoice.hstAmount?.toNumber(),
    hst_rate: draftInvoice.hstRate?.toNumber(),
    line_items: draftInvoice.lineItems?.map(transformDraftInvoiceLineItem) || [],
    order: draftInvoice.order ? {
      id: draftInvoice.order.id,
      orderId: draftInvoice.order.orderId,
      order_id: draftInvoice.order.orderId,
      user_id: draftInvoice.order.userId,
      quote_id: draftInvoice.order.quoteId,
      vehicleId: draftInvoice.order.vehicleId,
      status: draftInvoice.order.status.toLowerCase(),
      carrier_name: draftInvoice.order.carrierName,
      carrier_contact: draftInvoice.order.carrierContact,
      carrier_phone: draftInvoice.order.carrierPhone,
      carrier_email: draftInvoice.order.carrierEmail,
      tracking_number: draftInvoice.order.trackingNumber,
      estimated_pickup_date: draftInvoice.order.estimatedPickupDate?.toISOString().split('T')[0],
      actual_pickup_date: draftInvoice.order.actualPickupDate?.toISOString().split('T')[0],
      estimated_delivery_date: draftInvoice.order.estimatedDeliveryDate?.toISOString().split('T')[0],
      actual_delivery_date: draftInvoice.order.actualDeliveryDate?.toISOString().split('T')[0],
      created_at: draftInvoice.order.createdAt.toISOString(),
      updated_at: draftInvoice.order.updatedAt.toISOString(),
      customer_price: draftInvoice.order.customerPrice?.toNumber(),
      price_per_vehicle: draftInvoice.order.pricePerVehicle?.toNumber(),
      carrier_cost: draftInvoice.order.carrierCost?.toNumber(),
      carrier_cost_per_vehicle: draftInvoice.order.carrierCostPerVehicle?.toNumber(),
      margin: draftInvoice.order.margin?.toNumber(),
      margin_percentage: draftInvoice.order.marginPercentage?.toNumber(),
      carrier_id: draftInvoice.order.carrierId,
      assigned_carrier_quote_id: draftInvoice.order.assignedCarrierQuoteId,
      carrier_selection_method: draftInvoice.order.carrierSelectionMethod,
      dispatch_instructions: draftInvoice.order.dispatchInstructions,
      quote: draftInvoice.order.quote ? {
        id: draftInvoice.order.quote.id,
        quote_id: draftInvoice.order.quote.quoteId,
        user_id: draftInvoice.order.quote.userId,
        status: draftInvoice.order.quote.status.toLowerCase(),
        pickup_address: draftInvoice.order.quote.pickupAddress,
        pickup_city: draftInvoice.order.quote.pickupCity,
        pickupCity: draftInvoice.order.quote.pickupCity,
        pickup_state: draftInvoice.order.quote.pickupState,
        pickupState: draftInvoice.order.quote.pickupState,
        pickup_zip: draftInvoice.order.quote.pickupZip,
        pickup_date: draftInvoice.order.quote.pickupDate?.toISOString().split('T')[0],
        pickup_contact_name: draftInvoice.order.quote.pickupContactName,
        pickup_contact_phone: draftInvoice.order.quote.pickupContactPhone,
        pickup_contact_email: draftInvoice.order.quote.pickupContactEmail,
        delivery_address: draftInvoice.order.quote.deliveryAddress,
        delivery_city: draftInvoice.order.quote.deliveryCity,
        deliveryCity: draftInvoice.order.quote.deliveryCity,
        delivery_state: draftInvoice.order.quote.deliveryState,
        deliveryState: draftInvoice.order.quote.deliveryState,
        delivery_zip: draftInvoice.order.quote.deliveryZip,
        delivery_date: draftInvoice.order.quote.deliveryDate?.toISOString().split('T')[0],
        delivery_contact_name: draftInvoice.order.quote.deliveryContactName,
        delivery_contact_phone: draftInvoice.order.quote.deliveryContactPhone,
        delivery_contact_email: draftInvoice.order.quote.deliveryContactEmail,
        price_per_vehicle: draftInvoice.order.quote.pricePerVehicle?.toNumber(),
        total_price: draftInvoice.order.quote.totalPrice?.toNumber(),
        valid_until: draftInvoice.order.quote.validUntil?.toISOString().split('T')[0],
        special_instructions: draftInvoice.order.quote.specialInstructions,
        internal_notes: draftInvoice.order.quote.internalNotes,
        requested_at: draftInvoice.order.quote.requestedAt.toISOString(),
        sent_at: draftInvoice.order.quote.sentAt?.toISOString(),
        responded_at: draftInvoice.order.quote.respondedAt?.toISOString(),
        created_at: draftInvoice.order.quote.createdAt.toISOString(),
        updated_at: draftInvoice.order.quote.updatedAt.toISOString(),
        carrier_cost: draftInvoice.order.quote.carrierCost?.toNumber(),
        carrier_cost_per_vehicle: draftInvoice.order.quote.carrierCostPerVehicle?.toNumber(),
        margin: draftInvoice.order.quote.margin?.toNumber(),
        margin_percentage: draftInvoice.order.quote.marginPercentage?.toNumber(),
        profit: draftInvoice.order.quote.profit?.toNumber(),
        selected_carrier_quote_id: draftInvoice.order.quote.selectedCarrierQuoteId,
        delivery_instructions: draftInvoice.order.quote.deliveryInstructions,
        pickup_instructions: draftInvoice.order.quote.pickupInstructions,
        vehicles: draftInvoice.order.quote.vehicles?.map((v: any) => ({
          id: v.id,
          quote_id: v.quoteId,
          vin: v.vin,
          year: v.year,
          make: v.make,
          model: v.model,
          condition: v.condition.toLowerCase(),
          transport_type: v.transportType.toLowerCase(),
          created_at: v.createdAt.toISOString()
        })) || []
      } : undefined,
      vehicle: draftInvoice.order.vehicle ? {
        id: draftInvoice.order.vehicle.id,
        quote_id: draftInvoice.order.vehicle.quoteId,
        vin: draftInvoice.order.vehicle.vin,
        year: draftInvoice.order.vehicle.year,
        make: draftInvoice.order.vehicle.make,
        model: draftInvoice.order.vehicle.model,
        condition: draftInvoice.order.vehicle.condition.toLowerCase(),
        transport_type: draftInvoice.order.vehicle.transportType.toLowerCase(),
        created_at: draftInvoice.order.vehicle.createdAt.toISOString()
      } : undefined,
      user: draftInvoice.order.user || undefined
    } : undefined,
    user: draftInvoice.user || undefined
  }
}

// Helper function to transform Prisma draft invoice line item to legacy format
function transformDraftInvoiceLineItem(lineItem: any): DraftInvoiceLineItem {
  return {
    ...lineItem,
    draft_invoice_id: lineItem.draftInvoiceId,
    unit_price: lineItem.unitPrice.toNumber(),
    total_price: lineItem.totalPrice.toNumber(),
    created_at: lineItem.createdAt.toISOString()
  }
}


