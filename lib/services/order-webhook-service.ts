import { prisma } from '@/lib/prisma'

const ORDER_BRIDGE_ID_MAX_LENGTH = 30
const CARRIER_BRIDGE_ID_MAX_LENGTH = 20

export type BridgeOrderTargetStatus =
  | 'dispatched'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'on_hold'
  | 'invoiced'
  | 'carrier_paid'

export interface OrderWebhookCustomer {
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  billing_email?: string
  address?: string
  city?: string
  province?: string
  postal_code?: string
}

export interface OrderWebhookCarrier {
  id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  address?: string
  city?: string
  province?: string
  postal_code?: string
}

export interface OrderWebhookContact {
  name: string
  email: string
  phone?: string
}

export interface OrderWebhookUpdatePayload {
  auth_token: string
  action: 'update'
  order_id: string
  inquiry_id?: string
  quote_id?: string
  organization_id: string
  customer_id: number
  customer?: OrderWebhookCustomer
  contact?: OrderWebhookContact
  carrier_id?: string
  carrier?: OrderWebhookCarrier
  target_status?: BridgeOrderTargetStatus | string
  status?: string
  customer_price?: number
  carrier_cost?: number
  pickup_city?: string
  delivery_city?: string
  originCity?: string
  destinationCity?: string
  pickup_date?: string
  delivery_date?: string
  dispatch_date?: string
  estimated_pickup_date?: string
  estimated_delivery_date?: string
  invoice_id?: string
  invoice_date?: string
  payment_date?: string
  reason?: string
}

export interface OrderWebhookDeletePayload {
  auth_token: string
  action: 'delete'
  order_id: string
  inquiry_id?: string
  quote_id?: string
  organization_id: string
  customer_id: number
}

type OrderWebhookJsonPayload = OrderWebhookUpdatePayload | OrderWebhookDeletePayload

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037').replace(
    /\/$/,
    ''
  )
}

function getOrderWebhookUrl(): string {
  const explicit = process.env.ORDER_WEBHOOK_URL?.trim()
  if (explicit) return explicit
  return `${getWebhookBaseUrl()}/api/webhook/orders/admin`
}

function getWebhookSecret(): string | undefined {
  return process.env.ORDER_WEBHOOK_ADMIN_SECRET?.trim() || undefined
}

function trimOrderId(id: string | undefined): string {
  if (!id) return ''
  return id.trim().slice(0, ORDER_BRIDGE_ID_MAX_LENGTH)
}

function trimCarrierId(id: string | undefined): string {
  if (!id) return ''
  return id.trim().slice(0, CARRIER_BRIDGE_ID_MAX_LENGTH)
}

function trimInquiryId(id: string | undefined): string {
  if (!id) return ''
  return id.trim().slice(0, 20)
}

