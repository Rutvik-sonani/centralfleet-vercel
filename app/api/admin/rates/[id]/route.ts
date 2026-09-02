import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
import { requireAdmin } from '@/lib/middleware/auth'
import { syncRateBridgeOnLaneChange } from '@/lib/services/rate-webhook-service'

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
 * GET /api/admin/rates/[id] - Fetch a single rate by id for detail view.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(_request)
  if (authError) return authError

  try {
    const { id: rateId } = await params
    if (!rateId) {
      return NextResponse.json({ error: 'Rate ID required' }, { status: 400 })
    }

    const rate = await prisma.rate.findUnique({
      where: { id: rateId },
    })

    if (!rate) {
      return NextResponse.json({ error: 'Rate not found' }, { status: 404 })
    }

    const now = new Date()
    const validUntil = rate.validUntil ? new Date(rate.validUntil) : null
    const daysLeft = validUntil ? Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null
    let uiStatus: 'active' | 'expiring_soon' | 'expired' = 'active'
    if (validUntil && validUntil < now) {
      uiStatus = 'expired'
    } else if (validUntil && daysLeft !== null && daysLeft <= 7) {
      uiStatus = 'expiring_soon'
    }

    const data = {
      id: rate.id,
      rate_id: rate.rateId,
      carrier_id: rate.carrierId,
      carrier_name: rate.carrierName,
      source_type: rate.sourceType,
      route: {
        from: `${rate.fromCity}, ${rate.fromState}`,
        to: `${rate.toCity}, ${rate.toState}`,
        from_city: rate.fromCity,
        from_state: rate.fromState,
        to_city: rate.toCity,
        to_state: rate.toState,
      },
      vehicle_type: rate.vehicleType ?? null,
      equipment_type: rate.equipmentType,
      base_price: Number(rate.basePrice),
      fuel_surcharge: rate.fuelSurcharge != null ? Number(rate.fuelSurcharge) : 0,
      total_rate: Number(rate.totalRate),
      valid_until: rate.validUntil?.toISOString() ?? null,
      days_left: daysLeft,
      status: uiStatus,
      created_at: rate.createdAt.toISOString(),
      updated_at: rate.updatedAt.toISOString(),
    }

    return NextResponse.json({ success: true, data })
  } catch (err) {
    console.error('Rate GET error:', err)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch rate', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}

/**
 * PATCH /api/admin/rates/[id] - Update a rate's base price and/or fuel surcharge; total is recalculated.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: rateId } = await params
    if (!rateId) {
      return NextResponse.json({ error: 'Rate ID required' }, { status: 400 })
    }

    const rate = await prisma.rate.findUnique({
      where: { id: rateId },
      select: {
        id: true,
        rateId: true,
        carrierId: true,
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

    if (!rate) {
      return NextResponse.json({ error: 'Rate not found' }, { status: 404 })
    }

    const body = await request.json()
    const basePrice = body.basePrice !== undefined ? Number(body.basePrice) : Number(rate.basePrice)
    const fuelSurcharge = body.fuelSurcharge !== undefined ? Number(body.fuelSurcharge) : Number(rate.fuelSurcharge)

    if (Number.isNaN(basePrice) || basePrice < 0) {
      return NextResponse.json({ error: 'Invalid base price' }, { status: 400 })
    }
    if (Number.isNaN(fuelSurcharge) || fuelSurcharge < 0) {
      return NextResponse.json({ error: 'Invalid fuel surcharge' }, { status: 400 })
    }

    const totalRate = Math.round(basePrice * (1 + fuelSurcharge / 100) * 100) / 100

    const prevBase = Number(rate.basePrice)
    const prevFuel = Number(rate.fuelSurcharge)
    const prevTotal = Number(rate.totalRate)
    const priceChanged = prevBase !== basePrice || prevFuel !== fuelSurcharge || prevTotal !== totalRate

    const updated = await prisma.rate.update({
      where: { id: rateId },
      data: {
        basePrice,
        fuelSurcharge,
        totalRate,
      },
    })

    if (priceChanged) {
      const updatedBy = await updatedByDisplay()
      await prisma.rateChangeHistory.create({
        data: {
          rateId: rate.rateId,
          carrierName: rate.carrierName,
          fromCity: rate.fromCity,
          fromState: rate.fromState,
          toCity: rate.toCity,
          toState: rate.toState,
          vehicleType: rate.vehicleType,
          prevBasePrice: prevBase,
          newBasePrice: basePrice,
          prevFuelSurcharge: prevFuel,
          newFuelSurcharge: fuelSurcharge,
          prevTotalRate: prevTotal,
          newTotalRate: totalRate,
          updatedBy,
        },
      })
    }

    if (rate.carrierId) {
      await syncRateBridgeOnLaneChange({
        carrierId: rate.carrierId,
        pickupCity: rate.fromCity,
        pickupProvince: rate.fromState,
        deliveryCity: rate.toCity,
        deliveryProvince: rate.toState,
        action: 'update',
        currentVehicleType: rate.vehicleType,
        currentCarrierRate: totalRate,
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updated.id,
        rate_id: updated.rateId,
        base_price: Number(updated.basePrice),
        fuel_surcharge: Number(updated.fuelSurcharge),
        total_rate: Number(updated.totalRate),
      },
    })
  } catch (err) {
    console.error('Rate PATCH error:', err)
    return NextResponse.json(
      { success: false, error: 'Failed to update rate', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}

/**
 * DELETE /api/admin/rates/[id] - Soft delete a rate.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { id: rateId } = await params
    if (!rateId) {
      return NextResponse.json({ success: false, error: 'Rate ID required' }, { status: 400 })
    }

    const existing = await prisma.rate.findUnique({
      where: { id: rateId },
      select: { id: true, deletedAt: true },
    })
    if (!existing || existing.deletedAt) {
      return NextResponse.json({ success: false, error: 'Rate not found' }, { status: 404 })
    }

    const { user } = await getAuth()
    const deletedById = user?.id ? parseInt(String(user.id), 10) : undefined
    await prisma.rate.update({
      where: { id: rateId },
      data: {
        deletedAt: new Date(),
        deletedById: Number.isNaN(deletedById as number) ? null : (deletedById as number),
      },
    })

    return NextResponse.json({ success: true, message: 'Rate deleted successfully' })
  } catch (err) {
    console.error('Rate DELETE error:', err)
    return NextResponse.json(
      { success: false, error: 'Failed to delete rate', details: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
