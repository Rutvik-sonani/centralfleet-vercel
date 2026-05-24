import { prisma } from '@/lib/prisma'
import type { CreateQuoteData } from '@/lib/quotes'
import type { Quote } from '@/lib/quotes'

export interface AdminInquiryWebhookCustomer {
  id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone: string
  customer_type: string
  payment_terms: string
  address: string
  city: string
  province: string
  postal_code: string
}

export interface AdminInquiryWebhookVehicle {
  vehicle_type: string
  year: string
  make: string
  model: string
  condition: 'running' | 'non-running'
  transport_type: 'open' | 'enclosed'
  vin?: string
}

export interface AdminInquiryWebhookPayload {
  auth_token: string
  customer_id: string
  organization_id?: number
  customer: AdminInquiryWebhookCustomer
  pickup_address?: string
  pickup_city: string
  pickup_province: string
  pickup_contact_name?: string
  pickup_contact_phone?: string
  delivery_address?: string
  delivery_city: string
  delivery_province: string
  delivery_contact_name?: string
  delivery_contact_phone?: string
  dealer_name?: string
  quote_id?: string
  vehicles: AdminInquiryWebhookVehicle[]
  source: 'central-fleet-admin'
}

export interface AdminInquiryWebhookParams {
  customerUserId: number
  organizationId?: number
  quote: Quote
  requestData: CreateQuoteData
}

export interface CustomerInquiryWebhookCustomer {
  id: string
  company_name: string
  contact_name: string
  contact_email: string
}

export interface CustomerInquiryWebhookPayload {
  auth_token: string
  organization_id: string
  customer: CustomerInquiryWebhookCustomer
  pickup_city: string
  pickup_province: string
  pickup_address?: string
  delivery_city: string
  delivery_province: string
  delivery_address?: string
  preferred_date?: string
  send_approval_email: boolean
  vehicles: AdminInquiryWebhookVehicle[]
}

export interface CustomerInquiryWebhookParams {
  userId: number
  organizationId?: number
  requestData: CreateQuoteData & {
    preferred_date?: string
    send_approval_email?: boolean
  }
  quote?: Quote
}

type UserWithAddresses = {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string | null
  company: string
  contactPerson: string | null
  customerType: string | null
  paymentTerms: string | null
  address: string | null
  billingAddress: unknown
  addresses?: Array<{
    address: string
    isMain: boolean
    placeDetails: unknown
  }>
}

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037').replace(/\/$/, '')
}

function getAdminWebhookUrl(): string {
  const explicit = process.env.INQUIRY_WEBHOOK_URL?.trim()
  if (explicit) return explicit
  return `${getWebhookBaseUrl()}/api/webhook/inquiries/admin`
}

function getCustomerWebhookUrl(): string {
  const explicit = process.env.INQUIRY_WEBHOOK_CUSTOMER_URL?.trim()
  if (explicit) return explicit
  return `${getWebhookBaseUrl()}/api/webhook/inquiries/customer`
}

function formatPreferredDate(value: string | Date | null | undefined): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10)
    }
    return undefined
  }
  return date.toISOString().slice(0, 10)
}

function formatOrganizationId(organizationId?: number, fallbackUserId?: number): string {
  if (organizationId) return String(organizationId)
  if (fallbackUserId) return String(fallbackUserId)
  return ''
}

function mapVehiclesForWebhook(
  vehicles: CreateQuoteData['vehicles']
): AdminInquiryWebhookVehicle[] {
  return vehicles.map((vehicle) => ({
    vehicle_type: (vehicle.type || '').toLowerCase(),
    year: String(vehicle.year),
    make: vehicle.make,
    model: vehicle.model,
    condition: normalizeCondition(vehicle.condition),
    transport_type: normalizeTransportType(vehicle.transport_type),
    ...(vehicle.vin ? { vin: vehicle.vin } : {}),
  }))
}

function normalizeCondition(
  condition: string | undefined
): 'running' | 'non-running' {
  const value = (condition || 'running').toLowerCase().replace(/_/g, '-')
  return value === 'non-running' ? 'non-running' : 'running'
}

function normalizeTransportType(
  transportType: string | undefined
): 'open' | 'enclosed' {
  const value = (transportType || 'open').toLowerCase()
  return value === 'enclosed' ? 'enclosed' : 'open'
}

function normalizePaymentTerms(terms: string | null | undefined): string {
  if (!terms?.trim()) return 'net_30'
  return terms.trim().toLowerCase().replace(/\s+/g, '_')
}

function normalizeCustomerType(type: string | null | undefined): string {
  if (!type) return 'individual'
  return type.toLowerCase()
}

