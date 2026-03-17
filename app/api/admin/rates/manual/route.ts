import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
import { RateSourceType } from '@prisma/client'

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
    const base = Number(baseRate)
    const fuel = Number(fuelSurcharge)
    const equipmentType = (equipment === 'enclosed' ? 'ENCLOSED' : 'OPEN') as string
    const rateId = `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`

    const rate = await prisma.rate.create({
      data: {
        rateId,
        carrierName: carrierName.trim(),
        sourceType: RateSourceType.MANUAL_UPLOAD,
        fromCity: from.city,
        fromState: from.state,
        fromAddress: originCity.trim(),
        toCity: to.city,
        toState: to.state,
        toAddress: destinationCity.trim(),
        vehicleType: (vehicleType || '').trim() || null,
        equipmentType: equipmentType || 'OPEN',
        basePrice: Number.isNaN(base) ? total : base,
        fuelSurcharge: Number.isNaN(fuel) ? 0 : fuel,
        totalRate: total,
        validUntil: validUntilDate,
      },
    })

    return NextResponse.json({
      success: true,
      rate_id: rate.rateId,
      id: rate.id,
    })
  } catch (err) {
    console.error('Manual rate create error:', err)
    return NextResponse.json(
      { error: 'Failed to create rate', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
