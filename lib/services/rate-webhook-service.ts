import { prisma } from '@/lib/prisma'

export type RateWebhookAction = 'create' | 'update'

export interface RateWebhookPricingItem {
  vehicle_type: string
  carrier_rate: number
  customer_rate: number
}

export interface RateWebhookCarrier {
  carrier_id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  is_default?: boolean
  pricing: RateWebhookPricingItem[]
}

export interface RateWebhookPayload {
  auth_token: string
  action: RateWebhookAction
  pickup_city: string
  pickup_province: string
  delivery_city: string
  delivery_province: string
  carriers: RateWebhookCarrier[]
}

export interface RatePricingOverride {
  vehicleType?: string | null
  carrierRate?: number
  customerRate?: number
}

export interface RateBridgeLaneInput {
  /** Triggering carrier — used for pricing overlays and default fallback. */
  carrierId?: string
  /** When set, only live carrier quotes on this quote are sent (not the full lane history). */
  quoteId?: number
  pickupCity: string
  pickupProvince: string
  deliveryCity: string
  deliveryProvince: string
  action?: RateWebhookAction
  /** Overlay rates for the current quote (applied to `carrierId` only). */
  pricingOverrides?: RatePricingOverride[]
  currentVehicleType?: string | null
  currentCarrierRate?: number
  currentCustomerRate?: number
}

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037').replace(
    /\/$/,
    ''
  )
}

function getRatesWebhookUrl(): string {
  const explicit = process.env.RATES_WEBHOOK_URL?.trim()
  const url = explicit || `${getWebhookBaseUrl()}/api/webhook/rates/admin`
  // Node fetch can fail on localhost (::1) while the bridge listens on 127.0.0.1
  return url.replace('://localhost', '://127.0.0.1')
}

function getWebhookSecret(): string | undefined {
  return (
    process.env.RATES_WEBHOOK_ADMIN_SECRET?.trim() ||
    process.env.ORDER_WEBHOOK_ADMIN_SECRET?.trim() ||
    undefined
  )
}

function decimalToNumber(value: unknown): number {
  if (value == null) return 0
  const num = Number(value)
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0
}

function normalizeVehicleType(value?: string | null): string {
  return (value || '').trim().toLowerCase() || 'other'
}

function parseCityState(location: string): { city: string; state: string } {
  const trimmed = (location || '').trim()
  const commaIdx = trimmed.lastIndexOf(',')
  if (commaIdx === -1) {
    return { city: trimmed, state: '' }
  }
  return {
    city: trimmed.slice(0, commaIdx).trim(),
    state: trimmed.slice(commaIdx + 1).trim(),
  }
}

export function laneFromQuote(quote: {
  pickupCity?: string | null
  pickupState?: string | null
  pickupAddress?: string | null
  deliveryCity?: string | null
  deliveryState?: string | null
  deliveryAddress?: string | null
}): {
  pickupCity: string
  pickupProvince: string
  deliveryCity: string
  deliveryProvince: string
} {
  const fallbackFrom = parseCityState(quote.pickupAddress || '')
  const fallbackTo = parseCityState(quote.deliveryAddress || '')
  return {
    pickupCity: (quote.pickupCity || fallbackFrom.city || '').trim(),
    pickupProvince: (quote.pickupState || fallbackFrom.state || '').trim(),
    deliveryCity: (quote.deliveryCity || fallbackTo.city || '').trim(),
    deliveryProvince: (quote.deliveryState || fallbackTo.state || '').trim(),
  }
}

function mergeOverrides(
  input: RateBridgeLaneInput
): Map<string, { carrierRate?: number; customerRate?: number; label: string }> {
  const map = new Map<
    string,
    { carrierRate?: number; customerRate?: number; label: string }
  >()

  const apply = (
    vehicleType: string | null | undefined,
    carrierRate?: number,
    customerRate?: number
  ) => {
    const label = (vehicleType || '').trim() || 'other'
    const key = normalizeVehicleType(label)
    const existing = map.get(key) || { label: key }
    if (carrierRate != null && Number.isFinite(carrierRate)) {
      existing.carrierRate = decimalToNumber(carrierRate)
    }
    if (customerRate != null && Number.isFinite(customerRate)) {
      existing.customerRate = decimalToNumber(customerRate)
    }
    if (!existing.label) existing.label = key
    map.set(key, existing)
  }

  for (const item of input.pricingOverrides || []) {
    apply(item.vehicleType, item.carrierRate, item.customerRate)
  }

  apply(input.currentVehicleType, input.currentCarrierRate, input.currentCustomerRate)

  return map
}

