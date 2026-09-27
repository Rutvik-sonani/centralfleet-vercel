import { prisma } from '@/lib/prisma'

const CARRIER_ID_MAX_LENGTH = 20

export interface CarrierBridgeSyncParams {
  carrierId: string
}

interface BridgeLocation {
  name?: string
  address: string
  city: string
  province: string
  postal_code: string
  country: string
  is_default?: boolean
  is_billing_location?: boolean
  contact_name?: string
  contact_phone?: string
}

interface BridgeContact {
  id?: number
  name: string
  email: string
  phone?: string
  role: 'owner' | 'dispatch' | 'driver' | 'accounting'
  is_primary: boolean
  is_active?: boolean
  portal_access?: boolean
  password_hash?: string
}

interface CarrierWebhookPayload {
  auth_token: string
  action: 'sync'
  carrier_id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  dot_number?: string
  mc_number?: string
  insurance_expiry?: string
  status?: string
  preferred?: boolean
  business_type?: string
  transport_preference?: string
  notes?: string
  portal_enabled?: boolean
  contacts: BridgeContact[]
  locations: BridgeLocation[]
}

const PROVINCE_MAP: Record<string, string> = {
  alberta: 'AB',
  'british columbia': 'BC',
  manitoba: 'MB',
  'new brunswick': 'NB',
  newfoundland: 'NL',
  'newfoundland and labrador': 'NL',
  'northwest territories': 'NT',
  'nova scotia': 'NS',
  nunavut: 'NU',
  ontario: 'ON',
  'prince edward island': 'PE',
  quebec: 'QC',
  québec: 'QC',
  saskatchewan: 'SK',
  yukon: 'YT',
  alabama: 'AL',
  alaska: 'AK',
  arizona: 'AZ',
  arkansas: 'AR',
  california: 'CA',
  colorado: 'CO',
  connecticut: 'CT',
  delaware: 'DE',
  florida: 'FL',
  georgia: 'GA',
  hawaii: 'HI',
  idaho: 'ID',
  illinois: 'IL',
  indiana: 'IN',
  iowa: 'IA',
  kansas: 'KS',
  kentucky: 'KY',
  louisiana: 'LA',
  maine: 'ME',
  maryland: 'MD',
  massachusetts: 'MA',
  michigan: 'MI',
  minnesota: 'MN',
  mississippi: 'MS',
  missouri: 'MO',
  montana: 'MT',
  nebraska: 'NE',
  nevada: 'NV',
  'new hampshire': 'NH',
  'new jersey': 'NJ',
  'new mexico': 'NM',
  'new york': 'NY',
  'north carolina': 'NC',
  'north dakota': 'ND',
  ohio: 'OH',
  oklahoma: 'OK',
  oregon: 'OR',
  pennsylvania: 'PA',
  'rhode island': 'RI',
  'south carolina': 'SC',
  'south dakota': 'SD',
  tennessee: 'TN',
  texas: 'TX',
  utah: 'UT',
  vermont: 'VT',
  virginia: 'VA',
  washington: 'WA',
  'west virginia': 'WV',
  wisconsin: 'WI',
  wyoming: 'WY',
  'district of columbia': 'DC',
}

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037')
    .replace(/\/$/, '')
    .replace('://localhost', '://127.0.0.1')
}

function getCarrierWebhookUrl(): string {
  const explicit = process.env.CARRIER_WEBHOOK_URL?.trim()
  if (explicit) return explicit.replace('://localhost', '://127.0.0.1')
  return `${getWebhookBaseUrl()}/api/webhook/carriers/admin`
}

function getWebhookSecret(): string | undefined {
  return (
    process.env.ORDER_WEBHOOK_ADMIN_SECRET?.trim() ||
    process.env.INQUIRY_WEBHOOK_ADMIN_SECRET?.trim() ||
    undefined
  )
}

export function trimCarrierBridgeId(id: string | undefined): string {
  if (!id) return ''
  return id.trim().slice(0, CARRIER_ID_MAX_LENGTH)
}

function normalizeProvince(raw?: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed || /\d/.test(trimmed)) return null
  if (/^[a-zA-Z]{2}$/.test(trimmed)) return trimmed.toUpperCase()
  return PROVINCE_MAP[trimmed.toLowerCase()] || null
}

