import { prisma } from '@/lib/prisma'
import type { CreateQuoteData } from '@/lib/quotes'
import type { Quote } from '@/lib/quotes'

/** Bridge API: max length for shared quote_id / inquiry_id */
const BRIDGE_ID_MAX_LENGTH = 20

export interface InquiryWebhookVehicle {
  vehicle_type: string
  year: string
  make: string
  model: string
  condition: 'running' | 'non_running'
  transport_type: 'open' | 'enclosed'
  vin?: string
  notes: string | null
}

export interface InquiryWebhookCustomer {
  id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  billing_email?: string
  customer_type?: string
  payment_terms?: string
  address?: string
  city?: string
  province?: string
  postal_code?: string
}

export interface AdminInquiryWebhookPayload {
  auth_token: string
  action: 'create'
  organization_id: string
  customer_id: number
  customer: InquiryWebhookCustomer
  quote_id: string
  inquiry_id: string
  pickup_address?: string
  pickup_city: string
  pickup_province: string
  delivery_address?: string
  delivery_city: string
  delivery_province: string
  preferred_date?: string
  admin_notes?: string
  send_approval_email: boolean
  vehicles: InquiryWebhookVehicle[]
}

export interface CustomerInquiryWebhookPayload {
  auth_token: string
  action: 'create'
  quote_id: string
  inquiry_id: string
  organization_id: string
  customer_id: number
  customer: InquiryWebhookCustomer
  pickup_address?: string
  pickup_city: string
  pickup_province?: string
  delivery_address?: string
  delivery_city: string
  delivery_province?: string
  preferred_date?: string
  send_approval_email: boolean
  vehicles: InquiryWebhookVehicle[]
}

export interface AdminInquiryWebhookParams {
  customerUserId: number
  organizationId?: number
  quote: Quote
  requestData: CreateQuoteData & {
    preferred_date?: string
    admin_notes?: string
    send_approval_email?: boolean
  }
}