type CarrierContactRow = {
  id: string
  name: string
  contactName: string
  contactEmail: string
  contactPhone: string
  preferred: boolean
  contacts: Array<{
    name: string
    email: string
    phone: string | null
    mobile: string | null
  }>
}

function toCarrierPayload(
  carrier: CarrierContactRow,
  pricing: RateWebhookPricingItem[],
  isDefault: boolean
): RateWebhookCarrier {
  const primaryContact = carrier.contacts[0]
  const phone = (
    primaryContact?.phone ||
    primaryContact?.mobile ||
    carrier.contactPhone ||
    ''
  ).trim()
  return {
    carrier_id: carrier.id,
    company_name: (carrier.name || '').trim(),
    contact_name: (primaryContact?.name || carrier.contactName || '').trim(),
    contact_email: (primaryContact?.email || carrier.contactEmail || '').trim(),
    contact_phone: phone || undefined,
    is_default: isDefault || undefined,
    pricing,
  }
}

function buildPricingForCarrier(params: {
  rates: Array<{ vehicleType: string | null; totalRate: unknown }>
  customerRates: Map<string, number>
  overrides?: Map<string, { carrierRate?: number; customerRate?: number; label: string }>
}): RateWebhookPricingItem[] {
  const pricingByType = new Map<string, RateWebhookPricingItem>()

  for (const rate of params.rates) {
    const key = normalizeVehicleType(rate.vehicleType)
    if (!key || pricingByType.has(key)) continue
    const carrierRate = decimalToNumber(rate.totalRate)
    const override = params.overrides?.get(key)
    pricingByType.set(key, {
      vehicle_type: (override?.label || rate.vehicleType || key).toLowerCase(),
      carrier_rate: override?.carrierRate ?? carrierRate,
      customer_rate: override?.customerRate ?? params.customerRates.get(key) ?? carrierRate,
    })
  }

  if (params.overrides) {
    for (const [key, override] of params.overrides) {
      if (pricingByType.has(key)) {
        const existing = pricingByType.get(key)!
        if (override.carrierRate != null) existing.carrier_rate = override.carrierRate
        if (override.customerRate != null) existing.customer_rate = override.customerRate
        continue
      }
      const carrierRate = override.carrierRate ?? 0
      if (!(carrierRate > 0)) continue
      pricingByType.set(key, {
        vehicle_type: (override.label || key).toLowerCase(),
        carrier_rate: carrierRate,
        customer_rate: override.customerRate ?? params.customerRates.get(key) ?? carrierRate,
      })
    }
  }

  return Array.from(pricingByType.values()).sort((a, b) =>
    a.vehicle_type.localeCompare(b.vehicle_type)
  )
}

async function loadCustomerRatesForLane(params: {
  pickupCity: string
  pickupProvince: string
  deliveryCity: string
  deliveryProvince: string
}): Promise<Map<string, Map<string, number>>> {
  const quotes = await prisma.carrierQuote.findMany({
    where: {
      quote: {
        deletedAt: null,
        pickupCity: { equals: params.pickupCity, mode: 'insensitive' },
        pickupState: { equals: params.pickupProvince, mode: 'insensitive' },
        deliveryCity: { equals: params.deliveryCity, mode: 'insensitive' },
        deliveryState: { equals: params.deliveryProvince, mode: 'insensitive' },
      },
    },
    select: {
      carrierId: true,
      customerAmount: true,
      receivedAt: true,
      quote: {
        select: {
          vehicles: {
            select: { type: true },
            take: 1,
          },
        },
      },
    },
    orderBy: { receivedAt: 'desc' },
    take: 200,
  })

  const byCarrier = new Map<string, Map<string, number>>()
  for (const row of quotes) {
    const vehicleKey = normalizeVehicleType(row.quote?.vehicles?.[0]?.type)
    if (!row.carrierId || !vehicleKey) continue
    let vehicleMap = byCarrier.get(row.carrierId)
    if (!vehicleMap) {
      vehicleMap = new Map()
      byCarrier.set(row.carrierId, vehicleMap)
    }
    if (vehicleMap.has(vehicleKey)) continue
    const amount = decimalToNumber(row.customerAmount)
    if (amount > 0) vehicleMap.set(vehicleKey, amount)
  }
  return byCarrier
}

