import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { RateSourceType } from '@prisma/client'

interface ParsedRateRow {
  carrierName: string
  pickupCity: string
  pickupState: string
  dropCity: string
  dropState: string
  vehicleType: string
  equipmentType: string
  basePrice: number
  fuelSurcharge: number
  totalRate: number
  validUntil: Date | null
}

interface GeocodeResult {
  lat: number
  lng: number
}

function splitLocation(location: string): { city: string; state: string } {
  const parts = location.split(',')
  if (parts.length < 2) {
    return { city: location.trim(), state: '' }
  }

  const state = parts[parts.length - 1].trim()
  const city = parts.slice(0, parts.length - 1).join(',').trim()

  return { city, state }
}

// Throttle: avoid bursting Google Geocoding API (rate limits / ECONNRESET)
const GEOCODE_DELAY_MS = 120
let lastGeocodeCall = 0

async function geocodeLocation(
  location: string,
  cache: Map<string, GeocodeResult | null>,
): Promise<GeocodeResult | null> {
  if (cache.has(location)) {
    return cache.get(location) ?? null
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY
  if (!apiKey) {
    console.warn('GOOGLE_MAPS_API_KEY is not set, skipping geocoding')
    cache.set(location, null)
    return null
  }

  try {
    const now = Date.now()
    const elapsed = now - lastGeocodeCall
    if (lastGeocodeCall > 0 && elapsed < GEOCODE_DELAY_MS) {
      await new Promise((r) => setTimeout(r, GEOCODE_DELAY_MS - elapsed))
    }
    lastGeocodeCall = Date.now()

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${apiKey}`
    const res = await fetch(url)

    if (!res.ok) {
      console.error('Geocoding request failed with status', res.status)
      return null
    }

    const data = await res.json()

    if (!data.results?.length) {
      console.warn('No geocoding results for location:', location)
      cache.set(location, null)
      return null
    }

    const loc = data.results[0].geometry.location
    if (typeof loc.lat !== 'number' || typeof loc.lng !== 'number') {
      cache.set(location, null)
      return null
    }

    const result: GeocodeResult = { lat: loc.lat, lng: loc.lng }
    cache.set(location, result)
    return result
  } catch (err) {
    console.error('Error during geocoding:', err)
    cache.set(location, null)
    return null
  }
}

function parseCsv(content: string): ParsedRateRow[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length <= 1) return []

  // Skip header (first line). Expected columns:
  // Carrier Name, Pickup Location, Drop Location, Vehicle Type, Equipment Type,
  // Base Price, Fuel Surcharge, Total Rate, Valid Until
  const dataLines = lines.slice(1)
  const rows: ParsedRateRow[] = []

  // Minimal CSV line parser that respects double-quoted fields
  const parseCsvLine = (line: string): string[] => {
    const result: string[] = []
    let current = ''
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]

      if (char === '"') {
        // Handle escaped double quote ("")
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }

    if (current.length > 0) {
      result.push(current.trim())
    }

    return result
  }

  for (const line of dataLines) {
    const cols = parseCsvLine(line)

    if (cols.length < 9) {
      console.warn('Skipping malformed CSV line (expected >= 9 columns):', line)
      continue
    }

    const carrierName = cols[0].trim()
    const pickupLocation = cols[1].trim()
    const dropLocation = cols[2].trim()
    const vehicleType = cols[3].trim()
    const equipmentType = cols[4].trim()

    const basePrice = Number(cols[5])
    const fuelSurcharge = Number(cols[6])
    const totalRate = Number(cols[7])
    const validUntilRaw = cols[8].trim()

    const { city: pickupCity, state: pickupState } = splitLocation(pickupLocation)
    const { city: dropCity, state: dropState } = splitLocation(dropLocation)

    // Require key fields, but allow state to be empty if not provided
    if (!carrierName || !pickupCity || !dropCity || !equipmentType) {
      console.warn('Skipping CSV line with missing required fields:', line)
      continue
    }

    if (Number.isNaN(basePrice) || Number.isNaN(fuelSurcharge) || Number.isNaN(totalRate)) {
      console.warn('Skipping CSV line with invalid numeric values:', line)
      continue
    }

    let validUntil: Date | null = null
    if (validUntilRaw) {
      const d = new Date(validUntilRaw)
      if (!Number.isNaN(d.getTime())) {
        validUntil = d
      }
    }

    rows.push({
      carrierName,
      pickupCity,
      pickupState,
      dropCity,
      dropState,
      vehicleType,
      equipmentType,
      basePrice,
      fuelSurcharge,
      totalRate,
      validUntil,
    })
  }

  return rows
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'Missing CSV file in "file" field' },
        { status: 400 },
      )
    }

    const text = await file.text()
    const parsedRows = parseCsv(text)

    if (parsedRows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid rows found in CSV' },
        { status: 400 },
      )
    }

    // Preload carriers by name for optional carrierId resolution
    const carrierNames = Array.from(new Set(parsedRows.map((r) => r.carrierName)))
    const carriers = await prisma.carrier.findMany({
      where: {
        name: { in: carrierNames },
      },
      select: { id: true, name: true },
    })

    const carrierMap = new Map<string, string>()
    for (const c of carriers) {
      carrierMap.set(c.name, c.id)
    }

    // Geocode cache to avoid repeated external calls for the same city/state pair
    const geoCache = new Map<string, GeocodeResult | null>()

    // Prepare records for bulk insert
    const rateRecords: {
      rateId: string
      carrierId?: string
      carrierName: string
      sourceType: RateSourceType
      fromCity: string
      fromState: string
      fromAddress: string | null
      fromCityLat: number | null
      fromCityLng: number | null
      fromLat: number | null
      fromLng: number | null
      toCity: string
      toState: string
      toAddress: string | null
      toCityLat: number | null
      toCityLng: number | null
      toLat: number | null
      toLng: number | null
      vehicleType: string | null
      equipmentType: string
      basePrice: number
      fuelSurcharge: number
      totalRate: number
      validUntil: Date | null
    }[] = []

    for (const row of parsedRows) {
      const pickupLocation = `${row.pickupCity}, ${row.pickupState}`
      const dropLocation = `${row.dropCity}, ${row.dropState}`

      const [fromGeo, toGeo] = await Promise.all([
        geocodeLocation(pickupLocation, geoCache),
        geocodeLocation(dropLocation, geoCache),
      ])

      const carrierId = carrierMap.get(row.carrierName) || undefined

      rateRecords.push({
        rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        carrierId,
        carrierName: row.carrierName,
        sourceType: RateSourceType.PRICE_SHEET,
        fromCity: row.pickupCity,
        fromState: row.pickupState,
        fromAddress: pickupLocation,
        fromCityLat: fromGeo ? fromGeo.lat : null,
        fromCityLng: fromGeo ? fromGeo.lng : null,
        fromLat: null,
        fromLng: null,
        toCity: row.dropCity,
        toState: row.dropState,
        toAddress: dropLocation,
        toCityLat: toGeo ? toGeo.lat : null,
        toCityLng: toGeo ? toGeo.lng : null,
        toLat: null,
        toLng: null,
        vehicleType: row.vehicleType || null,
        equipmentType: row.equipmentType,
        basePrice: row.basePrice,
        fuelSurcharge: row.fuelSurcharge,
        totalRate: row.totalRate,
        validUntil: row.validUntil,
      })
    }

    // Bulk insert in chunks to avoid hitting parameter limits on very large CSVs
    const createdIds: string[] = []
    const chunkSize = 500

    for (let i = 0; i < rateRecords.length; i += chunkSize) {
      const chunk = rateRecords.slice(i, i + chunkSize)
      await prisma.rate.createMany({
        data: chunk,
      })
      // We don't get IDs from createMany; return count instead
    }

    return NextResponse.json({
      success: true,
      created_count: rateRecords.length,
      rate_ids: createdIds,
    })
  } catch (error: any) {
    console.error('Error processing rates upload:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Internal server error' },
      { status: 500 },
    )
  }
}

