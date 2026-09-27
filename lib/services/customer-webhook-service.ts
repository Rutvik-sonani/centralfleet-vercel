import { prisma } from '@/lib/prisma'
import { getRelatedOrganizationIds } from '@/lib/admin/organization-ids'

const ORGANIZATION_ID_MAX_LENGTH = 20

export interface CustomerBridgeSyncParams {
  userId?: number
  organizationId?: number
}

export interface BridgeSyncResult {
  ok: boolean
  error?: string
  organization_id?: string
  customer_id?: number
  contacts_synced?: number
  passwords_synced?: number
  locations_synced?: number
  contacts_missing_password?: number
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
  role: 'owner' | 'admin' | 'member' | 'viewer'
  is_primary: boolean
  is_active?: boolean
  portal_access?: boolean
  password_hash?: string
  hashed_password?: string
}

interface CustomerWebhookPayload {
  auth_token: string
  action: 'sync'
  organization_id: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  billing_email?: string
  customer_type?: string
  payment_terms?: string
  credit_status?: string
  status?: string
  notes?: string
  customer_id: number
  password_hash?: string
  hashed_password?: string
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

const PASSWORD_PLACEHOLDERS = new Set([
  '',
  'temp_password_hash',
  'null',
  'undefined',
  'none',
  'n/a',
  '-',
])

function getWebhookBaseUrl(): string {
  return (process.env.INQUIRY_WEBHOOK_BASE_URL || 'http://localhost:3037')
    .replace(/\/$/, '')
    .replace('://localhost', '://127.0.0.1')
}

function getCustomerWebhookUrl(): string {
  const explicit = process.env.CUSTOMER_WEBHOOK_URL?.trim()
  if (explicit) return explicit.replace('://localhost', '://127.0.0.1')
  return `${getWebhookBaseUrl()}/api/webhook/customers/admin`
}

function getWebhookSecret(): string | undefined {
  return (
    process.env.ORDER_WEBHOOK_ADMIN_SECRET?.trim() ||
    process.env.INQUIRY_WEBHOOK_ADMIN_SECRET?.trim() ||
    undefined
  )
}

function trimOrganizationId(id: string | number | undefined): string {
  if (id == null) return ''
  return String(id).trim().slice(0, ORGANIZATION_ID_MAX_LENGTH)
}

const CREDENTIAL_KEYS = new Set([
  'password',
  'portal_password',
  'password_hash',
  'hashed_password',
])

/** Null/empty is not a hash — never call .trim() on a missing password field. */
export function looksLikeStoredPasswordHash(value: unknown): boolean {
  return Boolean(storedPasswordHash(value))
}

/** Send whatever is stored, so the new app can verify the same password. */
export function storedPasswordHash(value: unknown): string | undefined {
  if (value == null || typeof value !== 'string') return undefined
  const hash = value.trim()
  if (!hash || PASSWORD_PLACEHOLDERS.has(hash.toLowerCase())) return undefined
  if (hash.length < 8) return undefined
  return hash
}

function stripEmptyCredentialFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripEmptyCredentialFields)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (CREDENTIAL_KEYS.has(key) && (nested == null || nested === '')) continue
      out[key] = stripEmptyCredentialFields(nested)
    }
    return out
  }
  return value
}

function normalizePaymentTerms(terms: string | null | undefined): string {
  if (!terms?.trim()) return 'net_30'
  const normalized = terms.trim().toLowerCase().replace(/\s+/g, '_')
  if (['upon_delivery', 'net_15', 'net_30', 'net_45'].includes(normalized)) {
    return normalized
  }
  if (normalized === 'net30') return 'net_30'
  if (normalized === 'net15') return 'net_15'
  if (normalized === 'net45') return 'net_45'
  if (normalized.includes('upon') || normalized.includes('delivery')) return 'upon_delivery'
  return 'net_30'
}

function normalizeCustomerType(type: string | null | undefined): string {
  if (!type) return 'other'
  const value = type.toLowerCase()
  if (['dealership', 'individual', 'fleet', 'other'].includes(value)) return value
  if (value === 'business') return 'dealership'
  return 'other'
}

function normalizeCreditStatus(status: string | null | undefined): 'good' | 'on_hold' {
  const value = (status || 'good').toLowerCase().replace(/\s+/g, '_')
  if (value.includes('hold') || value === 'bad' || value === 'poor') return 'on_hold'
  return 'good'
}

function normalizeCompanyStatus(status: string | null | undefined): 'active' | 'inactive' | 'suspended' {
  const value = (status || 'active').toLowerCase()
  if (value === 'inactive') return 'inactive'
  if (value === 'suspended') return 'suspended'
  return 'active'
}