const carrierSelect = {
  id: true,
  name: true,
  contactName: true,
  contactEmail: true,
  contactPhone: true,
  preferred: true,
  contacts: {
    where: { status: 'ACTIVE' as const },
    orderBy: [{ isPrimary: 'desc' as const }, { createdAt: 'asc' as const }],
    take: 1,
    select: {
      name: true,
      email: true,
      phone: true,
      mobile: true,
    },
  },
}

const LIVE_CARRIER_QUOTE_STATUSES = [
  'RECEIVED',
  'UNDER_REVIEW',
  'APPROVED',
  'SELECTED',
] as const

function oneOrderCustomerRate(quote: {
  pricePerVehicle?: unknown
  totalPrice?: unknown
  vehicles?: Array<unknown>
  orders?: Array<unknown>
}): number {
  const unitCount = Math.max(quote.vehicles?.length || 0, quote.orders?.length || 0, 1)
  const perVehicle = decimalToNumber(quote.pricePerVehicle)
  if (perVehicle > 0) return perVehicle
  const total = decimalToNumber(quote.totalPrice)
  if (total > 0) return decimalToNumber(total / unitCount)
  return 0
}

async function loadLiveQuoteContext(quoteId: number) {
  return prisma.quote.findFirst({
    where: { id: quoteId, deletedAt: null },
    select: {
      id: true,
      selectedCarrierQuoteId: true,
      pricePerVehicle: true,
      totalPrice: true,
      vehicles: {
        select: { type: true },
      },
      orders: {
        where: { deletedAt: null },
        select: {
          orderId: true,
          vehicle: {
            select: { type: true },
          },
        },
      },
      carrierQuotes: {
        where: {
          status: { in: [...LIVE_CARRIER_QUOTE_STATUSES] },
        },
        select: {
          carrierId: true,
          carrierQuoteId: true,
          carrierAmount: true,
          customerAmount: true,
          selectedForCustomer: true,
          assignedToQuote: true,
          receivedAt: true,
        },
        orderBy: { receivedAt: 'desc' },
      },
    },
  })
}

function uniqueVehicleTypes(params: {
  vehicles?: Array<{ type?: string | null }>
  orders?: Array<{ vehicle?: { type?: string | null } | null }>
  extra?: Array<string | null | undefined>
}): string[] {
  const seen = new Set<string>()
  const add = (value?: string | null) => {
    const key = normalizeVehicleType(value)
    if (key) seen.add(key)
  }
  for (const v of params.vehicles || []) add(v.type)
  for (const o of params.orders || []) add(o.vehicle?.type)
  for (const extra of params.extra || []) add(extra)
  return Array.from(seen)
}

