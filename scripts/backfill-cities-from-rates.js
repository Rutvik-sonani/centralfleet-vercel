/* eslint-disable no-console */
const fs = require("fs")
const path = require("path")
const { PrismaClient } = require("@prisma/client")

function loadEnvFile(fileName) {
  const filePath = path.join(process.cwd(), fileName)
  if (!fs.existsSync(filePath)) return

  const raw = fs.readFileSync(filePath, "utf8")
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIndex = trimmed.indexOf("=")
    if (eqIndex <= 0) continue

    const key = trimmed.slice(0, eqIndex).trim()
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "")
    if (key && process.env[key] == null) {
      process.env[key] = value
    }
  }
}

function normalizeCityName(city) {
  return city
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function keyFor(city, state, countryCode) {
  return `${normalizeCityName(city)}|${state.toUpperCase()}|${countryCode.toUpperCase()}`
}

async function main() {
  // Ensure DATABASE_URL exists when running outside Next.js runtime.
  loadEnvFile(".env")
  loadEnvFile(".env.local")

  const prisma = new PrismaClient()

  try {
    console.log("Fetching rates for pickup/drop city extraction...")
    const rates = await prisma.rate.findMany({
      where: { deletedAt: null },
      select: {
        fromCity: true,
        fromState: true,
        fromCityLat: true,
        fromCityLng: true,
        toCity: true,
        toState: true,
        toCityLat: true,
        toCityLng: true,
      },
    })

    console.log(`Loaded ${rates.length} rates`)

    const cityMap = new Map()
    let skippedRows = 0

    for (const rate of rates) {
      const candidates = [
        {
          city: rate.fromCity,
          state: rate.fromState,
          lat: rate.fromCityLat,
          lng: rate.fromCityLng,
        },
        {
          city: rate.toCity,
          state: rate.toState,
          lat: rate.toCityLat,
          lng: rate.toCityLng,
        },
      ]

      for (const item of candidates) {
        const city = (item.city || "").trim()
        const state = (item.state || "").trim()
        if (!city || !state) {
          skippedRows += 1
          continue
        }

        // We do not currently store country in rates, use schema default assumption.
        const countryCode = "CA"
        const mapKey = keyFor(city, state, countryCode)

        const latNum = item.lat != null ? Number(item.lat) : null
        const lngNum = item.lng != null ? Number(item.lng) : null

        const existing = cityMap.get(mapKey)
        if (!existing) {
          cityMap.set(mapKey, {
            name: city,
            stateCode: state.toUpperCase(),
            countryCode,
            normalizedName: normalizeCityName(city),
            latitude: latNum,
            longitude: lngNum,
          })
          continue
        }

        // Keep first non-null lat/lng if previous entry did not have them.
        if (existing.latitude == null && latNum != null) existing.latitude = latNum
        if (existing.longitude == null && lngNum != null) existing.longitude = lngNum
      }
    }

    const uniqueCities = Array.from(cityMap.values())
    console.log(`Prepared ${uniqueCities.length} unique cities`)

    const existingCities = await prisma.city.findMany({
      select: { normalizedName: true, stateCode: true, countryCode: true },
    })
    const existingKeys = new Set(
      existingCities.map((c) => keyFor(c.normalizedName, c.stateCode, c.countryCode))
    )

    let inserted = 0
    let updated = 0
    let fallbackCoordsCount = 0

    for (const city of uniqueCities) {
      const hasCoords = city.latitude != null && city.longitude != null
      if (!hasCoords) fallbackCoordsCount += 1

      await prisma.city.upsert({
        where: {
          unique_city_normalized_state_country: {
            normalizedName: city.normalizedName,
            stateCode: city.stateCode,
            countryCode: city.countryCode,
          },
        },
        create: {
          name: city.name,
          stateCode: city.stateCode,
          countryCode: city.countryCode,
          normalizedName: city.normalizedName,
          // schema currently requires coordinates; fallback to 0,0 when missing.
          latitude: hasCoords ? city.latitude : 0,
          longitude: hasCoords ? city.longitude : 0,
          isActive: hasCoords,
        },
        update: {
          name: city.name,
          latitude: hasCoords ? city.latitude : 0,
          longitude: hasCoords ? city.longitude : 0,
          isActive: hasCoords,
        },
      })

      const recordKey = keyFor(city.normalizedName, city.stateCode, city.countryCode)
      if (existingKeys.has(recordKey)) {
        updated += 1
      } else {
        inserted += 1
        existingKeys.add(recordKey)
      }
    }

    console.log("Backfill complete")
    console.log(`- Inserted/updated records processed: ${uniqueCities.length}`)
    console.log(`- Missing city/state rows skipped: ${skippedRows}`)
    console.log(`- Cities without coordinates (stored inactive): ${fallbackCoordsCount}`)
    console.log(`- Inserted estimate: ${inserted}`)
    console.log(`- Updated estimate: ${updated}`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error("City backfill failed:", error)
  process.exit(1)
})