export interface CustomerInquiryWebhookParams {
  userId: number
  organizationId?: number
  quote: Quote
  requestData: CreateQuoteData & {
    preferred_date?: string
    send_approval_email?: boolean
  }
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

function getWebhookSecret(envKey: string): string | undefined {
  const raw = process.env[envKey]
  return raw?.trim() || undefined
}

function trimBridgeId(id: string | undefined): string {
  if (!id) return ''
  return id.trim().slice(0, BRIDGE_ID_MAX_LENGTH)
}

/**
 * Bridge: organization_id = customer id (org / account).
 * Falls back to contact user id when no organization row exists.
 */
function resolveBridgeOrganizationId(
  organizationId?: number,
  contactUserId?: number
): string {
  if (organizationId) return String(organizationId)
  if (contactUserId) return String(contactUserId)
  return ''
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

function normalizeCondition(condition: string | undefined): 'running' | 'non_running' {
  const value = (condition || 'running').toLowerCase().replace(/-/g, '_')
  return value === 'non_running' ? 'non_running' : 'running'
}

function normalizeTransportType(transportType: string | undefined): 'open' | 'enclosed' {
  const value = (transportType || 'open').toLowerCase()
  return value === 'enclosed' ? 'enclosed' : 'open'
}

function normalizePaymentTerms(terms: string | null | undefined): string {
  if (!terms?.trim()) return 'net_30'
  const normalized = terms.trim().toLowerCase().replace(/\s+/g, '_')
  if (['upon_delivery', 'net_15', 'net_30', 'net_45'].includes(normalized)) {
    return normalized
  }
  if (normalized === 'net30' || normalized === 'net_30') return 'net_30'
  return normalized
}

function normalizeCustomerType(type: string | null | undefined): string {
  if (!type) return 'other'
  const value = type.toLowerCase()
  if (['dealership', 'individual', 'fleet', 'other'].includes(value)) return value
  return 'other'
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

function mapVehiclesForWebhook(
  vehicles: CreateQuoteData['vehicles'] & Array<{ notes?: string | null }>
): InquiryWebhookVehicle[] {
  return vehicles.map((vehicle) => ({
    vehicle_type: (vehicle.type || 'other').toLowerCase(),
    year: String(vehicle.year),
    make: vehicle.make,
    model: vehicle.model,
    condition: normalizeCondition(vehicle.condition),
    transport_type: normalizeTransportType(vehicle.transport_type),
    notes: (vehicle as { notes?: string | null }).notes ?? null,
    ...(vehicle.vin ? { vin: vehicle.vin } : {}),
  }))
}

function buildInquiryCustomer(
  organizationIdStr: string,
  user: UserWithAddresses | null,
  organizationName: string | undefined,
  requestData: CreateQuoteData,
  contactUserId: number
): InquiryWebhookCustomer {
  if (user) {
    const location = resolveUserAddress(user)
    const contactName =
      user.contactPerson?.trim() || `${user.firstName} ${user.lastName}`.trim()

    return {
      id: organizationIdStr,
      company_name: organizationName || user.company?.trim() || requestData.dealer_name || '',
      contact_name: contactName,
      contact_email: user.email,
      contact_phone: user.phone || undefined,
      customer_type: normalizeCustomerType(user.customerType),
      payment_terms: normalizePaymentTerms(user.paymentTerms),
      address: location.address || undefined,
      city: location.city || undefined,
      province: location.province || undefined,
      postal_code: location.postal_code || undefined,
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
      `User ${contactUserId}`,
    contact_email:
      requestData.pickup_contact_email ||
      requestData.delivery_contact_email ||
      '',
    contact_phone:
      requestData.pickup_contact_phone ||
      requestData.delivery_contact_phone ||
      undefined,
    customer_type: 'other',
    payment_terms: 'net_30',
    address: requestData.pickup_address,
    city: requestData.pickup_city,
    province: requestData.pickup_state,
    postal_code: requestData.pickup_zip,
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

async function loadCustomerForWebhook(
  customerUserId: number
): Promise<UserWithAddresses | null> {
  return prisma.user.findUnique({
    where: { id: customerUserId, deletedAt: null },
    include: {
      addresses: {
        orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
      },
    },
  })
}

function extractQuoteId(quote: Quote): string {
  return (
    (quote as { quote_id?: string }).quote_id ||
    (quote as { quoteId?: string }).quoteId ||
    ''
  )
}

export async function buildAdminInquiryWebhookPayload(
  params: AdminInquiryWebhookParams,
  authToken: string
): Promise<AdminInquiryWebhookPayload> {
  const { customerUserId, organizationId, quote, requestData } = params
  const extended = requestData as AdminInquiryWebhookParams['requestData']

  const rawQuoteId = extractQuoteId(quote)
  const bridgeQuoteId = trimBridgeId(rawQuoteId)

  const organizationIdStr = resolveBridgeOrganizationId(organizationId, customerUserId)
  const organizationName = await loadOrganizationName(organizationId)
  const user = await loadCustomerForWebhook(customerUserId)
  const customer = buildInquiryCustomer(
    organizationIdStr,
    user,
    organizationName,
    requestData,
    customerUserId
  )

  const preferredDate =
    formatPreferredDate(extended.preferred_date) ||
    formatPreferredDate(extended.pickup_date) ||
    formatPreferredDate(
      (quote as { pickup_date?: string })?.pickup_date ||
        (quote as { pickupDate?: Date | string })?.pickupDate
    )

  const adminNotes =
    extended.admin_notes || extended.special_instructions || undefined

  return {
    auth_token: authToken,
    action: 'create',
    organization_id: organizationIdStr,
    customer_id: customerUserId,
    customer,
    quote_id: bridgeQuoteId,
    inquiry_id: bridgeQuoteId,
    pickup_address: requestData.pickup_address,
    pickup_city: requestData.pickup_city,
    pickup_province: requestData.pickup_state,
    delivery_address: requestData.delivery_address,
    delivery_city: requestData.delivery_city,
    delivery_province: requestData.delivery_state,
    preferred_date: preferredDate,
    admin_notes: adminNotes,
    send_approval_email: extended.send_approval_email !== false,
    vehicles: mapVehiclesForWebhook(requestData.vehicles),
  }
}

export async function buildCustomerInquiryWebhookPayload(
  params: CustomerInquiryWebhookParams,
  authToken: string
): Promise<CustomerInquiryWebhookPayload> {
  const { userId, organizationId, requestData, quote } = params
  const extended = requestData as CustomerInquiryWebhookParams['requestData']

  const rawQuoteId = extractQuoteId(quote)
  const bridgeQuoteId = trimBridgeId(rawQuoteId)

  const organizationIdStr = resolveBridgeOrganizationId(organizationId, userId)
  const organizationName = await loadOrganizationName(organizationId)
  const user = await loadCustomerForWebhook(userId)
  const customer = buildInquiryCustomer(
    organizationIdStr,
    user,
    organizationName,
    requestData,
    userId
  )

  const preferredDate =
    formatPreferredDate(extended.preferred_date) ||
    formatPreferredDate(extended.pickup_date) ||
    formatPreferredDate(
      (quote as { pickup_date?: string })?.pickup_date ||
        (quote as { pickupDate?: Date | string })?.pickupDate
    )

  return {
    auth_token: authToken,
    action: 'create',
    quote_id: bridgeQuoteId,
    inquiry_id: bridgeQuoteId,
    organization_id: organizationIdStr,
    customer_id: userId,
    customer,
    pickup_address: requestData.pickup_address,
    pickup_city: requestData.pickup_city,
    pickup_province: requestData.pickup_state,
    delivery_address: requestData.delivery_address,
    delivery_city: requestData.delivery_city,
    delivery_province: requestData.delivery_state,
    preferred_date: preferredDate,
    send_approval_email: extended.send_approval_email !== false,
    vehicles: mapVehiclesForWebhook(requestData.vehicles),
  }
}

export type BridgeInquiryStatus =
  | 'new'
  | 'shopping'
  | 'quoted'
  | 'accepted'
  | 'declined'
  | 'converted'

export interface AdminInquiryBridgeUpdateVehicle {
  vehicle_type?: string
  year?: string
  make?: string
  model?: string
  vin?: string
  condition?: 'running' | 'non_running'
  transport_type?: 'open' | 'enclosed'
  customer_price?: number
  carrier_cost?: number
  notes?: string | null
}

export interface AdminInquiryBridgeUpdatePayload {
  auth_token: string
  action: 'update'
  quote_id: string
  inquiry_id: string
  organization_id: string
  customer_id: number
  target_status?: BridgeInquiryStatus | string
  status?: BridgeInquiryStatus | string
  quote_status?: BridgeInquiryStatus | string
  originCity?: string
  destinationCity?: string
  pickup_city?: string
  pickup_province?: string
  pickup_address?: string
  delivery_city?: string
  delivery_province?: string
  delivery_address?: string
  preferred_date?: string
  admin_notes?: string
  total_quoted_price?: number
  total_carrier_cost?: number
  customer_price?: number
  carrier_cost?: number
  is_cancelled?: boolean
  vehicles?: AdminInquiryBridgeUpdateVehicle[]
}

export interface AdminInquiryBridgeConvertPayload {
  auth_token: string
  action: 'convert'
  quote_id: string
  inquiry_id: string
  organization_id: string
  customer_id: number
  accept_before_convert?: boolean
  order_ids: string[]
  carrier_id?: string
}

export interface AdminInquiryBridgeDeletePayload {
  auth_token: string
  action: 'delete'
  quote_id: string
  inquiry_id: string
  organization_id: string
  customer_id: number
}

type InquiryWebhookJsonPayload =
  | AdminInquiryWebhookPayload
  | CustomerInquiryWebhookPayload
  | AdminInquiryBridgeUpdatePayload
  | AdminInquiryBridgeConvertPayload
  | AdminInquiryBridgeDeletePayload

type QuoteBridgeContext = {
  id: number
  quoteId: string
  userId: number
  organizationId: number | null
  status: string
  pickupCity: string | null
  pickupState: string | null
  pickupAddress: string
  deliveryCity: string | null
  deliveryState: string | null
  deliveryAddress: string
  pickupDate: Date | null
  dealerName: string | null
  pickupContactName: string | null
  pickupContactEmail: string | null
  pickupContactPhone: string | null
  deliveryContactName: string | null
  deliveryContactEmail: string | null
  deliveryContactPhone: string | null
  pricePerVehicle: unknown
  totalPrice: unknown
  carrierCost: unknown
  carrierCostPerVehicle: unknown
  internalNotes: string | null
  specialInstructions: string | null
  selectedCarrierQuoteId: string | null
  vehicles: Array<{
    vin: string | null
    year: number
    make: string
    model: string
    type: string
    condition: string
    transportType: string
  }>
  orders: Array<{ orderId: string }>
  assignedCarrier: { carrierId: string; carrierAmount: unknown } | null
}

type BridgeQuotePricing = {
  totalQuotedPrice?: number
  totalCarrierCost?: number
  customerPrice?: number
  carrierCost?: number
}

export function mapQuoteStatusToBridgeTarget(status: string): BridgeInquiryStatus | string {
  const normalized = status.toLowerCase().replace(/^quote_/, '')
  const mapping: Record<string, BridgeInquiryStatus> = {
    requested: 'new',
    new: 'new',
    sent: 'quoted',
    quoted: 'quoted',
    sourcing_rates: 'shopping',
    shopping: 'shopping',
    ready_for_review: 'quoted',
    carrier_assigned: 'quoted',
    accepted: 'accepted',
    rejected: 'declined',
    declined: 'declined',
    cancelled: 'declined',
    converted: 'converted',
  }
  return mapping[normalized] || normalized
}

async function resolveCarrierCostForQuote(quote: {
  id: number
  carrierCost: unknown
  carrierCostPerVehicle: unknown
  totalPrice: unknown
  profit: unknown
  margin: unknown
  selectedCarrierQuoteId: string | null
  vehicles: Array<unknown>
}): Promise<{
  totalCarrierCost?: number
  carrierPerVehicle?: number
  carrierId?: string
}> {
  const vehicleCount = quote.vehicles.length || 1
  let totalCarrierCost = decimalToNumber(quote.carrierCost)
  let carrierPerVehicle = decimalToNumber(quote.carrierCostPerVehicle)

  if (totalCarrierCost != null && totalCarrierCost > 0) {
    if (carrierPerVehicle == null) {
      carrierPerVehicle =
        vehicleCount > 1
          ? Math.round(totalCarrierCost / vehicleCount)
          : totalCarrierCost
    }
    return { totalCarrierCost, carrierPerVehicle }
  }

  const totalPrice = decimalToNumber(quote.totalPrice)
  const profit = decimalToNumber(quote.profit) ?? decimalToNumber(quote.margin)
  if (totalPrice != null && profit != null && profit >= 0) {
    totalCarrierCost = Math.round((totalPrice - profit) * 100) / 100
    if (totalCarrierCost > 0) {
      carrierPerVehicle =
        vehicleCount > 1
          ? Math.round(totalCarrierCost / vehicleCount)
          : totalCarrierCost
      return { totalCarrierCost, carrierPerVehicle }
    }
  }

  let carrierQuote = await prisma.carrierQuote.findFirst({
    where: {
      quoteId: quote.id,
      assignedToQuote: true,
      assignmentPriority: 1,
    },
    select: { carrierId: true, carrierAmount: true },
  })

  if (!carrierQuote && quote.selectedCarrierQuoteId) {
    carrierQuote = await prisma.carrierQuote.findFirst({
      where: { id: quote.selectedCarrierQuoteId },
      select: { carrierId: true, carrierAmount: true },
    })
  }

  if (!carrierQuote) {
    carrierQuote = await prisma.carrierQuote.findFirst({
      where: { quoteId: quote.id, selectedForCustomer: true },
      select: { carrierId: true, carrierAmount: true },
    })
  }

  if (!carrierQuote) {
    carrierQuote = await prisma.carrierQuote.findFirst({
      where: {
        quoteId: quote.id,
        OR: [
          { status: 'RECEIVED' },
          { status: 'SELECTED' },
          { status: 'APPROVED' },
          { status: 'UNDER_REVIEW' },
        ],
      },
      orderBy: { carrierAmount: 'asc' },
      select: { carrierId: true, carrierAmount: true },
    })
  }

  if (!carrierQuote) {
    carrierQuote = await prisma.carrierQuote.findFirst({
      where: { quoteId: quote.id },
      orderBy: { carrierAmount: 'asc' },
      select: { carrierId: true, carrierAmount: true },
    })
  }

  if (!carrierQuote) {
    const ordersWithCarrierCost = await prisma.order.findMany({
      where: { quoteId: quote.id, carrierCost: { not: null } },
      select: { carrierCost: true },
    })
    if (ordersWithCarrierCost.length > 0) {
      totalCarrierCost = ordersWithCarrierCost.reduce(
        (sum, order) => sum + (decimalToNumber(order.carrierCost) || 0),
        0
      )
      if (totalCarrierCost > 0) {
        carrierPerVehicle =
          vehicleCount > 1
            ? Math.round(totalCarrierCost / vehicleCount)
            : totalCarrierCost
        return { totalCarrierCost, carrierPerVehicle }
      }
    }
    return {}
  }

  totalCarrierCost = decimalToNumber(carrierQuote.carrierAmount)
  if (totalCarrierCost == null) return {}

  carrierPerVehicle =
    vehicleCount > 1
      ? Math.round(totalCarrierCost / vehicleCount)
      : totalCarrierCost

  return {
    totalCarrierCost,
    carrierPerVehicle,
    carrierId: carrierQuote.carrierId,
  }
}

async function loadQuoteBridgeContext(quoteId: number): Promise<QuoteBridgeContext | null> {
  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, deletedAt: null },
    include: {
      vehicles: true,
      orders: { select: { orderId: true } },
    },
  })
  if (!quote) return null

  const resolvedCarrier = await resolveCarrierCostForQuote(quote)

  return {
    id: quote.id,
    quoteId: quote.quoteId,
    userId: quote.userId,
    organizationId: quote.organizationId,
    status: String(quote.status),
    pickupCity: quote.pickupCity,
    pickupState: quote.pickupState,
    pickupAddress: quote.pickupAddress,
    deliveryCity: quote.deliveryCity,
    deliveryState: quote.deliveryState,
    deliveryAddress: quote.deliveryAddress,
    pickupDate: quote.pickupDate,
    dealerName: quote.dealerName,
    pickupContactName: quote.pickupContactName,
    pickupContactEmail: quote.pickupContactEmail,
    pickupContactPhone: quote.pickupContactPhone,
    deliveryContactName: quote.deliveryContactName,
    deliveryContactEmail: quote.deliveryContactEmail,
    deliveryContactPhone: quote.deliveryContactPhone,
    pricePerVehicle: quote.pricePerVehicle,
    totalPrice: quote.totalPrice,
    carrierCost: resolvedCarrier.totalCarrierCost ?? quote.carrierCost,
    carrierCostPerVehicle:
      resolvedCarrier.carrierPerVehicle ?? quote.carrierCostPerVehicle,
    internalNotes: quote.internalNotes,
    specialInstructions: quote.specialInstructions,
    selectedCarrierQuoteId: quote.selectedCarrierQuoteId,
    vehicles: quote.vehicles,
    orders: quote.orders,
    assignedCarrier: resolvedCarrier.carrierId
      ? {
          carrierId: resolvedCarrier.carrierId,
          carrierAmount: resolvedCarrier.totalCarrierCost,
        }
      : null,
  }
}

function decimalToNumber(value: unknown): number | undefined {
  if (value == null) return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function resolveBridgeQuotePricing(ctx: QuoteBridgeContext): BridgeQuotePricing {
  const vehicleCount = ctx.vehicles.length || 1
  const totalQuotedPrice = decimalToNumber(ctx.totalPrice)
  const pricePerVehicle = decimalToNumber(ctx.pricePerVehicle)

  let totalCarrierCost = decimalToNumber(ctx.carrierCost)
  let carrierPerVehicle = decimalToNumber(ctx.carrierCostPerVehicle)

  if (carrierPerVehicle == null && totalCarrierCost != null && vehicleCount > 0) {
    carrierPerVehicle =
      vehicleCount > 1
        ? Math.round(totalCarrierCost / vehicleCount)
        : totalCarrierCost
  }

  const customerPrice =
    pricePerVehicle ??
    (totalQuotedPrice != null && vehicleCount === 1
      ? totalQuotedPrice
      : totalQuotedPrice != null
        ? totalQuotedPrice / vehicleCount
        : undefined)

  const carrierCost =
    carrierPerVehicle ??
    (totalCarrierCost != null && vehicleCount === 1
      ? totalCarrierCost
      : totalCarrierCost != null
        ? totalCarrierCost / vehicleCount
        : undefined)

  return {
    totalQuotedPrice,
    totalCarrierCost,
    customerPrice,
    carrierCost,
  }
}

function buildBridgeUpdateVehicles(ctx: QuoteBridgeContext): AdminInquiryBridgeUpdateVehicle[] {
  const pricing = resolveBridgeQuotePricing(ctx)

  return ctx.vehicles.map((vehicle) => ({
    vehicle_type: (vehicle.type || 'other').toLowerCase(),
    year: String(vehicle.year),
    make: vehicle.make,
    model: vehicle.model,
    ...(vehicle.vin ? { vin: vehicle.vin } : {}),
    condition: normalizeCondition(vehicle.condition.toLowerCase()),
    transport_type: normalizeTransportType(vehicle.transportType.toLowerCase()),
    ...(pricing.customerPrice != null ? { customer_price: pricing.customerPrice } : {}),
    ...(pricing.carrierCost != null ? { carrier_cost: pricing.carrierCost } : {}),
    notes: null,
  }))
}

export async function buildAdminInquiryBridgeUpdatePayload(
  quoteId: number,
  authToken: string,
  overrides?: Partial<AdminInquiryBridgeUpdatePayload>
): Promise<AdminInquiryBridgeUpdatePayload | null> {
  const ctx = await loadQuoteBridgeContext(quoteId)
  if (!ctx) return null

  const bridgeQuoteId = trimBridgeId(ctx.quoteId)
  const organizationIdStr = resolveBridgeOrganizationId(
    ctx.organizationId ?? undefined,
    ctx.userId
  )
  const bridgeStatus = mapQuoteStatusToBridgeTarget(ctx.status)
  const pricing = resolveBridgeQuotePricing(ctx)

  const base: AdminInquiryBridgeUpdatePayload = {
    auth_token: authToken,
    action: 'update',
    quote_id: bridgeQuoteId,
    inquiry_id: bridgeQuoteId,
    organization_id: organizationIdStr,
    customer_id: ctx.userId,
    target_status: bridgeStatus,
    status: bridgeStatus,
    quote_status: bridgeStatus,
    originCity: ctx.pickupCity || undefined,
    destinationCity: ctx.deliveryCity || undefined,
    pickup_city: ctx.pickupCity || undefined,
    pickup_province: ctx.pickupState || undefined,
    pickup_address: ctx.pickupAddress,
    delivery_city: ctx.deliveryCity || undefined,
    delivery_province: ctx.deliveryState || undefined,
    delivery_address: ctx.deliveryAddress,
    preferred_date: formatPreferredDate(ctx.pickupDate),
    admin_notes: ctx.internalNotes || ctx.specialInstructions || undefined,
    total_quoted_price: pricing.totalQuotedPrice,
    total_carrier_cost: pricing.totalCarrierCost,
    customer_price: pricing.customerPrice,
    carrier_cost: pricing.carrierCost,
    is_cancelled:
      ctx.status.toLowerCase() === 'cancelled' ||
      ctx.status.toLowerCase() === 'rejected',
    vehicles: buildBridgeUpdateVehicles(ctx),
  }

  return { ...base, ...overrides }
}

export async function buildAdminInquiryBridgeConvertPayload(
  quoteId: number,
  authToken: string,
  options?: { accept_before_convert?: boolean; order_ids?: string[] }
): Promise<AdminInquiryBridgeConvertPayload | null> {
  const ctx = await loadQuoteBridgeContext(quoteId)
  if (!ctx) return null

  const bridgeQuoteId = trimBridgeId(ctx.quoteId)
  const organizationIdStr = resolveBridgeOrganizationId(
    ctx.organizationId ?? undefined,
    ctx.userId
  )
  const orderIds =
    options?.order_ids?.map((id) => trimBridgeId(id)).filter(Boolean) ||
    ctx.orders.map((o) => trimBridgeId(o.orderId)).filter(Boolean)

  return {
    auth_token: authToken,
    action: 'convert',
    quote_id: bridgeQuoteId,
    inquiry_id: bridgeQuoteId,
    organization_id: organizationIdStr,
    customer_id: ctx.userId,
    accept_before_convert: options?.accept_before_convert ?? true,
    order_ids: orderIds,
    ...(ctx.assignedCarrier?.carrierId
      ? { carrier_id: ctx.assignedCarrier.carrierId }
      : {}),
  }
}

async function sendAdminBridgeAction(
  payload:
    | AdminInquiryBridgeUpdatePayload
    | AdminInquiryBridgeConvertPayload
    | AdminInquiryBridgeDeletePayload
): Promise<string | null> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
  if (!secret) {
    console.warn(
      '[INQUIRY WEBHOOK] INQUIRY_WEBHOOK_ADMIN_SECRET is not set; skipping admin bridge action'
    )
    return null
  }

  const label =
    payload.action === 'convert'
      ? `Admin bridge convert (${payload.action})`
      : payload.action === 'delete'
        ? `Admin bridge delete (${payload.action})`
        : `Admin bridge update (${payload.action})`

  return postInquiryWebhook(getAdminWebhookUrl(), payload, secret, label)
}

function stripVehicleIdentityFields(
  vehicle: Record<string, unknown>
): Record<string, unknown> {
  const {
    id: _id,
    vehicle_id: _vehicleId,
    vehicleId: _vehicleIdCamel,
    ...vehicleWithoutIds
  } = vehicle
  return vehicleWithoutIds
}

function stripVehicleIdsFromPayload(
  payload: InquiryWebhookJsonPayload
): InquiryWebhookJsonPayload {
  if (!('vehicles' in payload) || !Array.isArray(payload.vehicles)) {
    return payload
  }
  return {
    ...payload,
    vehicles: payload.vehicles.map((vehicle) =>
      stripVehicleIdentityFields(vehicle as Record<string, unknown>)
    ),
  } as InquiryWebhookJsonPayload
}

async function runAdminBridgeUpdate(quoteId: number): Promise<void> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
  if (!secret) return

  const payload = await buildAdminInquiryBridgeUpdatePayload(quoteId, secret)
  if (!payload) {
    console.warn(`[INQUIRY WEBHOOK] Quote ${quoteId} not found for bridge update`)
    return
  }
  await sendAdminBridgeAction(payload)
}

async function runAdminBridgeConvert(quoteId: number): Promise<void> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
  if (!secret) return

  const payload = await buildAdminInquiryBridgeConvertPayload(quoteId, secret)
  if (!payload) {
    console.warn(`[INQUIRY WEBHOOK] Quote ${quoteId} not found for bridge convert`)
    return
  }
  await sendAdminBridgeAction(payload)
}

/**
 * Sync quote changes to inquiry bridge (status, pricing, lane, vehicles).
 * Fire-and-forget — never throws.
 */
export function syncInquiryBridgeOnQuoteUpdate(quoteId: number): void {
  setImmediate(() => {
    void runAdminBridgeUpdate(quoteId)
  })
}

/**
 * Sync quote → order conversion to inquiry bridge.
 * Fire-and-forget — never throws.
 */
export function syncInquiryBridgeOnQuoteConvert(quoteId: number): void {
  setImmediate(() => {
    void runAdminBridgeConvert(quoteId)
  })
}

async function loadQuoteDeleteContext(quoteId: number) {
  return prisma.quote.findFirst({
    where: { id: quoteId },
    select: {
      quoteId: true,
      userId: true,
      organizationId: true,
    },
  })
}

export async function buildAdminInquiryBridgeDeletePayload(
  quoteId: number,
  authToken: string
): Promise<AdminInquiryBridgeDeletePayload | null> {
  const quote = await loadQuoteDeleteContext(quoteId)
  if (!quote) return null

  const bridgeQuoteId = trimBridgeId(quote.quoteId)
  if (!bridgeQuoteId) return null

  return {
    auth_token: authToken,
    action: 'delete',
    quote_id: bridgeQuoteId,
    inquiry_id: bridgeQuoteId,
    organization_id: resolveBridgeOrganizationId(
      quote.organizationId ?? undefined,
      quote.userId
    ),
    customer_id: quote.userId,
  }
}

async function runAdminBridgeDelete(quoteId: number): Promise<void> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
  if (!secret) return

