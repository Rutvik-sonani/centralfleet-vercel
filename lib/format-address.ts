export type AddressFormatParts = {
  address?: string | null
  city?: string | null
  state?: string | null
  zip?: string | null
  country?: string | null
}

function cleanPart(v: unknown): string {
  if (v == null) return ''
  const s = String(v).trim()
  return s
}

/**
 * Formats an address like:
 * "123 Main St, Vancouver, BC, V6B 1A1, Canada"
 *
 * - Quotes/DB do not store pickup/delivery country, so we default to `Canada`.
 * - If any of the provided parts already contain "Canada", we avoid appending another country.
 */
export function formatAddressLine(parts: AddressFormatParts, fallbackCountry = 'Canada'): string {
  const address = cleanPart(parts.address)
  const city = cleanPart(parts.city)
  const state = cleanPart(parts.state)
  const zip = cleanPart(parts.zip)
  const providedCountry = cleanPart(parts.country)

  const combinedForInference = [address, city, state].filter(Boolean).join(' ')
  const alreadyHasCanada = /\bcanada\b/i.test(combinedForInference)

  const country = alreadyHasCanada ? '' : providedCountry || fallbackCountry

  const stateZip = [state, zip].filter(Boolean).join(' ')
  const resultParts = [address, city, stateZip, country].filter(Boolean)

  return resultParts.join(', ') || '—'
}

