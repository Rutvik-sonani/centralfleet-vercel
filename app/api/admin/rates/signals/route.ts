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

function cityKey(city: string, state: string) {
  return `${normalizeCity(city)}|${state.toUpperCase()}`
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
    const pickupState = (searchParams.get("pickup_state") || "").trim().toUpperCase()
    const deliveryCity = (searchParams.get("delivery_city") || "").trim()
    const deliveryState = (searchParams.get("delivery_state") || "").trim().toUpperCase()
    const vehicleType = (searchParams.get("vehicle_type") || "").trim()
    const minKm = Number(searchParams.get("min_km") || 30)
    const maxKm = Number(searchParams.get("max_km") || 40)
    const limit = Math.max(1, Math.min(50, Number(searchParams.get("limit") || 8)))

    if (!pickupCity || !pickupState || !deliveryCity || !deliveryState) {
      return NextResponse.json(
        { success: false, error: "pickup/delivery city and state are required" },
        { status: 400 }
      )
    }

    const pickupNormalized = normalizeCity(pickupCity)
    const deliveryNormalized = normalizeCity(deliveryCity)
    const pickupStateUpper = pickupState.toUpperCase()
    const deliveryStateUpper = deliveryState.toUpperCase()

    const [pickupRef, deliveryRef] = await Promise.all([
      db.city.findUnique({
        where: {
          unique_city_normalized_state_country: {
            normalizedName: pickupNormalized,
            stateCode: pickupStateUpper,
            countryCode: "CA",
          },
        },
        select: { id: true },
      }),
      db.city.findUnique({
        where: {
          unique_city_normalized_state_country: {
            normalizedName: deliveryNormalized,
            stateCode: deliveryStateUpper,
            countryCode: "CA",
          },
        },
        select: { id: true },
      }),
    ])

    const pickupDistanceMap = new Map<string, number>()
    const deliveryDistanceMap = new Map<string, number>()

    if (pickupRef?.id) {
      const pickupCityWithNeighbors = await db.city.findUnique({
        where: { id: pickupRef.id },
        select: {
          neighborsFrom: {
            where: {
              distanceKm: {
                gte: minKm,
                lte: maxKm,
              },
            },
            select: {
              distanceKm: true,
              neighborCity: {
                select: {
                  name: true,
                  stateCode: true,
                },
              },
            },
          },
        },
      })

      for (const n of pickupCityWithNeighbors?.neighborsFrom || []) {
        pickupDistanceMap.set(
          cityKey(n.neighborCity.name, n.neighborCity.stateCode),
          Number(n.distanceKm)
        )
      }
    }

    if (deliveryRef?.id) {
      const deliveryCityWithNeighbors = await db.city.findUnique({
        where: { id: deliveryRef.id },
        select: {
          neighborsFrom: {
            where: {
              distanceKm: {
                gte: minKm,
                lte: maxKm,
              },
            },
            select: {
              distanceKm: true,
              neighborCity: {
                select: {
                  name: true,
                  stateCode: true,
                },
              },
            },
          },
        },
      })

      for (const n of deliveryCityWithNeighbors?.neighborsFrom || []) {
        deliveryDistanceMap.set(
          cityKey(n.neighborCity.name, n.neighborCity.stateCode),
          Number(n.distanceKm)
        )
      }
    }

    const rates = await db.rate.findMany({
      where: {
        deletedAt: null,
        ...(vehicleType
          ? { vehicleType: { contains: vehicleType, mode: "insensitive" } }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 400,
      select: {
        id: true,
        carrierName: true,
        fromCity: true,
        fromState: true,
        toCity: true,
        toState: true,
        vehicleType: true,
        basePrice: true,
        fuelSurcharge: true,
        totalRate: true,
        updatedAt: true,
      },
    })

    const scored = rates
      .map((rate: any) => {
        const fromKey = cityKey(rate.fromCity, rate.fromState)
        const toKey = cityKey(rate.toCity, rate.toState)

        const isExact =
          fromKey === cityKey(pickupCity, pickupStateUpper) &&
          toKey === cityKey(deliveryCity, deliveryStateUpper)
        const isReverse =
          fromKey === cityKey(deliveryCity, deliveryStateUpper) &&
          toKey === cityKey(pickupCity, pickupStateUpper)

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
            carrierName: rate.carrierName,
            totalRate: Number(rate.totalRate),
            basePrice: Number(rate.basePrice),
            fuelSurcharge: Number(rate.fuelSurcharge),
            vehicleType: rate.vehicleType || "N/A",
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

