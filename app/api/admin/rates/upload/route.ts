import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { requireAdmin } from '@/lib/middleware/auth'
import { RateSourceType } from '@prisma/client'
import { syncCarrierFuelSurchargeFromRate } from '@/lib/admin/carrierFuelSurcharge'
import { syncRateBridgeOnLaneChange } from '@/lib/services/rate-webhook-service'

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

type FieldKey =
  | 'carrierName'
  | 'pickupLocation'
  | 'dropLocation'
  | 'vehicleType'
  | 'equipmentType'
  | 'basePrice'
  | 'fuelSurcharge'
  | 'totalRate'
  | 'validUntil'

type FieldMapping = Partial<Record<FieldKey, string>>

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

/** Parse CSV line respecting quoted fields */
function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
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
  if (current.length > 0) result.push(current.trim())
  return result
}

function unquote(s: string): string {
  const t = (s ?? '').trim()
  if (t.startsWith('"') && t.endsWith('"') && t.length >= 2) {
    return t.slice(1, -1).replace(/""/g, '"')
  }
  return t
}

function getByMapping(cols: string[], headerIndex: Map<string, number>, mapping: FieldMapping, key: FieldKey): string {
  const header = mapping[key]
  if (!header) return ''
  const idx = headerIndex.get(header)
  if (idx === undefined) return ''
  return unquote(cols[idx] ?? '')
}

/**
 * Parse CSV into rate rows.
 * When fixedCarrierName is set: expect 8 columns (no carrier) - Pickup, Drop, Vehicle, Equipment, Base, Fuel, Total, Valid Until.
 * Otherwise: expect 9 columns - Carrier Name, Pickup, Drop, Vehicle, Equipment, Base, Fuel, Total, Valid Until.
 */
