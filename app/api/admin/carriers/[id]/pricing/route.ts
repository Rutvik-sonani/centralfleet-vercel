import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/middleware/auth'
import { getAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { FuelSurchargeType } from '@prisma/client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: carrierId } = await params
    if (!carrierId) {
      return NextResponse.json({ error: 'Carrier ID required' }, { status: 400 })
    }

    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: {
        id: true,
        name: true,
        deletedAt: true,
        fuelSurchargeType: true,
        fuelSurcharge: true,
        fuelSurchargeEffectiveDate: true,
        fuelSurchargeNotes: true,
        includeFuelSurchargeInBasePrice: true,
        lastPricingUpdatedAt: true,
        lastPricingUpdatedBy: { select: { firstName: true, lastName: true } },
      },
    })

    if (!carrier) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }
    if (carrier.deletedAt) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }

    const now = new Date()
    const startOfQuarter = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)

    const [ratesCount, ratesAvgBase, rateUpdatesThisQuarter] = await Promise.all([
      prisma.rate.count({ where: { carrierId } }),
      prisma.rate.aggregate({
        where: { carrierId },
        _avg: { basePrice: true },
      }),
      prisma.rate.count({
        where: {
          carrierId,
          updatedAt: { gte: startOfQuarter },
        },
      }),
    ])

    const pricing = {
      fuel_surcharge_type: carrier.fuelSurchargeType,
      fuel_surcharge: carrier.fuelSurcharge != null ? Number(carrier.fuelSurcharge) : null,
      fuel_surcharge_effective_date: carrier.fuelSurchargeEffectiveDate
        ? carrier.fuelSurchargeEffectiveDate.toISOString().split('T')[0]
        : null,
      fuel_surcharge_notes: carrier.fuelSurchargeNotes ?? null,
      include_fuel_surcharge_in_base_price: carrier.includeFuelSurchargeInBasePrice ?? false,
      last_pricing_updated_at: carrier.lastPricingUpdatedAt
        ? carrier.lastPricingUpdatedAt.toISOString()
        : null,
      last_pricing_updated_by_name: carrier.lastPricingUpdatedBy
        ? `${carrier.lastPricingUpdatedBy.firstName || ''} ${carrier.lastPricingUpdatedBy.lastName || ''}`.trim()
        : null,
    }

    const stats = {
      current_fuel_surcharge: carrier.fuelSurcharge != null ? Number(carrier.fuelSurcharge) : null,
      effective_date: carrier.fuelSurchargeEffectiveDate
        ? carrier.fuelSurchargeEffectiveDate.toISOString().split('T')[0]
        : null,
      avg_base_rate: ratesAvgBase._avg.basePrice != null ? Number(ratesAvgBase._avg.basePrice) : null,
      rates_count: ratesCount,
      rate_updates_this_quarter: rateUpdatesThisQuarter,
      last_pricing_update: carrier.lastPricingUpdatedAt
        ? carrier.lastPricingUpdatedAt.toISOString().split('T')[0]
        : null,
      last_pricing_updated_by_name: pricing.last_pricing_updated_by_name,
    }

    return NextResponse.json({
      success: true,
      carrier_name: carrier.name,
      pricing,
      stats,
    })
  } catch (error) {
    console.error('Carrier pricing GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const VALID_TYPES = ['NA', 'PERCENTAGE_BASED', 'INCLUDED_IN_BASE'] as const

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: carrierId } = await params
    if (!carrierId) {
      return NextResponse.json({ error: 'Carrier ID required' }, { status: 400 })
    }

    const { user } = await getAuth()
    const userId = user?.id ? parseInt(String(user.id), 10) : undefined
    if (!userId || isNaN(userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const fuelSurchargeType = body.fuelSurchargeType ?? body.fuel_surcharge_type
    const fuelSurcharge = body.fuelSurcharge ?? body.fuel_surcharge
    const effectiveDate = body.effectiveDate ?? body.fuel_surcharge_effective_date
    const notes = body.notes ?? body.fuel_surcharge_notes
    const includeFuelSurchargeInBasePrice = body.includeFuelSurchargeInBasePrice ?? body.include_fuel_surcharge_in_base_price

    if (fuelSurchargeType !== undefined && !VALID_TYPES.includes(fuelSurchargeType)) {
      return NextResponse.json(
        { error: 'Invalid fuel_surcharge_type. Use NA, PERCENTAGE_BASED, or INCLUDED_IN_BASE' },
        { status: 400 }
      )
    }

    const current = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: {
        deletedAt: true,
        fuelSurchargeType: true,
        fuelSurcharge: true,
        fuelSurchargeEffectiveDate: true,
        fuelSurchargeNotes: true,
        includeFuelSurchargeInBasePrice: true,
      },
    })
    if (!current) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }
    if (current.deletedAt) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }

    const effectiveDateObj = effectiveDate ? new Date(effectiveDate) : new Date()
    const newType = (fuelSurchargeType !== undefined ? fuelSurchargeType : current.fuelSurchargeType) as FuelSurchargeType
    const newSurcharge = fuelSurcharge !== undefined && fuelSurcharge !== null ? fuelSurcharge : (current.fuelSurcharge != null ? Number(current.fuelSurcharge) : null)
    const newNotes = notes !== undefined ? (notes || null) : (current.fuelSurchargeNotes || null)

    const [updated] = await prisma.$transaction([
      prisma.carrier.update({
        where: { id: carrierId },
        data: {
          fuelSurchargeType: fuelSurchargeType !== undefined ? (fuelSurchargeType as FuelSurchargeType) : undefined,
          fuelSurcharge: fuelSurcharge !== undefined && fuelSurcharge !== null ? fuelSurcharge : undefined,
          fuelSurchargeEffectiveDate: effectiveDate ? effectiveDateObj : undefined,
          fuelSurchargeNotes: notes !== undefined ? (notes || null) : undefined,
          includeFuelSurchargeInBasePrice:
            includeFuelSurchargeInBasePrice !== undefined ? Boolean(includeFuelSurchargeInBasePrice) : undefined,
          lastPricingUpdatedAt: new Date(),
          lastPricingUpdatedById: userId,
        },
      }),
      prisma.carrierFuelSurchargeHistory.create({
        data: {
          carrierId,
          fuelSurchargeType: newType,
          fuelSurcharge: newSurcharge,
          effectiveDate: effectiveDateObj,
          notes: newNotes,
          updatedByUserId: userId,
        },
      }),
    ])

    // When fuel surcharge % changed, update all this carrier's rates: set fuelSurcharge and recalc totalRate = basePrice * (1 + fuel%/100)
    const prevFuelNum = current.fuelSurcharge != null ? Number(current.fuelSurcharge) : null
    const newFuelNum = newSurcharge != null ? Number(newSurcharge) : null
    if (newType === 'PERCENTAGE_BASED' && newFuelNum !== null && (prevFuelNum === null || Math.abs(prevFuelNum - newFuelNum) > 0.001)) {
      const carrierName = (updated.name || '').trim()
      const updatedByUser = user?.firstName || user?.lastName ? [user.firstName, user.lastName].filter(Boolean).join(' ').trim() : (user?.email ?? 'System')
      const rates = await prisma.rate.findMany({
        where: {
          deletedAt: null,
          OR: [
            { carrierId },
            { carrierName: { equals: carrierName, mode: 'insensitive' } }
          ]
        },
        select: { id: true, rateId: true, carrierName: true, fromCity: true, fromState: true, toCity: true, toState: true, vehicleType: true, basePrice: true, fuelSurcharge: true, totalRate: true },
      })
      for (const rate of rates) {
        const base = Number(rate.basePrice)
        const newTotal = Math.round(base * (1 + newFuelNum / 100) * 100) / 100
        await prisma.rate.update({
          where: { id: rate.id },
          data: { fuelSurcharge: newFuelNum, totalRate: newTotal },
        })
        const prevFuel = Number(rate.fuelSurcharge)
        const prevTotal = Number(rate.totalRate)
        await prisma.rateChangeHistory.create({
          data: {
            rateId: rate.rateId,
            carrierName: rate.carrierName,
            fromCity: rate.fromCity,
            fromState: rate.fromState,
            toCity: rate.toCity,
            toState: rate.toState,
            vehicleType: rate.vehicleType,
            prevBasePrice: base,
            newBasePrice: base,
            prevFuelSurcharge: prevFuel,
            newFuelSurcharge: newFuelNum,
            prevTotalRate: prevTotal,
            newTotalRate: newTotal,
            updatedBy: updatedByUser,
          },
        })
      }
    }

    return NextResponse.json({
      success: true,
      pricing: {
        fuel_surcharge_type: updated.fuelSurchargeType,
        fuel_surcharge: updated.fuelSurcharge != null ? Number(updated.fuelSurcharge) : null,
        fuel_surcharge_effective_date: updated.fuelSurchargeEffectiveDate
          ? updated.fuelSurchargeEffectiveDate.toISOString().split('T')[0]
          : null,
        fuel_surcharge_notes: updated.fuelSurchargeNotes,
        include_fuel_surcharge_in_base_price: updated.includeFuelSurchargeInBasePrice,
        last_pricing_updated_at: updated.lastPricingUpdatedAt?.toISOString(),
      },
    })
  } catch (error) {
    console.error('Carrier pricing PATCH error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