function resolveUserAddress(user: UserWithAddresses): {
  address: string
  city: string
  province: string
  postal_code: string
} {
  const addresses = user.addresses || []
  if (addresses.length > 0) {
    const mainAddress = addresses.find((a) => a.isMain) || addresses[0]
    const place = mainAddress.placeDetails as Record<string, string> | null
    return {
      address: mainAddress.address || user.address || '',
      city: place?.city || '',
      province: place?.province || '',
      postal_code: place?.postalCode || '',
    }
  }

  const billing = user.billingAddress as Record<string, string> | null
  if (billing) {
    return {
      address: billing.address || user.address || '',
      city: billing.city || '',
      province: billing.province || '',
      postal_code: billing.postalCode || '',
    }
  }

  return {
    address: user.address || '',
    city: '',
    province: '',
    postal_code: '',
  }
}

function buildCustomerFromUser(
  user: UserWithAddresses,
  organizationName?: string
): AdminInquiryWebhookCustomer {
  const location = resolveUserAddress(user)
  const contactName =
    user.contactPerson?.trim() || `${user.firstName} ${user.lastName}`.trim()

  return {
    id: String(user.id),
    company_name: user.company?.trim() || organizationName || '',
    contact_name: contactName,
    contact_email: user.email,
    contact_phone: user.phone || '',
    customer_type: normalizeCustomerType(user.customerType),
    payment_terms: normalizePaymentTerms(user.paymentTerms),
    address: location.address,
    city: location.city,
    province: location.province,
    postal_code: location.postal_code,
  }
}

function buildFallbackCustomer(
  customerUserId: number,
  requestData: CreateQuoteData,
  organizationName?: string
): AdminInquiryWebhookCustomer {
  const contactName =
    requestData.pickup_contact_name ||
    requestData.delivery_contact_name ||
    'Unknown'

  return {
    id: String(customerUserId),
    company_name:
      requestData.dealer_name ||
      organizationName ||
      requestData.pickup_city ||
      '',
    contact_name: contactName,
    contact_email:
      requestData.pickup_contact_email ||
      requestData.delivery_contact_email ||
      '',
    contact_phone:
      requestData.pickup_contact_phone ||
      requestData.delivery_contact_phone ||
      '',
    customer_type: 'individual',
    payment_terms: 'net_30',
    address: requestData.pickup_address || '',
    city: requestData.pickup_city || '',
    province: requestData.pickup_state || '',
    postal_code: requestData.pickup_zip || '',
  }
}

async function loadOrganizationName(organizationId?: number): Promise<string | undefined> {
  if (!organizationId) return undefined
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  })
  return org?.name
}

async function loadOrganizationWithPrimaryUser(organizationId: number) {
  return prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      primaryUser: {
        include: {
          addresses: {
            orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
          },
        },
      },
    },
  })
}

function buildCustomerPortalCustomer(
  organizationIdStr: string,
  user: UserWithAddresses | null,
  organizationName: string | undefined,
  requestData: CreateQuoteData
): CustomerInquiryWebhookCustomer {
  if (user) {
    const contactName =
      user.contactPerson?.trim() || `${user.firstName} ${user.lastName}`.trim()

    return {
      id: organizationIdStr,
      company_name:
        organizationName ||
        user.company?.trim() ||
        requestData.dealer_name ||
        '',
      contact_name: contactName,
      contact_email: user.email,
    }
  }

  return {
    id: organizationIdStr,
    company_name:
      organizationName ||
      requestData.dealer_name ||
      requestData.pickup_city ||
      '',
    contact_name:
      requestData.pickup_contact_name ||
      requestData.delivery_contact_name ||
      '',
    contact_email:
      requestData.pickup_contact_email ||
      requestData.delivery_contact_email ||
      '',
  }
}

async function loadCustomerForWebhook(
  customerUserId: number
): Promise<UserWithAddresses | null> {
  const user = await prisma.user.findUnique({
    where: { id: customerUserId, deletedAt: null },
    include: {
      addresses: {
        orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
      },
    },
  })
  return user
}

export async function buildAdminInquiryWebhookPayload(
  params: AdminInquiryWebhookParams,
  authToken: string
): Promise<AdminInquiryWebhookPayload> {
  const { customerUserId, organizationId, quote, requestData } = params
  const quoteId =
    (quote as { quote_id?: string }).quote_id ||
    (quote as { quoteId?: string }).quoteId

  const organizationName = await loadOrganizationName(organizationId)
  const user = await loadCustomerForWebhook(customerUserId)
  const customer = user
    ? buildCustomerFromUser(user, organizationName)
    : buildFallbackCustomer(customerUserId, requestData, organizationName)

  return {
    auth_token: authToken,
    customer_id: String(customerUserId),
    organization_id: organizationId,
    customer,
    pickup_address: requestData.pickup_address,
    pickup_city: requestData.pickup_city,
    pickup_province: requestData.pickup_state,
    pickup_contact_name: requestData.pickup_contact_name,
    pickup_contact_phone: requestData.pickup_contact_phone,
    delivery_address: requestData.delivery_address,
    delivery_city: requestData.delivery_city,
    delivery_province: requestData.delivery_state,
    delivery_contact_name: requestData.delivery_contact_name,
    delivery_contact_phone: requestData.delivery_contact_phone,
    dealer_name: requestData.dealer_name,
    quote_id: quoteId,
    vehicles: mapVehiclesForWebhook(requestData.vehicles),
    source: 'central-fleet-admin',
  }
}