  const payload = await buildAdminInquiryBridgeDeletePayload(quoteId, secret)
  if (!payload) {
    console.warn(`[INQUIRY WEBHOOK] Quote ${quoteId} not found for bridge delete`)
    return
  }
  await sendAdminBridgeAction(payload)
}

/**
 * Sync quote deletion to inquiry bridge.
 * Fire-and-forget — never throws.
 */
export function syncInquiryBridgeOnQuoteDelete(quoteId: number): void {
  setImmediate(() => {
    void runAdminBridgeDelete(quoteId)
  })
}

async function postInquiryWebhook(
  url: string,
  payload: InquiryWebhookJsonPayload,
  secret: string,
  label: string
): Promise<string | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  const quoteId =
    'quote_id' in payload ? payload.quote_id : 'unknown'

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(stripVehicleIdsFromPayload(payload)),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[INQUIRY WEBHOOK] ${label} failed (${response.status}) for quote ${quoteId}:`,
        body || response.statusText
      )
      return body || response.statusText
    }

    console.log(`[INQUIRY WEBHOOK] ${label} sent for quote ${quoteId}`)
    return null
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[INQUIRY WEBHOOK] ${label} error for quote ${quoteId}:`,
      message
    )
    return message
  } finally {
    clearTimeout(timeout)
  }
}