async function buildLiveQuoteRatePayload(
  secret: string,
  input: RateBridgeLaneInput,
  pickupCity: string,
  pickupProvince: string,
  deliveryCity: string,
  deliveryProvince: string
): Promise<RateWebhookPayload | null> {
  const quoteId = input.quoteId!
  const triggerCarrierId = input.carrierId?.trim() || ''
  const ctx = await loadLiveQuoteContext(quoteId)
  if (!ctx) {
    console.warn(`[RATES WEBHOOK] Quote ${quoteId} not found for live rates payload`)
    return null
  }

  const vehicleTypes = uniqueVehicleTypes({
    vehicles: ctx.vehicles,
    orders: ctx.orders,
    extra: [input.currentVehicleType, ...(input.pricingOverrides || []).map((p) => p.vehicleType)],
  })

  const latestQuoteByCarrier = new Map<
    string,
    (typeof ctx.carrierQuotes)[number]
  >()
  for (const cq of ctx.carrierQuotes) {
    if (!cq.carrierId || latestQuoteByCarrier.has(cq.carrierId)) continue
    latestQuoteByCarrier.set(cq.carrierId, cq)
  }
  if (triggerCarrierId && !latestQuoteByCarrier.has(triggerCarrierId)) {
    latestQuoteByCarrier.set(triggerCarrierId, {
      carrierId: triggerCarrierId,
      carrierQuoteId: '',
      carrierAmount: input.currentCarrierRate ?? 0,
      customerAmount: input.currentCustomerRate ?? input.currentCarrierRate ?? 0,
      selectedForCustomer: false,
      assignedToQuote: false,
      receivedAt: new Date(),
    } as (typeof ctx.carrierQuotes)[number])
  }

  const liveCarrierIds = Array.from(latestQuoteByCarrier.keys())
  if (liveCarrierIds.length === 0) {
    console.warn(`[RATES WEBHOOK] No live carrier quotes on quote ${quoteId}`)
    return null
  }

  console.log(
    `[RATES WEBHOOK] Live quote ${quoteId}: ${liveCarrierIds.length} live carrier(s), vehicle types [${vehicleTypes.join(', ') || 'none'}], vehicles=${ctx.vehicles.length}, orders=${ctx.orders.length}`
  )

  const liveRates = await prisma.rate.findMany({
    where: {
      deletedAt: null,
      isDisabled: false,
      carrierId: { in: liveCarrierIds },
      fromCity: { equals: pickupCity, mode: 'insensitive' },
      fromState: { equals: pickupProvince, mode: 'insensitive' },
      toCity: { equals: deliveryCity, mode: 'insensitive' },
      toState: { equals: deliveryProvince, mode: 'insensitive' },
    },
    select: {
      carrierId: true,
      vehicleType: true,
      totalRate: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  })

  const liveRateByCarrierType = new Map<string, number>()
  for (const rate of liveRates) {
    if (!rate.carrierId) continue
    const typeKey = normalizeVehicleType(rate.vehicleType)
    if (vehicleTypes.length > 0 && !vehicleTypes.includes(typeKey)) continue
    const mapKey = `${rate.carrierId}::${typeKey}`
    if (liveRateByCarrierType.has(mapKey)) continue
    liveRateByCarrierType.set(mapKey, decimalToNumber(rate.totalRate))
  }

  const carriers = await prisma.carrier.findMany({
    where: { id: { in: liveCarrierIds }, deletedAt: null },
    select: carrierSelect,
  })
  const carrierById = new Map(carriers.map((c) => [c.id, c]))
  const overrides = mergeOverrides(input)

  const selectedLive = ctx.carrierQuotes.find(
    (cq) =>
      cq.selectedForCustomer ||
      cq.assignedToQuote ||
      (ctx.selectedCarrierQuoteId && cq.carrierQuoteId === ctx.selectedCarrierQuoteId)
  )
  const defaultCarrierId =
    selectedLive?.carrierId || triggerCarrierId || liveCarrierIds[0]

  // Customer price is quote-level and is only set from the add-customer-price popup.
  // One quote can become multiple orders (one per vehicle) — send the per-order price only.
  const quoteCustomerRate = oneOrderCustomerRate(ctx)

  const typesForPricing =
    vehicleTypes.length > 0
      ? vehicleTypes
      : [normalizeVehicleType(input.currentVehicleType)]

  const payloadCarriers: RateWebhookCarrier[] = []
  for (const carrierId of liveCarrierIds) {
    const carrier = carrierById.get(carrierId)
    if (!carrier) continue
    const liveQuote = latestQuoteByCarrier.get(carrierId)
    const liveCarrierRate = decimalToNumber(liveQuote?.carrierAmount)
    const isTrigger = Boolean(triggerCarrierId && carrierId === triggerCarrierId)

    const pricing: RateWebhookPricingItem[] = []
    for (const typeKey of typesForPricing) {
      const override = isTrigger ? overrides.get(typeKey) : undefined
      const fromRateTable = liveRateByCarrierType.get(`${carrierId}::${typeKey}`)
      const carrierRate =
        override?.carrierRate ??
        fromRateTable ??
        (isTrigger ? input.currentCarrierRate : undefined) ??
        liveCarrierRate
      if (!(Number(carrierRate) > 0)) continue
      pricing.push({
        vehicle_type: typeKey,
        carrier_rate: decimalToNumber(carrierRate),
        customer_rate: quoteCustomerRate,
      })
    }

    if (pricing.length === 0) continue
    payloadCarriers.push(
      toCarrierPayload(carrier, pricing, carrierId === defaultCarrierId)
    )
  }

  if (payloadCarriers.length === 0) return null

  payloadCarriers.sort((a, b) => {
    if (a.is_default && !b.is_default) return -1
    if (!a.is_default && b.is_default) return 1
    return a.company_name.localeCompare(b.company_name)
  })

  return {
    auth_token: secret,
    action: input.action || 'create',
    pickup_city: pickupCity,
    pickup_province: pickupProvince,
    delivery_city: deliveryCity,
    delivery_province: deliveryProvince,
    carriers: payloadCarriers,
  }
}

async function buildRateWebhookPayload(
  secret: string,
  input: RateBridgeLaneInput
): Promise<RateWebhookPayload | null> {
  const pickupCity = input.pickupCity.trim()
  const pickupProvince = input.pickupProvince.trim()
  const deliveryCity = input.deliveryCity.trim()
  const deliveryProvince = input.deliveryProvince.trim()
  const triggerCarrierId = input.carrierId?.trim() || ''

  if (!pickupCity || !deliveryCity) return null

  if (input.quoteId) {
    return buildLiveQuoteRatePayload(
      secret,
      input,
      pickupCity,
      pickupProvince,
      deliveryCity,
      deliveryProvince
    )
  }

  const rates = await prisma.rate.findMany({
    where: {
      deletedAt: null,
      isDisabled: false,
      fromCity: { equals: pickupCity, mode: 'insensitive' },
      fromState: { equals: pickupProvince, mode: 'insensitive' },
      toCity: { equals: deliveryCity, mode: 'insensitive' },
      toState: { equals: deliveryProvince, mode: 'insensitive' },
    },
    select: {
      carrierId: true,
      carrierName: true,
      vehicleType: true,
      totalRate: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  })

  const ratesByCarrierId = new Map<
    string,
    Array<{ vehicleType: string | null; totalRate: unknown }>
  >()
  const unresolvedNames = new Set<string>()

  for (const rate of rates) {
    if (rate.carrierId) {
      const list = ratesByCarrierId.get(rate.carrierId) || []
      list.push({ vehicleType: rate.vehicleType, totalRate: rate.totalRate })
      ratesByCarrierId.set(rate.carrierId, list)
    } else if (rate.carrierName?.trim()) {
      unresolvedNames.add(rate.carrierName.trim())
    }
  }

  if (unresolvedNames.size > 0) {
    const namedCarriers = await prisma.carrier.findMany({
      where: {
        deletedAt: null,
        OR: Array.from(unresolvedNames).map((name) => ({
          name: { equals: name, mode: 'insensitive' as const },
        })),
      },
      select: { id: true, name: true },
    })
    const idByName = new Map(
      namedCarriers.map((c) => [c.name.trim().toLowerCase(), c.id])
    )
    for (const rate of rates) {
      if (rate.carrierId) continue
      const id = idByName.get(rate.carrierName.trim().toLowerCase())
      if (!id) continue
      const list = ratesByCarrierId.get(id) || []
      list.push({ vehicleType: rate.vehicleType, totalRate: rate.totalRate })
      ratesByCarrierId.set(id, list)
    }
  }

  if (triggerCarrierId && !ratesByCarrierId.has(triggerCarrierId)) {
    ratesByCarrierId.set(triggerCarrierId, [])
  }

  const carrierIds = Array.from(ratesByCarrierId.keys())
  if (carrierIds.length === 0) return null

  const carriers = await prisma.carrier.findMany({
    where: { id: { in: carrierIds }, deletedAt: null },
    select: carrierSelect,
  })
  const carrierById = new Map(carriers.map((c) => [c.id, c]))

  const customerRatesByCarrier = await loadCustomerRatesForLane({
    pickupCity,
    pickupProvince,
    deliveryCity,
    deliveryProvince,
  })

  const overrides = mergeOverrides(input)
  const preferredId = carriers.find((c) => c.preferred)?.id
  const defaultCarrierId = preferredId || triggerCarrierId || carriers[0]?.id

  const payloadCarriers: RateWebhookCarrier[] = []
  for (const carrier of carriers) {
    const isTrigger = Boolean(triggerCarrierId && carrier.id === triggerCarrierId)
    const pricing = buildPricingForCarrier({
      rates: ratesByCarrierId.get(carrier.id) || [],
      customerRates: customerRatesByCarrier.get(carrier.id) || new Map(),
      overrides: isTrigger ? overrides : undefined,
    })
    if (pricing.length === 0) continue
    payloadCarriers.push(
      toCarrierPayload(carrier, pricing, carrier.id === defaultCarrierId)
    )
  }

  if (payloadCarriers.length === 0 && triggerCarrierId) {
    const fallback = carrierById.get(triggerCarrierId) || (await prisma.carrier.findFirst({
      where: { id: triggerCarrierId },
      select: carrierSelect,
    }))
    if (fallback) {
      const pricing = buildPricingForCarrier({
        rates: ratesByCarrierId.get(fallback.id) || [],
        customerRates: customerRatesByCarrier.get(fallback.id) || new Map(),
        overrides,
      })
      if (pricing.length > 0) {
        payloadCarriers.push(toCarrierPayload(fallback, pricing, true))
      }
    }
  }

  if (payloadCarriers.length === 0) {
    console.warn(
      `[RATES WEBHOOK] No carrier pricing built for ${pickupCity} → ${deliveryCity} (trigger=${triggerCarrierId || 'none'}, rateRows=${rates.length})`
    )
    return null
  }

  payloadCarriers.sort((a, b) => {
    if (a.is_default && !b.is_default) return -1
    if (!a.is_default && b.is_default) return 1
    return a.company_name.localeCompare(b.company_name)
  })

  return {
    auth_token: secret,
    action: input.action || 'create',
    pickup_city: pickupCity,
    pickup_province: pickupProvince,
    delivery_city: deliveryCity,
    delivery_province: deliveryProvince,
    carriers: payloadCarriers,
  }
}

async function postRateWebhook(
  payload: RateWebhookPayload,
  label: string
): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) {
    console.warn(
      '[RATES WEBHOOK] RATES_WEBHOOK_ADMIN_SECRET / ORDER_WEBHOOK_ADMIN_SECRET is not set; skipping rates webhook'
    )
    return
  }

  const url = getRatesWebhookUrl()
  console.log(`[RATES WEBHOOK] POST ${url}`)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(url, {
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
        `[RATES WEBHOOK] ${label} failed (${response.status}) for ${payload.pickup_city} → ${payload.delivery_city}:`,
        body || response.statusText
      )
      return
    }

    console.log(
      `[RATES WEBHOOK] ${label} sent for ${payload.pickup_city} → ${payload.delivery_city} (${payload.carriers.length} carriers, ${payload.action})`,
      JSON.stringify({
        action: payload.action,
        pickup_city: payload.pickup_city,
        pickup_province: payload.pickup_province,
        delivery_city: payload.delivery_city,
        delivery_province: payload.delivery_province,
        carriers: payload.carriers,
      })
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[RATES WEBHOOK] ${label} error for ${payload.pickup_city} → ${payload.delivery_city}:`,
      message
    )
  } finally {
    clearTimeout(timeout)
  }
}

async function runRateBridgeSync(input: RateBridgeLaneInput): Promise<void> {
  const secret = getWebhookSecret()
  if (!secret) {
    console.warn(
      '[RATES WEBHOOK] RATES_WEBHOOK_ADMIN_SECRET / ORDER_WEBHOOK_ADMIN_SECRET is not set; skipping rates webhook'
    )
    return
  }

  console.log(
    `[RATES WEBHOOK] Building payload for ${input.pickupCity}, ${input.pickupProvince} → ${input.deliveryCity}, ${input.deliveryProvince} (carrier ${input.carrierId || 'all'})`
  )

  const payload = await buildRateWebhookPayload(secret, input)
  if (!payload) {
    console.warn(
      `[RATES WEBHOOK] No rates payload for ${input.pickupCity} → ${input.deliveryCity}`
    )
    return
  }

  await postRateWebhook(payload, `Rates bridge ${payload.action}`)
}

/**
 * Awaited send — use this when a new rate is created so the webhook
 * goes out before the API response returns.
 */
export async function syncRateBridgeOnLaneChangeNow(
  input: RateBridgeLaneInput
): Promise<void> {
  if (!input?.pickupCity || !input.deliveryCity) {
    console.warn('[RATES WEBHOOK] Skipping: missing pickup or delivery city', input)
    return
  }
  try {
    await runRateBridgeSync(input)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[RATES WEBHOOK] syncRateBridgeOnLaneChangeNow error:', message)
  }
}

/**
 * Same as syncRateBridgeOnLaneChangeNow. Kept for existing callers.
 */
export async function syncRateBridgeOnLaneChange(
  input: RateBridgeLaneInput
): Promise<void> {
  await syncRateBridgeOnLaneChangeNow(input)
}

/**
 * Quote-level helper: when a carrier rate is saved during rate sourcing,
 * sync the route with all carriers and their vehicle rates.
 */
export async function syncRateBridgeFromQuote(params: {
  quote: {
    id?: number
    pickupCity?: string | null
    pickupState?: string | null
    pickupAddress?: string | null
    deliveryCity?: string | null
    deliveryState?: string | null
    deliveryAddress?: string | null
    vehicles?: Array<{ type?: string | null }>
  }
  carrierId: string
  action?: RateWebhookAction
  vehicleType?: string | null
  carrierRate?: number
  customerRate?: number
  pricingOverrides?: RatePricingOverride[]
  pickupCity?: string
  pickupProvince?: string
  deliveryCity?: string
  deliveryProvince?: string
  quoteId?: number
}): Promise<void> {
  const lane = laneFromQuote(params.quote)
  const vehicleType =
    params.vehicleType ?? params.quote.vehicles?.[0]?.type ?? null

  await syncRateBridgeOnLaneChangeNow({
    quoteId: params.quoteId ?? params.quote.id,
    carrierId: params.carrierId,
    pickupCity: params.pickupCity || lane.pickupCity,
    pickupProvince: params.pickupProvince ?? lane.pickupProvince,
    deliveryCity: params.deliveryCity || lane.deliveryCity,
    deliveryProvince: params.deliveryProvince ?? lane.deliveryProvince,
    action: params.action,
    currentVehicleType: vehicleType,
    currentCarrierRate: params.carrierRate,
    currentCustomerRate: params.customerRate,
    pricingOverrides: params.pricingOverrides,
  })
}

/**
 * After the add-customer-price popup saves quote.totalPrice / pricePerVehicle,
 * push the lane to the rates bridge with that customer rate.
 */
export async function syncRateBridgeAfterQuoteCustomerPrice(
  quoteId: number
): Promise<void> {
  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, deletedAt: null },
    select: {
      id: true,
      pickupCity: true,
      pickupState: true,
      pickupAddress: true,
      deliveryCity: true,
      deliveryState: true,
      deliveryAddress: true,
      vehicles: {
        select: { type: true },
        take: 1,
      },
      carrierQuotes: {
        where: {
          status: { in: [...LIVE_CARRIER_QUOTE_STATUSES] },
        },
        select: {
          carrierId: true,
          selectedForCustomer: true,
          assignedToQuote: true,
        },
        orderBy: { receivedAt: 'desc' },
      },
    },
  })

  if (!quote) {
    console.warn(`[RATES WEBHOOK] Quote ${quoteId} not found for customer price sync`)
    return
  }

  const selected = quote.carrierQuotes.find(
    (cq) => cq.selectedForCustomer || cq.assignedToQuote
  )
  const carrierId = selected?.carrierId || quote.carrierQuotes[0]?.carrierId
  if (!carrierId) {
    console.warn(
      `[RATES WEBHOOK] No live carrier quotes on quote ${quoteId}; skipping customer price webhook`
    )
    return
  }

  await syncRateBridgeFromQuote({
    quote,
    quoteId: quote.id,
    carrierId,
    action: 'update',
    vehicleType: quote.vehicles?.[0]?.type,
  })
}