function normalizeMembershipRole(
  role: string | null | undefined
): 'owner' | 'admin' | 'member' | 'viewer' {
  const value = (role || 'member').toLowerCase()
  if (value === 'owner') return 'owner'
  if (value === 'admin') return 'admin'
  if (value === 'viewer') return 'viewer'
  return 'member'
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

function contactNameFromUser(user: {
  contactPerson: string | null
  firstName: string
  lastName: string
}): string {
  return user.contactPerson?.trim() || `${user.firstName} ${user.lastName}`.trim()
}

function locationKey(location: BridgeLocation): string {
  return [
    location.address.toLowerCase(),
    location.city.toLowerCase(),
    location.province.toUpperCase(),
    location.postal_code.toLowerCase().replace(/\s+/g, ''),
  ].join('|')
}

function googleComponent(
  components: Array<{ types?: string[]; long_name?: string; short_name?: string }> | undefined,
  type: string,
  short = false
): string {
  const match = (components || []).find((c) => c.types?.includes(type))
  if (!match) return ''
  return ((short ? match.short_name : match.long_name) || '').trim()
}

function parseFormattedAddress(addressLine: string | null | undefined): {
  street: string
  city: string
  province: string | null
  postal: string
  country: string | null
} | null {
  if (!addressLine?.trim()) return null
  const parts = addressLine
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 0) return null

  const caPostal = /\b([A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d)\b/
  const usPostal = /\b(\d{5}(?:-\d{4})?)\b/
  const joined = parts.join(', ')
  const postalMatch = joined.match(caPostal) || joined.match(usPostal)
  const postal = postalMatch?.[1]?.replace(/\s+/g, ' ').toUpperCase() || ''

  let country: string | null = null
  const last = parts[parts.length - 1]
  if (/^(canada|united states|usa|us|ca)$/i.test(last)) {
    country = last
    parts.pop()
  }

  let province: string | null = null
  for (let i = parts.length - 1; i >= 0; i--) {
    const cleaned = parts[i].replace(caPostal, '').replace(usPostal, '').trim()
    const mapped = normalizeProvince(cleaned)
    if (mapped) {
      province = mapped
      parts.splice(i, 1)
      break
    }
    const tokens = cleaned.split(/\s+/).filter(Boolean)
    for (const token of tokens) {
      const tokenMapped = normalizeProvince(token)
      if (tokenMapped) {
        province = tokenMapped
        parts[i] = tokens.filter((t) => t !== token).join(' ')
        if (!parts[i]) parts.splice(i, 1)
        break
      }
    }
    if (province) break
  }

  const city = parts.length > 1 ? parts[parts.length - 1] : ''
  const street = parts.length > 1 ? parts.slice(0, -1).join(', ') : parts[0] || ''
  if (!street) return null
  return { street, city, province, postal, country }
}

function extractPlaceParts(place: unknown, addressLine?: string | null): {
  street: string
  city: string
  province: string | null
  postal: string
  country: string | null
} {
  const record = (place || {}) as Record<string, any>
  const components = record.address_components as
    | Array<{ types?: string[]; long_name?: string; short_name?: string }>
    | undefined

  const streetNumber = googleComponent(components, 'street_number')
  const route = googleComponent(components, 'route')
  const googleStreet = [streetNumber, route].filter(Boolean).join(' ')
  const googleCity =
    googleComponent(components, 'locality') ||
    googleComponent(components, 'sublocality') ||
    googleComponent(components, 'sublocality_level_1') ||
    googleComponent(components, 'administrative_area_level_2')
  const googleProvince = googleComponent(components, 'administrative_area_level_1', true)
  const googlePostal = googleComponent(components, 'postal_code')
  const googleCountry =
    googleComponent(components, 'country', true) || googleComponent(components, 'country')

  const parsed = parseFormattedAddress(
    addressLine || record.formatted_address || record.address || null
  )

  const street = (
    record.street ||
    googleStreet ||
    parsed?.street ||
    (addressLine || '').split(',')[0] ||
    addressLine ||
    ''
  ).trim()

  const city = (record.city || record.locality || googleCity || parsed?.city || '').trim()
  const province = normalizeProvince(
    record.province || record.state || record.administrative_area_level_1 || googleProvince || parsed?.province
  )
  const postal = (
    record.postalCode ||
    record.postal_code ||
    record.zip ||
    googlePostal ||
    parsed?.postal ||
    ''
  )
    .toString()
    .trim()

  const country = record.country || googleCountry || parsed?.country || null

  return { street, city, province, postal, country }
}

function locationFromPlace(
  addressLine: string | null | undefined,
  place: unknown,
  extras?: {
    name?: string | null
    contactName?: string | null
    contactPhone?: string | null
    isDefault?: boolean
    isBilling?: boolean
    country?: string | null
  }
): BridgeLocation | null {
  const parts = extractPlaceParts(place, addressLine)
  const street = parts.street || addressLine?.trim() || ''
  if (!street) return null

  return {
    name: extras?.name?.trim() || undefined,
    address: street,
    city: parts.city || 'Unknown',
    province: parts.province || 'NA',
    postal_code: parts.postal || '00000',
    country: normalizeCountry(extras?.country || parts.country),
    is_default: extras?.isDefault,
    is_billing_location: extras?.isBilling,
    contact_name: extras?.contactName || undefined,
    contact_phone: extras?.contactPhone || undefined,
  }
}

const userInclude = {
  addresses: true,
  customerContacts: true,
} as const

async function resolveOrganization(params: CustomerBridgeSyncParams) {
  if (params.organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: params.organizationId },
      include: {
        primaryUser: { include: userInclude },
        memberships: { include: { user: { include: userInclude } } },
      },
    })
    if (org) return org
  }

  if (params.userId) {
    const asPrimary = await prisma.organization.findFirst({
      where: { primaryUserId: params.userId },
      include: {
        primaryUser: { include: userInclude },
        memberships: { include: { user: { include: userInclude } } },
      },
      orderBy: { createdAt: 'asc' },
    })
    if (asPrimary) return asPrimary

    const membership = await prisma.organizationMembership.findFirst({
      where: { userId: params.userId },
      include: {
        organization: {
          include: {
            primaryUser: { include: userInclude },
            memberships: { include: { user: { include: userInclude } } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })
    if (membership?.organization) return membership.organization
  }

  return null
}

type MemberUser = {
  id: number
  email: string
  firstName: string
  lastName: string
  company: string
  phone: string | null
  contactPerson: string | null
  passwordHash: string | null
  role: string
  status: string
  portalStatus: string
  customerType: string | null
  paymentTerms: string | null
  creditStatus: string
  address: string | null
  billingAddress: unknown
  deletedAt: Date | null
  addresses: Array<{
    name: string
    address: string
    isMain: boolean
    contactPerson: string | null
    contactPhone: string | null
    placeDetails: unknown
  }>
  customerContacts: Array<{
    name: string
    email: string
    phone: string | null
    role: string
    isPrimary: boolean
    hasPortalAccess: boolean
  }>
}

async function loadRelatedMembers(organizationId: number): Promise<
  Array<{ user: MemberUser; role: string; portalStatus: string }>
> {
  const orgIds = await getRelatedOrganizationIds(organizationId)
  const memberships = await prisma.organizationMembership.findMany({
    where: { organizationId: { in: orgIds } },
    include: { user: { include: userInclude } },
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
  })

  const byUserId = new Map<number, { user: MemberUser; role: string; portalStatus: string }>()
  for (const membership of memberships) {
    const user = membership.user as MemberUser
    if (!user || user.deletedAt || user.role === 'ADMIN') continue
    const existing = byUserId.get(user.id)
    if (!existing || membership.role === 'OWNER') {
      byUserId.set(user.id, {
        user,
        role: membership.role,
        portalStatus: membership.portalStatus,
      })
    }
  }
  return Array.from(byUserId.values())
}

function passwordFields(hash: string | undefined): Pick<BridgeContact, 'password_hash' | 'hashed_password'> {
  if (!hash) return {}
  return { password_hash: hash, hashed_password: hash }
}

async function buildCustomerWebhookPayload(
  params: CustomerBridgeSyncParams,
  authToken: string
): Promise<CustomerWebhookPayload | null> {
  const organization = await resolveOrganization(params)

  let members: Array<{ user: MemberUser; role: string; portalStatus: string }> = []
  let primaryUser: MemberUser | null = null
  let organizationIdStr = ''
  let companyName = ''
  let companyStatus: 'active' | 'inactive' | 'suspended' = 'active'

  if (organization) {
    organizationIdStr = trimOrganizationId(organization.id)
    companyName = organization.name
    companyStatus = normalizeCompanyStatus(organization.status)
    members = await loadRelatedMembers(organization.id)
    primaryUser =
      (organization.primaryUser as MemberUser | null) ||
      members.find((m) => m.user.id === organization.primaryUserId)?.user ||
      members[0]?.user ||
      null
  }

  const fallbackUserId = params.userId
  if (!primaryUser && fallbackUserId) {
    const user = await prisma.user.findFirst({
      where: { id: fallbackUserId, deletedAt: null, role: 'CUSTOMER' },
      include: userInclude,
    })
    if (!user) return null
    primaryUser = user as MemberUser
    members = [{ user: primaryUser, role: 'OWNER', portalStatus: user.portalStatus }]
    organizationIdStr = organizationIdStr || trimOrganizationId(user.id)
    companyName = companyName || user.company || `Dealer ${user.id}`
    companyStatus = normalizeCompanyStatus(user.status)
  }

  if (!primaryUser || !organizationIdStr) return null
  if (primaryUser.role === 'ADMIN') return null

  if (!members.some((m) => m.user.id === primaryUser!.id)) {
    members.unshift({
      user: primaryUser,
      role: 'OWNER',
      portalStatus: primaryUser.portalStatus,
    })
  }

  const primaryContactId = primaryUser.id
  const seenEmails = new Set<string>()
  const contacts: BridgeContact[] = []

  const pushContact = (contact: BridgeContact) => {
    const email = contact.email.trim().toLowerCase()
    if (!email || seenEmails.has(email)) {
      if (email && contact.password_hash) {
        const existing = contacts.find((c) => c.email.trim().toLowerCase() === email)
        if (existing && !existing.password_hash) {
          existing.password_hash = contact.password_hash
          existing.hashed_password = contact.password_hash
          existing.portal_access = true
        }
      }
      return
    }
    seenEmails.add(email)
    contacts.push(contact)
  }

  for (const member of members) {
    const hash = storedPasswordHash(member.user.passwordHash)
    const isPrimary = member.user.id === primaryContactId
    const role = isPrimary ? 'owner' : normalizeMembershipRole(member.role)
    const portalActive =
      member.portalStatus === 'ACTIVE' &&
      member.user.status !== 'SUSPENDED' &&
      member.user.portalStatus !== 'SUSPENDED'

    pushContact({
      id: member.user.id,
      name: contactNameFromUser(member.user),
      email: member.user.email,
      phone: member.user.phone || undefined,
      role,
      is_primary: isPrimary,
      is_active: true,
      // No hash must not drop the contact. Portal login is off until a password exists.
      portal_access: Boolean(hash) && portalActive,
      ...passwordFields(hash),
    })
  }

  for (const member of members) {
    for (const extra of member.user.customerContacts || []) {
      const extraEmail = extra.email?.trim()
      if (!extraEmail) continue
      const matchingUser = members.find(
        (m) => m.user.email.trim().toLowerCase() === extraEmail.toLowerCase()
      )
      pushContact({
        ...(matchingUser ? { id: matchingUser.user.id } : {}),
        name: extra.name,
        email: extra.email,
        phone: extra.phone || matchingUser?.user.phone || undefined,
        role: extra.isPrimary ? 'owner' : normalizeMembershipRole(extra.role),
        is_primary: extra.isPrimary && extraEmail.toLowerCase() === primaryUser.email.toLowerCase(),
        is_active: true,
        portal_access:
          Boolean(storedPasswordHash(matchingUser?.user.passwordHash)) && extra.hasPortalAccess,
        ...passwordFields(storedPasswordHash(matchingUser?.user.passwordHash)),
      })
    }
  }

  if (contacts.length === 0) return null
  if (!contacts.some((c) => c.is_primary)) {
    contacts[0].is_primary = true
    contacts[0].role = 'owner'
  }

  const locations: BridgeLocation[] = []
  const seenLocations = new Set<string>()
  const pushLocation = (location: BridgeLocation | null) => {
    if (!location) return
    const key = locationKey(location)
    if (seenLocations.has(key)) return
    seenLocations.add(key)
    locations.push(location)
  }

  for (const member of members) {
    const sorted = [...(member.user.addresses || [])].sort((a, b) => Number(b.isMain) - Number(a.isMain))
    for (const address of sorted) {
      pushLocation(
        locationFromPlace(address.address, address.placeDetails, {
          name: address.name,
          contactName: address.contactPerson || contactNameFromUser(member.user),
          contactPhone: address.contactPhone || member.user.phone,
          isDefault: address.isMain && locations.length === 0,
          isBilling: address.isMain && locations.length === 0,
        })
      )
    }

    if (member.user.address) {
      pushLocation(
        locationFromPlace(member.user.address, null, {
          name: 'Primary',
          contactName: contactNameFromUser(member.user),
          contactPhone: member.user.phone,
          isDefault: locations.length === 0,
          isBilling: locations.length === 0,
        })
      )
    }

    const billing = member.user.billingAddress as Record<string, any> | null
    if (billing) {
      pushLocation(
        locationFromPlace(billing.address || billing.street, billing.placeDetails || billing, {
          name: 'Billing',
          contactName: billing.fullName || contactNameFromUser(member.user),
          contactPhone: member.user.phone,
          isDefault: locations.length === 0,
          isBilling: true,
          country: billing.country,
        })
      )
    }
  }

  if (locations.length > 0 && !locations.some((l) => l.is_default)) {
    locations[0].is_default = true
  }
  if (locations.length > 0 && !locations.some((l) => l.is_billing_location)) {
    locations[0].is_billing_location = true
  }

  const primaryContact = contacts.find((c) => c.is_primary) || contacts[0]
  const primaryHash = storedPasswordHash(primaryUser.passwordHash) || primaryContact.password_hash
  const passwordsSynced = contacts.filter((c) => Boolean(c.password_hash)).length

  return {
    auth_token: authToken,
    action: 'sync',
    organization_id: organizationIdStr,
    company_name: companyName || primaryUser.company || `Dealer ${organizationIdStr}`,
    contact_name: primaryContact.name,
    contact_email: primaryContact.email,
    contact_phone: primaryContact.phone,
    customer_type: normalizeCustomerType(primaryUser.customerType),
    payment_terms: normalizePaymentTerms(primaryUser.paymentTerms),
    credit_status: normalizeCreditStatus(primaryUser.creditStatus),
    status: companyStatus === 'active' ? normalizeCompanyStatus(primaryUser.status) : companyStatus,
    customer_id: primaryContact.id || primaryUser.id,
    portal_enabled: passwordsSynced > 0,
    contacts,
    locations,
    ...passwordFields(primaryHash),
  }
}

function summarizePayload(payload: CustomerWebhookPayload): Omit<BridgeSyncResult, 'ok'> {
  const passwordsSynced = payload.contacts.filter((c) => Boolean(c.password_hash)).length
  return {
    organization_id: payload.organization_id,
    customer_id: payload.customer_id,
    contacts_synced: payload.contacts.length,
    passwords_synced: passwordsSynced,
    locations_synced: payload.locations.length,
    contacts_missing_password: payload.contacts.filter((c) => c.id && !c.password_hash).length,
  }
}

async function postCustomerWebhook(payload: CustomerWebhookPayload): Promise<BridgeSyncResult> {
  const summary = summarizePayload(payload)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30_000)

  try {
    const response = await fetch(getCustomerWebhookUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${payload.auth_token}`,
      },
      body: JSON.stringify(stripEmptyCredentialFields(payload)),
      signal: controller.signal,
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(
        `[CUSTOMER WEBHOOK] sync failed (${response.status}) for organization ${payload.organization_id}:`,
        body || response.statusText
      )
      return {
        ok: false,
        error: `New app returned ${response.status}: ${body || response.statusText}`,
        ...summary,
      }
    }

    console.log(
      `[CUSTOMER WEBHOOK] sync sent for organization ${payload.organization_id} (customer_id=${payload.customer_id}, contacts=${summary.contacts_synced}, passwords=${summary.passwords_synced}, locations=${summary.locations_synced})`
    )
    return { ok: true, ...summary }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[CUSTOMER WEBHOOK] sync error for organization ${payload.organization_id}:`,
      message
    )
    return { ok: false, error: message, ...summary }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Awaited dealer + contacts + locations + password sync to the new app.
 * Never throws.
 */
export async function syncCustomerBridgeNow(
  params: CustomerBridgeSyncParams
): Promise<BridgeSyncResult> {
  try {
    if (!params.userId && !params.organizationId) {
      return { ok: false, error: 'Customer id is required.' }
    }

    const secret = getWebhookSecret()
    if (!secret) {
      console.warn(
        '[CUSTOMER WEBHOOK] ORDER_WEBHOOK_ADMIN_SECRET is not set; skipping customer webhook'
      )
      return { ok: false, error: 'ORDER_WEBHOOK_ADMIN_SECRET is not set.' }
    }

    const payload = await buildCustomerWebhookPayload(params, secret)
    if (!payload) {
      console.warn(
        `[CUSTOMER WEBHOOK] No payload for user=${params.userId ?? 'none'} org=${params.organizationId ?? 'none'}`
      )
      return { ok: false, error: 'Could not build a customer payload for this dealer.' }
    }

    return postCustomerWebhook(payload)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[CUSTOMER WEBHOOK] syncCustomerBridgeNow error:', message)
    return { ok: false, error: message }
  }
}

/** Fire-and-forget — never throws; does not block the caller. */
export function notifyCustomerBridge(params: CustomerBridgeSyncParams): void {
  setImmediate(() => {
    void syncCustomerBridgeNow(params)
  })
}