async function sendAdminInquiryWebhook(params: AdminInquiryWebhookParams): Promise<void> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
  if (!secret) {
    console.warn(
      '[INQUIRY WEBHOOK] INQUIRY_WEBHOOK_ADMIN_SECRET is not set; skipping admin inquiry webhook'
    )
    return
  }

  const payload = await buildAdminInquiryWebhookPayload(params, secret)
  await postInquiryWebhook(getAdminWebhookUrl(), payload, secret, 'Admin inquiry webhook')
}

async function sendCustomerInquiryWebhook(
  params: CustomerInquiryWebhookParams
): Promise<void> {
  const secret = getWebhookSecret('INQUIRY_WEBHOOK_CUSTOMER_SECRET')
  if (!secret) {
    console.warn(
      '[INQUIRY WEBHOOK] INQUIRY_WEBHOOK_CUSTOMER_SECRET is not set; skipping customer inquiry webhook'
    )
    return
  }

  const payload = await buildCustomerInquiryWebhookPayload(params, secret)
  await postInquiryWebhook(
    getCustomerWebhookUrl(),
    payload,
    secret,
    'Customer inquiry webhook'
  )
}

/** Fire-and-forget: never throws; does not block the caller. */
export function notifyAdminInquiryWebhook(params: AdminInquiryWebhookParams): void {
  setImmediate(() => {
    void sendAdminInquiryWebhook(params)
  })
}

