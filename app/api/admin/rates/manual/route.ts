import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { requireAdmin } from '@/lib/middleware/auth'
import { RateSourceType } from '@prisma/client'
import { syncCarrierFuelSurchargeFromRate } from '@/lib/admin/carrierFuelSurcharge'
import { syncRateBridgeOnLaneChange } from '@/lib/services/rate-webhook-service'

async function geocodeLocation(location: string): Promise<{ lat: number; lng: number } | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY
  if (!apiKey || !location?.trim()) return null
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location.trim())}&key=${apiKey}`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    const loc = data.results?.[0]?.geometry?.location
    if (typeof loc?.lat !== 'number' || typeof loc?.lng !== 'number') return null
    return { lat: loc.lat, lng: loc.lng }
  } catch {
    return null
  }
}

/** Parse "City, ST" into { city, state } */
function parseCityState(location: string): { city: string; state: string } {
  const trimmed = (location || '').trim()
  const commaIdx = trimmed.lastIndexOf(',')
  if (commaIdx === -1) {
    return { city: trimmed || 'Unknown', state: '' }
  }
  return {
    city: trimmed.slice(0, commaIdx).trim() || 'Unknown',
    state: trimmed.slice(commaIdx + 1).trim(),
  }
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

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const {
      carrierName,
      originCity,
      destinationCity,
      vehicleType,
      equipment,
      baseRate,
      fuelSurcharge,
      totalRate,
      validUntil,
      versioningMode,
      sourceRateId,
    } = body

    if (!carrierName || typeof carrierName !== 'string' || !carrierName.trim()) {
      return NextResponse.json({ error: 'Carrier name is required' }, { status: 400 })
    }
    if (!originCity || typeof originCity !== 'string') {
      return NextResponse.json({ error: 'Origin city/location is required' }, { status: 400 })
    }
    if (!destinationCity || typeof destinationCity !== 'string') {
      return NextResponse.json({ error: 'Destination city/location is required' }, { status: 400 })
    }
    const total = Number(totalRate)
    if (Number.isNaN(total) || total < 0) {
      return NextResponse.json({ error: 'Valid total rate is required' }, { status: 400 })
    }
    const validUntilDate = validUntil ? new Date(validUntil) : null
    if (validUntilDate && isNaN(validUntilDate.getTime())) {
      return NextResponse.json({ error: 'Valid until must be a valid date' }, { status: 400 })
    }

    const from = parseCityState(originCity)
    const to = parseCityState(destinationCity)
    const base = Number.isNaN(Number(baseRate)) ? total : Number(baseRate)
    const fuel = Number.isNaN(Number(fuelSurcharge)) ? 0 : Number(fuelSurcharge)
    const equipmentType = (equipment === 'enclosed' ? 'ENCLOSED' : 'OPEN') as string
    const carrierNameTrimmed = carrierName.trim()
    const vehicleTypeVal = (vehicleType || '').trim() || null
    const updatedBy = await updatedByDisplay()

    const carrier = await prisma.carrier.findFirst({
      where: { name: { equals: carrierNameTrimmed, mode: 'insensitive' } },
      select: { id: true, name: true },
    })
    if (carrier) {
      const { user } = await getAuth()
      const userId = user?.id != null ? parseInt(String(user.id), 10) : undefined
      await syncCarrierFuelSurchargeFromRate({
        carrierId: carrier.id,
        carrierName: carrier.name,
        incomingFuelSurchargePercent: fuel,
        updatedByDisplay: updatedBy,
        userId: Number.isNaN(userId as number) ? undefined : (userId as number),
      })
    }

    const [fromGeo, toGeo] = await Promise.all([
      geocodeLocation(originCity.trim()),
      geocodeLocation(destinationCity.trim()),
    ])

    const existing = await prisma.rate.findFirst({
      where: {
        ...(sourceRateId ? { id: String(sourceRateId) } : {}),
        carrierName: carrierNameTrimmed,
        fromCity: from.city,
        fromState: from.state,
        toCity: to.city,
        toState: to.state,
        vehicleType: vehicleTypeVal,
        deletedAt: null,
        isDisabled: false,
      } as any,
    })

    if (existing) {
      const prevBase = Number(existing.basePrice)
      const prevFuel = Number(existing.fuelSurcharge)
      const prevTotal = Number(existing.totalRate)
      const baseChanged = prevBase !== base || prevFuel !== fuel || prevTotal !== total
      const newBase = base
      const newFuel = fuel
      const newTotal = total

      if (versioningMode === 'historical_edit') {
        const newRate = await prisma.$transaction(async (tx) => {
          const created = await tx.rate.create({
            data: {
              rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
              carrierId: existing.carrierId,
              carrierName: carrierNameTrimmed,
              sourceType: RateSourceType.MANUAL_UPLOAD,
              fromCity: from.city,
              fromState: from.state,
              fromAddress: originCity.trim(),
              fromCityLat: fromGeo?.lat ?? undefined,
              fromCityLng: fromGeo?.lng ?? undefined,
              toCity: to.city,
              toState: to.state,
              toAddress: destinationCity.trim(),
              toCityLat: toGeo?.lat ?? undefined,
              toCityLng: toGeo?.lng ?? undefined,
              vehicleType: vehicleTypeVal,
              equipmentType: equipmentType || 'OPEN',
              basePrice: newBase,
              fuelSurcharge: newFuel,
              totalRate: newTotal,
              validUntil: validUntilDate,
              ...( { isDisabled: false } as any ),
            },
          })

          await tx.rate.update({
            where: { id: existing.id },
            data: {
              isDisabled: true,
              supersededByRateId: created.id,
              supersededAt: new Date(),
            } as any,
          })

          if (baseChanged) {
            await tx.rateChangeHistory.create({
              data: {
                rateId: existing.rateId,
                carrierName: carrierNameTrimmed,
                fromCity: from.city,
                fromState: from.state,
                toCity: to.city,
                toState: to.state,
                vehicleType: vehicleTypeVal,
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

          return created
        })

        if (existing.carrierId || carrier?.id) {
          await syncRateBridgeOnLaneChange({
            carrierId: existing.carrierId || carrier!.id,
            pickupCity: from.city,
            pickupProvince: from.state,
            deliveryCity: to.city,
            deliveryProvince: to.state,
            action: 'update',
            currentVehicleType: vehicleTypeVal,
            currentCarrierRate: newTotal,
          })
        }

        return NextResponse.json({
          success: true,
          rate_id: newRate.rateId,
          id: newRate.id,
          updated: true,
          versioned: true,
        })
      }

      const updated = await prisma.rate.update({
        where: { id: existing.id },
        data: {
          fromAddress: originCity.trim(),
          toAddress: destinationCity.trim(),
          fromCityLat: fromGeo?.lat ?? undefined,
          fromCityLng: fromGeo?.lng ?? undefined,
          toCityLat: toGeo?.lat ?? undefined,
          toCityLng: toGeo?.lng ?? undefined,
          equipmentType: equipmentType || 'OPEN',
          basePrice: newBase,
          fuelSurcharge: newFuel,
          totalRate: newTotal,
          validUntil: validUntilDate,
        },
      })

      if (baseChanged) {
        await prisma.rateChangeHistory.create({
          data: {
            rateId: existing.rateId,
            carrierName: carrierNameTrimmed,
            fromCity: from.city,
            fromState: from.state,
            toCity: to.city,
            toState: to.state,
            vehicleType: vehicleTypeVal,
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

      if (existing.carrierId || carrier?.id) {
        await syncRateBridgeOnLaneChange({
          carrierId: existing.carrierId || carrier!.id,
          pickupCity: from.city,
          pickupProvince: from.state,
          deliveryCity: to.city,
          deliveryProvince: to.state,
          action: 'update',
          currentVehicleType: vehicleTypeVal,
          currentCarrierRate: newTotal,
        })
      }

      return NextResponse.json({
        success: true,
        rate_id: updated.rateId,
        id: updated.id,
        updated: true,
      })
    }

    const rateId = `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const rate = await prisma.rate.create({
      data: {
        rateId,
        carrierName: carrierNameTrimmed,
        sourceType: RateSourceType.MANUAL_UPLOAD,
        fromCity: from.city,
        fromState: from.state,
        fromAddress: originCity.trim(),
        fromCityLat: fromGeo?.lat ?? undefined,
        fromCityLng: fromGeo?.lng ?? undefined,
        toCity: to.city,
        toState: to.state,
        toAddress: destinationCity.trim(),
        toCityLat: toGeo?.lat ?? undefined,
        toCityLng: toGeo?.lng ?? undefined,
        vehicleType: vehicleTypeVal,
        equipmentType: equipmentType || 'OPEN',
        basePrice: base,
        fuelSurcharge: fuel,
        totalRate: total,
        validUntil: validUntilDate,
        ...( { isDisabled: false } as any ),
      },
    })

    if (carrier?.id) {
      await syncRateBridgeOnLaneChange({
        carrierId: carrier.id,
        pickupCity: from.city,
        pickupProvince: from.state,
        deliveryCity: to.city,
        deliveryProvince: to.state,
        action: 'create',
        currentVehicleType: vehicleTypeVal,
        currentCarrierRate: total,
      })
    }

    return NextResponse.json({
      success: true,
      rate_id: rate.rateId,
      id: rate.id,
    })
  } catch (err) {
    console.error('Manual rate create/update error:', err)
    return NextResponse.json(
      { error: 'Failed to create/update rate', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