function parseCsv(content: string, fixedCarrierName?: string): ParsedRateRow[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length <= 1) return []

  const dataLines = lines.slice(1)
  const rows: ParsedRateRow[] = []
  const hasCarrierColumn = fixedCarrierName === undefined || fixedCarrierName === ''
  const minCols = hasCarrierColumn ? 9 : 8

  for (const line of dataLines) {
    const cols = parseCsvLine(line)

    if (cols.length < minCols) {
      console.warn(`Skipping malformed CSV line (expected >= ${minCols} columns):`, line)
      continue
    }

    // When fixedCarrierName is set: accept 8 cols (no carrier) or 9 cols (carrier column ignored)
    const off = hasCarrierColumn ? 0 : (cols.length >= 9 ? 1 : 0)
    const carrierName = hasCarrierColumn ? cols[0].trim() : (fixedCarrierName ?? '').trim()
    const pickupLocation = (hasCarrierColumn ? cols[1] : cols[0 + off])?.trim() ?? ''
    const dropLocation = (hasCarrierColumn ? cols[2] : cols[1 + off])?.trim() ?? ''
    const vehicleType = (hasCarrierColumn ? cols[3] : cols[2 + off])?.trim() ?? ''
    const equipmentType = (hasCarrierColumn ? cols[4] : cols[3 + off])?.trim() ?? ''
    const basePrice = Number(hasCarrierColumn ? cols[5] : cols[4 + off])
    const fuelSurcharge = Number(hasCarrierColumn ? cols[6] : cols[5 + off])
    const totalRate = Number(hasCarrierColumn ? cols[7] : cols[6 + off])
    const validUntilRaw = (hasCarrierColumn ? cols[8] : cols[7 + off] ?? '').trim()

    const { city: pickupCity, state: pickupState } = splitLocation(pickupLocation)
    const { city: dropCity, state: dropState } = splitLocation(dropLocation)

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
      if (!Number.isNaN(d.getTime())) validUntil = d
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

/** Parse CSV using a header-based mapping (field mapping scenario). */
function parseCsvWithMapping(content: string, mapping: FieldMapping, fixedCarrierName?: string): ParsedRateRow[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length <= 1) return []

  const headers = parseCsvLine(lines[0]).map((h) => unquote(h).trim())
  const headerIndex = new Map<string, number>()
  headers.forEach((h, i) => headerIndex.set(h, i))

  const rows: ParsedRateRow[] = []
  const dataLines = lines.slice(1)

  for (const line of dataLines) {
    const cols = parseCsvLine(line)

    const carrierName = fixedCarrierName
      ? fixedCarrierName.trim()
      : getByMapping(cols, headerIndex, mapping, 'carrierName').trim()

    const pickupLocation = getByMapping(cols, headerIndex, mapping, 'pickupLocation').trim()
    const dropLocation = getByMapping(cols, headerIndex, mapping, 'dropLocation').trim()
    const vehicleType = getByMapping(cols, headerIndex, mapping, 'vehicleType').trim()
    const equipmentType = getByMapping(cols, headerIndex, mapping, 'equipmentType').trim()

    const basePriceRaw = getByMapping(cols, headerIndex, mapping, 'basePrice')
    const fuelRaw = getByMapping(cols, headerIndex, mapping, 'fuelSurcharge')
    const totalRaw = getByMapping(cols, headerIndex, mapping, 'totalRate')
    const validUntilRaw = getByMapping(cols, headerIndex, mapping, 'validUntil').trim()

    const basePrice = Number(basePriceRaw)
    const fuelSurcharge = Number(fuelRaw)
    const totalRate = Number(totalRaw)

    const { city: pickupCity, state: pickupState } = splitLocation(pickupLocation)
    const { city: dropCity, state: dropState } = splitLocation(dropLocation)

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
      if (!Number.isNaN(d.getTime())) validUntil = d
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

function rateKey(carrierName: string, fromCity: string, fromState: string, toCity: string, toState: string, vehicleType: string | null): string {
  return `${carrierName}|${fromCity}|${fromState}|${toCity}|${toState}|${vehicleType ?? ''}`
}

async function updatedByDisplay(): Promise<string> {
  try {
    const { user } = await getAuth()
    if (user?.firstName || user?.lastName) {
      return [user.firstName, user.lastName].filter(Boolean).join(' ').trim()
    }
    if (user?.email) return user.email
  } catch {
    // ignore
  }
  return 'System'
}

/**
 * Upload flow (chunked, not one bulk):
 * 1. Parse CSV → rows in memory.
 * 2. Resolve carriers once; build existing-rate lookup by carrier+route+vehicle.
 * 3. For each row: if existing rate → update (and record rate change history if base/fuel/total changed); else → create.
 * 4. Insert new rates in chunks; perform updates one-by-one with history.
 */
export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req)
  if (authError) return authError

  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { success: false, error: 'Missing CSV file in "file" field' },
        { status: 400 },
      )
    }

    const text = await file.text()
    const fixedCarrierName = formData.get('carrier_name')?.toString()?.trim() || undefined
    const fixedCarrierId = formData.get('carrier_id')?.toString()?.trim() || undefined
    let parsedRows: ParsedRateRow[] = []
    const mappingRaw = formData.get('mapping')?.toString()
    if (mappingRaw) {
      try {
        const mapping = JSON.parse(mappingRaw) as FieldMapping
        parsedRows = parseCsvWithMapping(text, mapping, fixedCarrierName)
      } catch (e) {
        console.warn('Invalid mapping JSON; falling back to default CSV parsing')
        parsedRows = parseCsv(text, fixedCarrierName)
      }
    } else {
      parsedRows = parseCsv(text, fixedCarrierName)
    }

    if (parsedRows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid rows found in CSV' },
        { status: 400 },
      )
    }

    const updatedBy = await updatedByDisplay()

    // Carrier resolution: when fixed carrier_id/name (upload from carrier page), use them; else resolve by name from CSV.
    const uniqueCsvCarrierNames = Array.from(new Set(parsedRows.map((r) => r.carrierName.trim()).filter(Boolean)))
    const carrierIdByCsvName = new Map<string, string>()
    const carrierNameByCsvName = new Map<string, string>()
    const resolvedCarrierNames = new Set<string>()

    if (fixedCarrierId && fixedCarrierName && uniqueCsvCarrierNames.length > 0) {
      for (const csvName of uniqueCsvCarrierNames) {
        carrierIdByCsvName.set(csvName, fixedCarrierId)
        carrierNameByCsvName.set(csvName, fixedCarrierName)
        resolvedCarrierNames.add(fixedCarrierName)
      }
    } else if (uniqueCsvCarrierNames.length > 0) {
      const carriers = await prisma.carrier.findMany({
        where: ({
          OR: uniqueCsvCarrierNames.map((name) => ({
            name: { equals: name, mode: 'insensitive' },
          })),
          deletedAt: null,
        } as any),
        select: { id: true, name: true },
      })
      const carrierByNormalizedName = new Map<string, { id: string; name: string }>()
      for (const c of carriers) {
        carrierByNormalizedName.set(c.name.toLowerCase().trim(), c)
      }
      for (const csvName of uniqueCsvCarrierNames) {
        const normalized = csvName.toLowerCase().trim()
        const match = carrierByNormalizedName.get(normalized)
        if (match) {
          carrierIdByCsvName.set(csvName, match.id)
          carrierNameByCsvName.set(csvName, match.name)
          resolvedCarrierNames.add(match.name)
        } else {
          carrierNameByCsvName.set(csvName, csvName)
          resolvedCarrierNames.add(csvName)
        }
      }
    }

    // Load existing rates for these carriers; key by carrier+route+vehicle for match
    const existingRatesList = resolvedCarrierNames.size > 0
      ? await prisma.rate.findMany({
          where: ({ carrierName: { in: Array.from(resolvedCarrierNames) }, deletedAt: null } as any),
          select: {
            id: true,
            rateId: true,
            carrierName: true,
            fromCity: true,
            fromState: true,
            toCity: true,
            toState: true,
            vehicleType: true,
            basePrice: true,
            fuelSurcharge: true,
            totalRate: true,
          },
        })
      : []
    const existingByKey = new Map<string, (typeof existingRatesList)[0]>()
    for (const r of existingRatesList) {
      const key = rateKey(r.carrierName, r.fromCity, r.fromState, r.toCity, r.toState, r.vehicleType)
      existingByKey.set(key, r)
    }

    const firstFuelByResolvedName = new Map<string, number>()
    const carrierIdByResolvedName = new Map<string, string>()
    for (const row of parsedRows) {
      const csvName = row.carrierName.trim()
      const resolvedName = carrierNameByCsvName.get(csvName) ?? csvName
      if (!firstFuelByResolvedName.has(resolvedName)) {
        firstFuelByResolvedName.set(resolvedName, row.fuelSurcharge)
      }
      const cid = carrierIdByCsvName.get(csvName)
      if (cid && !carrierIdByResolvedName.has(resolvedName)) {
        carrierIdByResolvedName.set(resolvedName, cid)
      }
    }
    const { user } = await getAuth()
    const uploadUserId =
      user?.id != null ? parseInt(String(user.id), 10) : undefined
    for (const [resolvedName, fuel] of firstFuelByResolvedName) {
      await syncCarrierFuelSurchargeFromRate({
        carrierId: carrierIdByResolvedName.get(resolvedName) ?? undefined,
        carrierName: resolvedName,
        incomingFuelSurchargePercent: fuel,
        updatedByDisplay: updatedBy,
        userId: Number.isNaN(uploadUserId as number) ? undefined : (uploadUserId as number),
      })
    }

    const geoCache = new Map<string, GeocodeResult | null>()

    type RateRecord = {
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
    }

    const rateRecords: RateRecord[] = []
    const updates: Array<{
      rate: (typeof existingRatesList)[0]
      row: ParsedRateRow
      carrierId?: string
      carrierName: string
      fromAddress: string
      toAddress: string
      fromCityLat: number | null
      fromCityLng: number | null
      toCityLat: number | null
      toCityLng: number | null
      equipmentType: string
      validUntil: Date | null
    }> = []

    for (const row of parsedRows) {
      const pickupLocation = `${row.pickupCity}, ${row.pickupState}`
      const dropLocation = `${row.dropCity}, ${row.dropState}`

      const [fromGeo, toGeo] = await Promise.all([
        geocodeLocation(pickupLocation, geoCache),
        geocodeLocation(dropLocation, geoCache),
      ])

      const csvCarrierName = row.carrierName.trim()
      const carrierId = carrierIdByCsvName.get(csvCarrierName) ?? undefined
      const carrierName = carrierNameByCsvName.get(csvCarrierName) ?? csvCarrierName
      const vehicleTypeVal = row.vehicleType?.trim() || null
      const key = rateKey(carrierName, row.pickupCity, row.pickupState, row.dropCity, row.dropState, vehicleTypeVal)
      const existing = existingByKey.get(key)

      if (existing) {
        updates.push({
          rate: existing,
          row,
          carrierId,
          carrierName,
          fromAddress: pickupLocation,
          toAddress: dropLocation,
          fromCityLat: fromGeo ? fromGeo.lat : null,
          fromCityLng: fromGeo ? fromGeo.lng : null,
          toCityLat: toGeo ? toGeo.lat : null,
          toCityLng: toGeo ? toGeo.lng : null,
          equipmentType: row.equipmentType,
          validUntil: row.validUntil,
        })
        continue
      }

      rateRecords.push({
        rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        carrierId,
        carrierName,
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
        vehicleType: vehicleTypeVal,
        equipmentType: row.equipmentType,
        basePrice: row.basePrice,
        fuelSurcharge: row.fuelSurcharge,
        totalRate: row.totalRate,
        validUntil: row.validUntil,
      })
    }

    let updatedCount = 0
    for (const u of updates) {
      const prevBase = Number(u.rate.basePrice)
      const prevFuel = Number(u.rate.fuelSurcharge)
      const prevTotal = Number(u.rate.totalRate)
      const newBase = u.row.basePrice
      const newFuel = u.row.fuelSurcharge
      const newTotal = u.row.totalRate
      const priceChanged = prevBase !== newBase || prevFuel !== newFuel || prevTotal !== newTotal

      await prisma.rate.update({
        where: { id: u.rate.id },
        data: {
          fromAddress: u.fromAddress,
          toAddress: u.toAddress,
          fromCityLat: u.fromCityLat,
          fromCityLng: u.fromCityLng,
          toCityLat: u.toCityLat,
          toCityLng: u.toCityLng,
          equipmentType: u.equipmentType,
          basePrice: newBase,
          fuelSurcharge: newFuel,
          totalRate: newTotal,
          validUntil: u.validUntil,
        },
      })

      if (priceChanged) {
        await prisma.rateChangeHistory.create({
          data: {
            rateId: u.rate.rateId,
            carrierName: u.carrierName,
            fromCity: u.rate.fromCity,
            fromState: u.rate.fromState,
            toCity: u.rate.toCity,
            toState: u.rate.toState,
            vehicleType: u.rate.vehicleType,
            prevBasePrice: prevBase,
            newBasePrice: newBase,
            prevFuelSurcharge: prevFuel,
            newFuelSurcharge: newFuel,
            prevTotalRate: prevTotal,
            newTotalRate: newTotal,
            updatedBy,
          },
        })
      }
      updatedCount++
    }

    const UPLOAD_CHUNK_SIZE = 100
    const UPLOAD_CHUNK_DELAY_MS = 80

    for (let i = 0; i < rateRecords.length; i += UPLOAD_CHUNK_SIZE) {
      const chunk = rateRecords.slice(i, i + UPLOAD_CHUNK_SIZE)
      await prisma.rate.createMany({ data: chunk })
      if (i + UPLOAD_CHUNK_SIZE < rateRecords.length && UPLOAD_CHUNK_DELAY_MS > 0) {
        await new Promise((r) => setTimeout(r, UPLOAD_CHUNK_DELAY_MS))
      }
    }

    const laneKeys = new Map<
      string,
      {
        pickupCity: string
        pickupProvince: string
        deliveryCity: string
        deliveryProvince: string
        action: 'create' | 'update'
      }
    >()
    const addLane = (
      pickupCity: string,
      pickupProvince: string,
      deliveryCity: string,
      deliveryProvince: string,
      action: 'create' | 'update'
    ) => {
      const key = `${pickupCity}|${pickupProvince}|${deliveryCity}|${deliveryProvince}`.toLowerCase()
      const existing = laneKeys.get(key)
      if (!existing) {
        laneKeys.set(key, {
          pickupCity,
          pickupProvince,
          deliveryCity,
          deliveryProvince,
          action,
        })
        return
      }
      if (existing.action === 'update' && action === 'create') {
        existing.action = 'create'
      }
    }
    for (const record of rateRecords) {
      addLane(
        record.fromCity,
        record.fromState,
        record.toCity,
        record.toState,
        'create'
      )
    }
    for (const u of updates) {
      addLane(
        u.rate.fromCity,
        u.rate.fromState,
        u.rate.toCity,
        u.rate.toState,
        'update'
      )
    }
    for (const lane of laneKeys.values()) {
      await syncRateBridgeOnLaneChange(lane)
    }

    return NextResponse.json({
      success: true,
      created_count: rateRecords.length,
      updated_count: updatedCount,
    })
  } catch (error: any) {
    console.error('Error processing rates upload:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Internal server error' },
      { status: 500 },
    )
  }
}