/** Fire-and-forget: never throws; does not block the caller. */
export function notifyCustomerInquiryWebhook(params: CustomerInquiryWebhookParams): void {
  setImmediate(() => {
    void sendCustomerInquiryWebhook(params)
  })
}

export interface InquiryBridgeSyncResult {
  ok: boolean
  error?: string
  action?: 'create' | 'update'
}

function mapContextVehiclesForCreate(
  vehicles: QuoteBridgeContext['vehicles']
): CreateQuoteData['vehicles'] {
  return vehicles.map((vehicle) => ({
    vin: vehicle.vin || undefined,
    year: vehicle.year,
    make: vehicle.make,
    model: vehicle.model,
    type: vehicle.type,
    condition:
      normalizeCondition(vehicle.condition) === 'non_running' ? 'non-running' : 'running',
    transport_type: normalizeTransportType(vehicle.transportType),
  }))
}

function buildCreateQuoteDataFromContext(ctx: QuoteBridgeContext): CreateQuoteData & {
  preferred_date?: string
  admin_notes?: string
  send_approval_email?: boolean
} {
  return {
    user_id: ctx.userId,
    organization_id: ctx.organizationId ?? undefined,
    dealer_name: ctx.dealerName || undefined,
    pickup_address: ctx.pickupAddress,
    pickup_city: ctx.pickupCity || '',
    pickup_state: ctx.pickupState || '',
    pickup_zip: '',
    pickup_date: formatPreferredDate(ctx.pickupDate),
    pickup_contact_name: ctx.pickupContactName || undefined,
    pickup_contact_email: ctx.pickupContactEmail || undefined,
    pickup_contact_phone: ctx.pickupContactPhone || undefined,
    delivery_address: ctx.deliveryAddress,
    delivery_city: ctx.deliveryCity || '',
    delivery_state: ctx.deliveryState || '',
    delivery_zip: '',
    delivery_contact_name: ctx.deliveryContactName || undefined,
    delivery_contact_email: ctx.deliveryContactEmail || undefined,
    delivery_contact_phone: ctx.deliveryContactPhone || undefined,
    special_instructions: ctx.specialInstructions || undefined,
    preferred_date: formatPreferredDate(ctx.pickupDate),
    admin_notes: ctx.internalNotes || ctx.specialInstructions || undefined,
    send_approval_email: false,
    vehicles: mapContextVehiclesForCreate(ctx.vehicles),
  }
}