function decimalToNumber(value: unknown): number | undefined {
  if (value == null) return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function formatDateOnly(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

function resolveOrganizationIdString(
  organizationId: number | null | undefined,
  userId: number
): string {
  if (organizationId) return String(organizationId)
  return String(userId)
}

/** Central Fleet order status → bridge target_status */
export function mapOrderStatusToBridgeTarget(
  status: string,
  options?: { invoiced?: boolean; carrierPaid?: boolean }
): BridgeOrderTargetStatus | string | undefined {
  if (options?.carrierPaid) return 'carrier_paid'
  if (options?.invoiced) return 'invoiced'

  const normalized = status.toLowerCase()
  const mapping: Record<string, BridgeOrderTargetStatus> = {
    confirmed: 'dispatched',
    in_transit: 'in_transit',
    delivered: 'delivered',
    cancelled: 'cancelled',
  }
  return mapping[normalized]
}

async function loadOrderBridgeContext(orderId: number) {
  return prisma.order.findFirst({
    where: { id: orderId, deletedAt: null },
    include: {
      user: {
        include: {
          addresses: {
            orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
          },
        },
      },
      quote: true,
      Carrier: true,
      invoices: {
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  })
}

function buildCustomerFromOrder(order: NonNullable<Awaited<ReturnType<typeof loadOrderBridgeContext>>>) {
  const user = order.user
  const contactName =
    user.contactPerson?.trim() || `${user.firstName} ${user.lastName}`.trim()

  const addresses = user.addresses || []
  const mainAddress = addresses.find((a) => a.isMain) || addresses[0]
  const place = mainAddress?.placeDetails as Record<string, string> | null
  const billing = user.billingAddress as Record<string, string> | null

  return {
    company_name: user.company?.trim() || order.quote?.dealerName || '',
    contact_name: contactName,
    contact_email: user.email,
    contact_phone: user.phone || order.carrierPhone || undefined,
    address:
      mainAddress?.address ||
      billing?.address ||
      user.address ||
      order.quote?.pickupAddress ||
      undefined,
    city: place?.city || billing?.city || order.quote?.pickupCity || undefined,
    province:
      place?.province || billing?.province || order.quote?.pickupState || undefined,
    postal_code: place?.postalCode || billing?.postalCode || undefined,
  } satisfies OrderWebhookCustomer
}

function buildCarrierFromOrder(
  order: NonNullable<Awaited<ReturnType<typeof loadOrderBridgeContext>>>
): OrderWebhookCarrier | undefined {
  const carrier = order.Carrier
  if (carrier) {
    return {
      id: trimCarrierId(carrier.id),
      company_name: carrier.name,
      contact_name: carrier.contactName,
      contact_email: carrier.contactEmail,
      contact_phone: carrier.contactPhone || undefined,
      address: carrier.streetAddress || undefined,
      city: carrier.city || undefined,
      province: carrier.province || undefined,
      postal_code: carrier.postalCode || undefined,
    }
  }

  if (order.carrierName || order.carrierEmail) {
    return {
      id: trimCarrierId(order.carrierId || order.carrierName || 'manual'),
      company_name: order.carrierName || 'Carrier',
      contact_name: order.carrierContact || order.carrierName || 'Carrier Contact',
      contact_email: order.carrierEmail || '',
      contact_phone: order.carrierPhone || undefined,
    }
  }

  return undefined
}

export async function buildOrderWebhookUpdatePayload(
  orderId: number,
  authToken: string,
  overrides?: Partial<OrderWebhookUpdatePayload> & {
    invoiced?: boolean
    carrierPaid?: boolean
  }
): Promise<OrderWebhookUpdatePayload | null> {
  const order = await loadOrderBridgeContext(orderId)
  if (!order) return null

  const bridgeOrderId = trimOrderId(order.orderId)
  const bridgeQuoteId = trimInquiryId(order.quote?.quoteId)
  const organizationIdStr = resolveOrganizationIdString(
    order.organizationId,
    order.userId
  )
  const customer = buildCustomerFromOrder(order)
  const carrier = buildCarrierFromOrder(order)
  const targetStatus = mapOrderStatusToBridgeTarget(String(order.status), {
    invoiced: overrides?.invoiced,
    carrierPaid: overrides?.carrierPaid,
  })

  const customerPrice =
    decimalToNumber(order.customerPrice) ??
    decimalToNumber(order.pricePerVehicle)
  const carrierCost =
    decimalToNumber(order.carrierCost) ??
    decimalToNumber(order.carrierCostPerVehicle)

  const latestInvoice = order.invoices[0]

  const base: OrderWebhookUpdatePayload = {
    auth_token: authToken,
    action: 'update',
    order_id: bridgeOrderId,
    inquiry_id: bridgeQuoteId || undefined,
    quote_id: bridgeQuoteId || undefined,
    organization_id: organizationIdStr,
    customer_id: order.userId,
    customer,
    contact: {
      name: customer.contact_name,
      email: customer.contact_email,
      phone: customer.contact_phone,
    },
    ...(carrier
      ? {
          carrier_id: carrier.id,
          carrier,
        }
      : order.carrierId
        ? { carrier_id: trimCarrierId(order.carrierId) }
        : {}),
    target_status: targetStatus,
    status: String(order.status).toLowerCase(),
    customer_price: customerPrice,
    carrier_cost: carrierCost,
    pickup_city: order.quote?.pickupCity || undefined,
    delivery_city: order.quote?.deliveryCity || undefined,
    originCity: order.quote?.pickupCity || undefined,
    destinationCity: order.quote?.deliveryCity || undefined,
    pickup_date:
      formatDateOnly(order.actualPickupDate) ||
      formatDateOnly(order.estimatedPickupDate),
    delivery_date:
      formatDateOnly(order.actualDeliveryDate) ||
      formatDateOnly(order.estimatedDeliveryDate),
    dispatch_date:
      String(order.status).toLowerCase() === 'confirmed'
        ? formatDateOnly(order.updatedAt)
        : undefined,
    estimated_pickup_date: formatDateOnly(order.estimatedPickupDate),
    estimated_delivery_date: formatDateOnly(order.estimatedDeliveryDate),
    ...(latestInvoice
      ? {
          invoice_id: trimOrderId(latestInvoice.invoiceId),
          invoice_date: formatDateOnly(latestInvoice.createdAt),
        }
      : {}),
  }

  const { invoiced: _i, carrierPaid: _p, ...restOverrides } = overrides || {}
  return { ...base, ...restOverrides }
}

async function postOrderWebhook(
  payload: OrderWebhookJsonPayload,
  label: string
): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) {
    console.warn(
      '[ORDER WEBHOOK] ORDER_WEBHOOK_ADMIN_SECRET is not set; skipping order webhook'
    )
    return
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(getOrderWebhookUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[ORDER WEBHOOK] ${label} failed (${response.status}) for order ${payload.order_id}:`,
        body || response.statusText
      )
      return
    }

    console.log(`[ORDER WEBHOOK] ${label} sent for order ${payload.order_id}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[ORDER WEBHOOK] ${label} error for order ${payload.order_id}:`,
      message
    )
  } finally {
    clearTimeout(timeout)
  }
}

async function runOrderBridgeUpdate(
  orderId: number,
  overrides?: Partial<OrderWebhookUpdatePayload> & {
    invoiced?: boolean
    carrierPaid?: boolean
  }
): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) return

  const payload = await buildOrderWebhookUpdatePayload(orderId, secret, overrides)
  if (!payload) {
    console.warn(`[ORDER WEBHOOK] Order ${orderId} not found for bridge update`)
    return
  }

  await postOrderWebhook(payload, 'Order bridge update')
}

/**
 * Fire-and-forget: sync order lifecycle to bridge API.
 * Never throws; does not block the caller.
 */
export function syncOrderBridgeOnOrderUpdate(
  orderId: number,
  overrides?: Partial<OrderWebhookUpdatePayload> & {
    invoiced?: boolean
    carrierPaid?: boolean
  }
): void {
  setImmediate(() => {
    void runOrderBridgeUpdate(orderId, overrides)
  })
}

async function loadOrderDeleteContext(orderId: number) {
  return prisma.order.findFirst({
    where: { id: orderId },
    select: {
      orderId: true,
      userId: true,
      organizationId: true,
      quote: {
        select: { quoteId: true },
      },
    },
  })
}

export async function buildOrderWebhookDeletePayload(
  orderId: number,
  authToken: string
): Promise<OrderWebhookDeletePayload | null> {
  const order = await loadOrderDeleteContext(orderId)
  if (!order) return null

  const bridgeOrderId = trimOrderId(order.orderId)
  if (!bridgeOrderId) return null

  const bridgeQuoteId = trimInquiryId(order.quote?.quoteId)

  return {
    auth_token: authToken,
    action: 'delete',
    order_id: bridgeOrderId,
    inquiry_id: bridgeQuoteId || undefined,
    quote_id: bridgeQuoteId || undefined,
    organization_id: resolveOrganizationIdString(
      order.organizationId,
      order.userId
    ),
    customer_id: order.userId,
  }
}

async function runOrderBridgeDelete(orderId: number): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) return

  const payload = await buildOrderWebhookDeletePayload(orderId, secret)
  if (!payload) {
    console.warn(`[ORDER WEBHOOK] Order ${orderId} not found for bridge delete`)
    return
  }

  await postOrderWebhook(payload, 'Order bridge delete')
}

/**
 * Fire-and-forget: sync order deletion to bridge API.
 * Never throws; does not block the caller.
 */
export function syncOrderBridgeOnOrderDelete(orderId: number): void {
  setImmediate(() => {
    void runOrderBridgeDelete(orderId)
  })
}