export async function buildCustomerInquiryWebhookPayload(
  params: CustomerInquiryWebhookParams,
  authToken: string
): Promise<CustomerInquiryWebhookPayload> {
  const { userId, organizationId, requestData, quote } = params
  const extendedRequest = requestData as CreateQuoteData & {
    preferred_date?: string
    send_approval_email?: boolean
  }

  const organizationIdStr = formatOrganizationId(organizationId, userId)
  const organizationName = organizationId
    ? (await loadOrganizationWithPrimaryUser(organizationId))?.name
    : undefined

  const user = await loadCustomerForWebhook(userId)
  const customer = buildCustomerPortalCustomer(
    organizationIdStr,
    user,
    organizationName,
    requestData
  )

  const preferredDate =
    formatPreferredDate(extendedRequest.preferred_date) ||
    formatPreferredDate(extendedRequest.pickup_date) ||
    formatPreferredDate(
      (quote as { pickup_date?: string })?.pickup_date ||
        (quote as { pickupDate?: Date | string })?.pickupDate
    )

  return {
    auth_token: authToken,
    organization_id: organizationIdStr,
    customer,
    pickup_address: requestData.pickup_address,
    pickup_city: requestData.pickup_city,
    pickup_province: requestData.pickup_state,
    delivery_address: requestData.delivery_address,
    delivery_city: requestData.delivery_city,
    delivery_province: requestData.delivery_state,
    preferred_date: preferredDate,
    send_approval_email: extendedRequest.send_approval_email !== false,
    vehicles: mapVehiclesForWebhook(requestData.vehicles),
  }
}

async function sendAdminInquiryWebhook(
  params: AdminInquiryWebhookParams
): Promise<void> {
  const secret = process.env.INQUIRY_WEBHOOK_ADMIN_SECRET?.trim()
  if (!secret) {
    console.warn(
      '[INQUIRY WEBHOOK] INQUIRY_WEBHOOK_ADMIN_SECRET is not set; skipping admin inquiry webhook'
    )
    return
  }

  const url = getAdminWebhookUrl()
  const payload = await buildAdminInquiryWebhookPayload(params, secret)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[INQUIRY WEBHOOK] Request failed (${response.status}) for quote ${payload.quote_id || 'unknown'}:`,
        body || response.statusText
      )
      return
    }

    console.log(
      `[INQUIRY WEBHOOK] Admin inquiry webhook sent for quote ${payload.quote_id || 'unknown'}`
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[INQUIRY WEBHOOK] Failed to send admin inquiry webhook for quote ${payload.quote_id || 'unknown'}:`,
      message
    )
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Fire-and-forget: never throws; does not block the caller.
 */
export function notifyAdminInquiryWebhook(params: AdminInquiryWebhookParams): void {
  setImmediate(() => {
    void sendAdminInquiryWebhook(params)
  })
}

async function sendCustomerInquiryWebhook(
  params: CustomerInquiryWebhookParams
): Promise<void> {
  const secret = process.env.INQUIRY_WEBHOOK_CUSTOMER_SECRET?.trim()
  if (!secret) {
    console.warn(
      '[INQUIRY WEBHOOK] INQUIRY_WEBHOOK_CUSTOMER_SECRET is not set; skipping customer inquiry webhook'
    )
    return
  }

  const url = getCustomerWebhookUrl()
  const payload = await buildCustomerInquiryWebhookPayload(params, secret)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[INQUIRY WEBHOOK] Customer webhook failed (${response.status}) for org ${payload.organization_id}:`,
        body || response.statusText
      )
      return
    }

    console.log(
      `[INQUIRY WEBHOOK] Customer inquiry webhook sent for org ${payload.organization_id}`
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[INQUIRY WEBHOOK] Failed to send customer inquiry webhook for org ${payload.organization_id}:`,
      message
    )
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Fire-and-forget: never throws; does not block the caller.
 */
export function notifyCustomerInquiryWebhook(
  params: CustomerInquiryWebhookParams
): void {
  setImmediate(() => {
    void sendCustomerInquiryWebhook(params)
  })
}