async function buildAdminInquiryCreatePayloadFromQuote(
  quoteId: number,
  authToken: string
): Promise<AdminInquiryWebhookPayload | null> {
  const ctx = await loadQuoteBridgeContext(quoteId)
  if (!ctx) return null

  return buildAdminInquiryWebhookPayload(
    {
      customerUserId: ctx.userId,
      organizationId: ctx.organizationId ?? undefined,
      quote: { quoteId: ctx.quoteId, quote_id: ctx.quoteId } as Quote,
      requestData: buildCreateQuoteDataFromContext(ctx),
    },
    authToken
  )
}

async function buildCustomerInquiryCreatePayloadFromQuote(
  quoteId: number,
  authToken: string
): Promise<CustomerInquiryWebhookPayload | null> {
  const ctx = await loadQuoteBridgeContext(quoteId)
  if (!ctx) return null

  return buildCustomerInquiryWebhookPayload(
    {
      userId: ctx.userId,
      organizationId: ctx.organizationId ?? undefined,
      quote: { quoteId: ctx.quoteId, quote_id: ctx.quoteId } as Quote,
      requestData: buildCreateQuoteDataFromContext(ctx),
    },
    authToken
  )
}

/**
 * Awaited create (then update) sync to the new app.
 * Use this when automation failed and an admin retries from the quote page.
 * Never throws.
 */