function normalizeCountry(raw?: string | null): string {
  if (!raw) return 'CA'
  const value = raw.trim().toLowerCase()
  if (['us', 'usa', 'united states', 'united states of america'].includes(value)) {
    return 'US'
  }
  if (['ca', 'can', 'canada'].includes(value)) return 'CA'
  if (/^[a-z]{2}$/i.test(raw.trim())) return raw.trim().toUpperCase()
  return 'CA'
}

function formatDateOnly(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

function normalizeCarrierStatus(
  status: string | null | undefined
): 'active' | 'inactive' | 'suspended' | 'pending' | 'invited' {
  const value = (status || 'pending').toLowerCase()
  if (value === 'active') return 'active'
  if (value === 'inactive') return 'inactive'
  if (value === 'suspended') return 'suspended'
  if (value === 'invited') return 'invited'
  return 'pending'
}

function normalizeBusinessType(raw?: string | null): string | undefined {
  if (!raw?.trim()) return undefined
  const value = raw.trim().toLowerCase()
  if (value.includes('llc') || value.includes('limited liability')) return 'llc'
  if (value.includes('sole') || value.includes('proprietor')) return 'sole_proprietor'
  if (value.includes('partner')) return 'partnership'
  if (value.includes('corp') || value.includes('inc')) return 'corporation'
  if (['corporation', 'llc', 'sole_proprietor', 'partnership'].includes(value)) {
    return value
  }
  return undefined
}

function normalizeTransportPreference(equipmentTypes: string[] | null | undefined): string | undefined {
  const types = (equipmentTypes || []).map((t) => t.toLowerCase())
  if (types.length === 0) return undefined
  const hasOpen = types.some((t) => t.includes('open'))
  const hasEnclosed = types.some((t) => t.includes('enclos'))
  if (hasOpen && !hasEnclosed) return 'open_only'
  if (hasEnclosed && !hasOpen) return 'enclosed_only'
  if (hasOpen || hasEnclosed) return 'both'
  return undefined
}

function mapCarrierContactRole(
  type: string | null | undefined,
  isPrimary: boolean
): 'owner' | 'dispatch' | 'driver' | 'accounting' {
  const value = (type || '').toLowerCase()
  if (value.includes('owner') || (isPrimary && value === 'primary')) return 'owner'
  if (value.includes('account')) return 'accounting'
  if (value.includes('driver')) return 'driver'
  if (value.includes('dispatch')) return 'dispatch'
  return isPrimary ? 'owner' : 'dispatch'
}

function parseIntegerContactId(id: string | null | undefined): number | undefined {
  if (!id) return undefined
  if (!/^\d+$/.test(id.trim())) return undefined
  const parsed = Number.parseInt(id.trim(), 10)
  return Number.isFinite(parsed) ? parsed : undefined
}

async function buildCarrierWebhookPayload(
  carrierId: string,
  authToken: string
): Promise<CarrierWebhookPayload | null> {
  const carrier = await prisma.carrier.findFirst({
    where: { id: carrierId, deletedAt: null },
    include: {
      contacts: {
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      },
    },
  })
  if (!carrier) return null

  const bridgeCarrierId = trimCarrierBridgeId(carrier.id)
  if (!bridgeCarrierId) return null

  const contacts: BridgeContact[] = []
  const seenEmails = new Set<string>()

  const pushContact = (contact: BridgeContact) => {
    const email = contact.email.trim().toLowerCase()
    if (!email || seenEmails.has(email)) return
    seenEmails.add(email)
    contacts.push(contact)
  }

  pushContact({
    name: carrier.contactName,
    email: carrier.contactEmail,
    phone: carrier.contactPhone || undefined,
    role: 'owner',
    is_primary: true,
    is_active: true,
    portal_access: false,
  })

  for (const contact of carrier.contacts) {
    const integerId = parseIntegerContactId(contact.id)
    pushContact({
      ...(integerId ? { id: integerId } : {}),
      name: contact.name,
      email: contact.email,
      phone: contact.phone || contact.mobile || undefined,
      role: mapCarrierContactRole(String(contact.type), contact.isPrimary),
      is_primary: contact.isPrimary,
      is_active: contact.status === 'ACTIVE',
      portal_access: false,
    })
  }

  if (!contacts.some((c) => c.is_primary) && contacts.length > 0) {
    contacts[0].is_primary = true
    contacts[0].role = 'owner'
  }

  const province = normalizeProvince(carrier.province)
  const locations: BridgeLocation[] = []
  const street = carrier.streetAddress?.trim()
  if (street) {
    locations.push({
      name: 'Head Office',
      address: street,
      city: carrier.city?.trim() || 'Unknown',
      province: province || 'NA',
      postal_code: carrier.postalCode?.trim() || '00000',
      country: normalizeCountry(carrier.country),
      is_default: true,
      is_billing_location: true,
      contact_name: carrier.contactName,
      contact_phone: carrier.contactPhone || undefined,
    })
  }

  const primary = contacts.find((c) => c.is_primary) || contacts[0]
  if (!primary) return null

  return {
    auth_token: authToken,
    action: 'sync',
    carrier_id: bridgeCarrierId,
    company_name: carrier.name,
    contact_name: primary.name,
    contact_email: primary.email,
    contact_phone: primary.phone,
    dot_number: carrier.dotNumber || undefined,
    mc_number: carrier.mcNumber || undefined,
    insurance_expiry: formatDateOnly(carrier.insuranceExpiry),
    status: normalizeCarrierStatus(carrier.status),
    preferred: Boolean(carrier.preferred),
    business_type: normalizeBusinessType(carrier.businessType),
    transport_preference: normalizeTransportPreference(carrier.equipmentTypes),
    notes: carrier.notes || undefined,
    portal_enabled: contacts.some((c) => Boolean(c.password_hash)),
    contacts,
    locations,
  }
}

export interface BridgeSyncResult {
  ok: boolean
  error?: string
}

async function postCarrierWebhook(payload: CarrierWebhookPayload): Promise<BridgeSyncResult> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(getCarrierWebhookUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${payload.auth_token}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[CARRIER WEBHOOK] sync failed (${response.status}) for carrier ${payload.carrier_id}:`,
        body || response.statusText
      )
      return {
        ok: false,
        error: `New app returned ${response.status}: ${body || response.statusText}`,
      }
    }

    console.log(`[CARRIER WEBHOOK] sync sent for carrier ${payload.carrier_id}`)
    return { ok: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(`[CARRIER WEBHOOK] sync error for carrier ${payload.carrier_id}:`, message)
    return { ok: false, error: message }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Awaited carrier + contacts + locations sync to the new app.
 * Never throws.
 */
export async function syncCarrierBridgeNow(
  params: CarrierBridgeSyncParams
): Promise<BridgeSyncResult> {
  try {
    const carrierId = params.carrierId?.trim()
    if (!carrierId) return { ok: false, error: 'Carrier id is required.' }

    const secret = getWebhookSecret()
    if (!secret) {
      console.warn(
        '[CARRIER WEBHOOK] ORDER_WEBHOOK_ADMIN_SECRET is not set; skipping carrier webhook'
      )
      return { ok: false, error: 'ORDER_WEBHOOK_ADMIN_SECRET is not set.' }
    }

    const payload = await buildCarrierWebhookPayload(carrierId, secret)
    if (!payload) {
      console.warn(`[CARRIER WEBHOOK] No payload for carrier ${carrierId}`)
      return { ok: false, error: 'Could not build a carrier payload for this company.' }
    }

    return postCarrierWebhook(payload)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[CARRIER WEBHOOK] syncCarrierBridgeNow error:', message)
    return { ok: false, error: message }
  }
}

export async function syncCarriersBridgeNow(carrierIds: Array<string | undefined>): Promise<void> {
  const unique = Array.from(
    new Set(carrierIds.map((id) => id?.trim()).filter((id): id is string => Boolean(id)))
  )
  await Promise.all(unique.map((carrierId) => syncCarrierBridgeNow({ carrierId })))
}

/** Fire-and-forget — never throws; does not block the caller. */
export function notifyCarrierBridge(params: CarrierBridgeSyncParams): void {
  setImmediate(() => {
    void syncCarrierBridgeNow(params)
  })
}
