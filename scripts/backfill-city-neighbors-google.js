/* eslint-disable no-console */
const fs = require("fs")
const path = require("path")
const { PrismaClient } = require("@prisma/client")

const MIN_DISTANCE_KM = Number(process.env.CITY_NEIGHBOR_MIN_KM || 30)
const MAX_DISTANCE_KM = Number(process.env.CITY_NEIGHBOR_MAX_KM || 40)
const SEARCH_RADIUS_METERS = Math.round(MAX_DISTANCE_KM * 1000)
const COUNTRY_FALLBACK = "CA"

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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function toRadians(deg) {
  return (deg * Math.PI) / 180
}

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function parseAddressComponent(components, type) {
  const match = components.find((c) => c.types.includes(type))
  return match ? match.short_name || match.long_name : null
}

async function fetchNearbyCities({ lat, lng, apiKey, pageToken }) {
  const params = new URLSearchParams({
    location: `${lat},${lng}`,
    radius: `${SEARCH_RADIUS_METERS}`,
    key: apiKey,
    keyword: "city",
    language: "en",
  })
  if (pageToken) params.set("pagetoken", pageToken)

  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params.toString()}`
  const response = await fetch(url)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(`Nearby Search HTTP ${response.status}`)
  }
  if (data.status && !["OK", "ZERO_RESULTS"].includes(data.status)) {
    throw new Error(`Nearby Search failed: ${data.status}`)
  }
  return data
}

async function fetchGeocodeByPlaceId(placeId, apiKey) {
  const params = new URLSearchParams({
    place_id: placeId,
    key: apiKey,
    language: "en",
  })
  const url = `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`
  const response = await fetch(url)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(`Geocode HTTP ${response.status}`)
  }
  if (data.status && !["OK", "ZERO_RESULTS"].includes(data.status)) {
    throw new Error(`Geocode failed: ${data.status}`)
  }
  return data
}

async function upsertCity(prisma, city) {
  return prisma.city.upsert({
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
      latitude: city.latitude,
      longitude: city.longitude,
      isActive: true,
    },
    update: {
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      isActive: true,
    },
  })
}

async function main() {
  loadEnvFile(".env")
  loadEnvFile(".env.local")

  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  if (!apiKey) {
    throw new Error("Missing GOOGLE_MAPS_API_KEY (or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)")
  }

  const prisma = new PrismaClient()

  try {
    const baseCities = await prisma.city.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        stateCode: true,
        countryCode: true,
        latitude: true,
        longitude: true,
      },
      orderBy: [{ stateCode: "asc" }, { name: "asc" }],
    })

    console.log(`Loaded ${baseCities.length} active cities`)
    let totalNeighborsStored = 0
    let totalCitiesDiscovered = 0

    for (const origin of baseCities) {
      const originLat = Number(origin.latitude)
      const originLng = Number(origin.longitude)
      const seenPlaceIds = new Set()
      let nextPageToken = null
      let pageCount = 0

      do {
        if (nextPageToken) {
          // Google requires a short delay before next_page_token becomes valid.
          await sleep(1800)
        }

        const nearby = await fetchNearbyCities({
          lat: originLat,
          lng: originLng,
          apiKey,
          pageToken: nextPageToken,
        })

        pageCount += 1
        nextPageToken = nearby.next_page_token || null

        for (const place of nearby.results || []) {
          if (!place.place_id || seenPlaceIds.has(place.place_id)) continue
          seenPlaceIds.add(place.place_id)

          const placeLat = place.geometry?.location?.lat
          const placeLng = place.geometry?.location?.lng
          if (typeof placeLat !== "number" || typeof placeLng !== "number") continue

          const distanceKm = haversineDistanceKm(originLat, originLng, placeLat, placeLng)
          if (distanceKm < MIN_DISTANCE_KM || distanceKm > MAX_DISTANCE_KM) continue

          const geocode = await fetchGeocodeByPlaceId(place.place_id, apiKey)
          const result = geocode.results?.[0]
          if (!result) continue

          const components = result.address_components || []
          const cityName =
            parseAddressComponent(components, "locality") ||
            parseAddressComponent(components, "postal_town") ||
            parseAddressComponent(components, "administrative_area_level_2")
          const stateCode = parseAddressComponent(components, "administrative_area_level_1")
          const countryCode = parseAddressComponent(components, "country") || COUNTRY_FALLBACK

          if (!cityName || !stateCode) continue

          const normalizedName = normalizeCityName(cityName)
          if (!normalizedName) continue

          // Skip self matches.
          if (
            normalizedName === normalizeCityName(origin.name) &&
            stateCode.toUpperCase() === origin.stateCode.toUpperCase() &&
            countryCode.toUpperCase() === origin.countryCode.toUpperCase()
          ) {
            continue
          }

          const neighborCity = await upsertCity(prisma, {
            name: cityName,
            stateCode: stateCode.toUpperCase(),
            countryCode: countryCode.toUpperCase(),
            normalizedName,
            latitude: placeLat,
            longitude: placeLng,
          })
          totalCitiesDiscovered += 1

          await prisma.cityNeighbor.upsert({
            where: {
              unique_city_neighbor_pair: {
                cityId: origin.id,
                neighborCityId: neighborCity.id,
              },
            },
            create: {
              cityId: origin.id,
              neighborCityId: neighborCity.id,
              distanceKm: Number(distanceKm.toFixed(3)),
            },
            update: {
              distanceKm: Number(distanceKm.toFixed(3)),
            },
          })

          // Store reverse relation too to simplify querying from either side.
          await prisma.cityNeighbor.upsert({
            where: {
              unique_city_neighbor_pair: {
                cityId: neighborCity.id,
                neighborCityId: origin.id,
              },
            },
            create: {
              cityId: neighborCity.id,
              neighborCityId: origin.id,
              distanceKm: Number(distanceKm.toFixed(3)),
            },
            update: {
              distanceKm: Number(distanceKm.toFixed(3)),
            },
          })
          totalNeighborsStored += 2

          await sleep(120)
        }

        await sleep(250)
      } while (nextPageToken && pageCount < 3)

      console.log(`Processed origin city: ${origin.name}, ${origin.stateCode}`)
    }

    console.log("City neighbor backfill complete")
    console.log(`- Distance band: ${MIN_DISTANCE_KM}-${MAX_DISTANCE_KM} km`)
    console.log(`- Approx discovered/updated city records: ${totalCitiesDiscovered}`)
    console.log(`- Neighbor relations upserted (including reverse): ${totalNeighborsStored}`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error("City neighbor backfill failed:", error)
  process.exit(1)
})