export async function syncInquiryBridgeNow(
  quoteId: number
): Promise<InquiryBridgeSyncResult> {
  try {
    const quoteExists = await loadQuoteBridgeContext(quoteId)
    if (!quoteExists) {
      return { ok: false, error: 'Quote not found.' }
    }

    const adminSecret = getWebhookSecret('INQUIRY_WEBHOOK_ADMIN_SECRET')
    const customerSecret = getWebhookSecret('INQUIRY_WEBHOOK_CUSTOMER_SECRET')

    if (!adminSecret && !customerSecret) {
      return {
        ok: false,
        error:
          'INQUIRY_WEBHOOK_ADMIN_SECRET / INQUIRY_WEBHOOK_CUSTOMER_SECRET is not set.',
      }
    }

    let lastError: string | undefined

    if (adminSecret) {
      const createPayload = await buildAdminInquiryCreatePayloadFromQuote(
        quoteId,
        adminSecret
      )
      if (createPayload) {
        const createError = await postInquiryWebhook(
          getAdminWebhookUrl(),
          createPayload,
          adminSecret,
          'Admin inquiry webhook (manual create)'
        )
        if (!createError) {
          const updatePayload = await buildAdminInquiryBridgeUpdatePayload(
            quoteId,
            adminSecret
          )
          if (updatePayload) {
            await sendAdminBridgeAction(updatePayload)
          }
          return { ok: true, action: 'create' }
        }
        lastError = createError
      } else {
        lastError = 'Could not build an admin inquiry payload for this quote.'
      }
    }

    if (customerSecret) {
      const customerPayload = await buildCustomerInquiryCreatePayloadFromQuote(
        quoteId,
        customerSecret
      )
      if (customerPayload) {
        const customerError = await postInquiryWebhook(
          getCustomerWebhookUrl(),
          customerPayload,
          customerSecret,
          'Customer inquiry webhook (manual create)'
        )
        if (!customerError) {
          if (adminSecret) {
            const updatePayload = await buildAdminInquiryBridgeUpdatePayload(
              quoteId,
              adminSecret
            )
            if (updatePayload) {
              await sendAdminBridgeAction(updatePayload)
            }
          }
          return { ok: true, action: 'create' }
        }
        lastError = customerError
      } else if (!lastError) {
        lastError = 'Could not build a customer inquiry payload for this quote.'
      }
    }

    if (adminSecret) {
      const updatePayload = await buildAdminInquiryBridgeUpdatePayload(
        quoteId,
        adminSecret
      )
      if (updatePayload) {
        const updateError = await sendAdminBridgeAction(updatePayload)
        if (!updateError) {
          return { ok: true, action: 'update' }
        }
        lastError = updateError
      }
    }

    return {
      ok: false,
      error: lastError || 'Failed to sync quote to the new app.',
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[INQUIRY WEBHOOK] syncInquiryBridgeNow error:', message)
    return { ok: false, error: message }
  }
}
