import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/middleware/auth"

type MatchType = "exact" | "near" | "reverse"

function normalizeCity(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function cityKey(city: string) {
  return normalizeCity(city)
}

export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    // Local type guard: current TS Prisma typings in this workspace are stale/mismatched.
    // Runtime client is valid; cast here to unblock compilation.
    const db = prisma as any

    const { searchParams } = new URL(request.url)
    const pickupCity = (searchParams.get("pickup_city") || "").trim()
    const pickupState = (searchParams.get("pickup_state") || "").trim() // optional; matching is city-only
    const deliveryCity = (searchParams.get("delivery_city") || "").trim()
    const deliveryState = (searchParams.get("delivery_state") || "").trim() // optional; matching is city-only
    const vehicleType = (searchParams.get("vehicle_type") || "").trim()
    const minKm = Number(searchParams.get("min_km") || 30)
    const maxKm = Number(searchParams.get("max_km") || 40)
    const limit = Math.max(1, Math.min(50, Number(searchParams.get("limit") || 8)))

    if (!pickupCity || !deliveryCity) {
      return NextResponse.json(
        { success: false, error: "pickup/delivery city are required" },
        { status: 400 }
      )
    }

    const pickupNormalized = normalizeCity(pickupCity)
    const deliveryNormalized = normalizeCity(deliveryCity)

    const pickupDistanceMap = new Map<string, number>()
    const deliveryDistanceMap = new Map<string, number>()

    // City-only matching: we ignore state codes for tagging.
    // If the same city name exists in multiple provinces, we merge neighbors and keep the smallest distance.
    const [pickupCityCandidates, deliveryCityCandidates] = await Promise.all([
      db.city.findMany({
        where: { normalizedName: pickupNormalized, countryCode: "CA" },
        select: {
          neighborsFrom: {
            where: {
              distanceKm: { gte: minKm, lte: maxKm },
            },
            select: {
              distanceKm: true,
              neighborCity: { select: { name: true } },
            },
          },
        },
      }),
      db.city.findMany({
        where: { normalizedName: deliveryNormalized, countryCode: "CA" },
        select: {
          neighborsFrom: {
            where: {
              distanceKm: { gte: minKm, lte: maxKm },
            },
            select: {
              distanceKm: true,
              neighborCity: { select: { name: true } },
            },
          },
        },
      }),
    ])

    for (const c of pickupCityCandidates) {
      for (const n of c.neighborsFrom || []) {
        const key = cityKey(n.neighborCity.name)
        const distance = Number(n.distanceKm)
        const prev = pickupDistanceMap.get(key)
        if (prev == null || distance < prev) pickupDistanceMap.set(key, distance)
      }
    }

    for (const c of deliveryCityCandidates) {
      for (const n of c.neighborsFrom || []) {
        const key = cityKey(n.neighborCity.name)
        const distance = Number(n.distanceKm)
        const prev = deliveryDistanceMap.get(key)
        if (prev == null || distance < prev) deliveryDistanceMap.set(key, distance)
      }
    }

    const rates = await db.rate.findMany({
      where: {
        deletedAt: null,
        isDisabled: false,
        ...(vehicleType
          ? { vehicleType: { contains: vehicleType, mode: "insensitive" } }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 400,
      select: {
        id: true,
        carrierId: true,
        carrierName: true,
        fromCity: true,
        fromState: true,
        toCity: true,
        toState: true,
        vehicleType: true,
        equipmentType: true,
        basePrice: true,
        fuelSurcharge: true,
        totalRate: true,
        updatedAt: true,
      },
    })

    const scored = rates
      .map((rate: any) => {
        const fromKey = cityKey(rate.fromCity)
        const toKey = cityKey(rate.toCity)

        const isExact =
          fromKey === pickupNormalized && toKey === deliveryNormalized
        const isReverse =
          fromKey === deliveryNormalized && toKey === pickupNormalized

        // For NEAR matches, only show true neighbor distance values from city_neighbors.
        // Do not force 0 for exact-side equality, which makes Near cards misleading.
        const pickupDistanceKm = pickupDistanceMap.get(fromKey) ?? null
        const dropoffDistanceKm = deliveryDistanceMap.get(toKey) ?? null

        const isNear = !isExact && !isReverse && (pickupDistanceKm !== null || dropoffDistanceKm !== null)
        const matchType: MatchType | null = isExact ? "exact" : isReverse ? "reverse" : isNear ? "near" : null

        if (!matchType) return null

        const rank = matchType === "exact" ? 0 : matchType === "near" ? 1 : 2

        return {
          rank,
          updatedAtMs: new Date(rate.updatedAt).getTime(),
          payload: {
            id: rate.id,
            carrierId: rate.carrierId,
            carrierName: rate.carrierName,
            totalRate: Number(rate.totalRate),
            basePrice: Number(rate.basePrice),
            fuelSurcharge: Number(rate.fuelSurcharge),
            vehicleType: rate.vehicleType || "N/A",
            equipmentType: rate.equipmentType || "N/A",
            from: `${rate.fromCity}, ${rate.fromState}`,
            to: `${rate.toCity}, ${rate.toState}`,
            updatedAt: rate.updatedAt.toISOString(),
            matchType,
            pickupDistanceKm,
            dropoffDistanceKm,
          },
        }
      })
      .filter(Boolean) as Array<{ rank: number; updatedAtMs: number; payload: any }>

    scored.sort((a, b) => (a.rank === b.rank ? b.updatedAtMs - a.updatedAtMs : a.rank - b.rank))

    return NextResponse.json({
      success: true,
      data: {
        signals: scored.slice(0, limit).map((s) => s.payload),
      },
    })
  } catch (error) {
    console.error("Error fetching rate signals:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch rate signals",
      },
      { status: 500 }
    )
  }
}

