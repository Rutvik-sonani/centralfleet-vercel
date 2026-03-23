import { prisma } from '@/lib/prisma'
import { FuelSurchargeType } from '@prisma/client'

export type SyncCarrierFuelSurchargeParams = {
  carrierId?: string | null
  carrierName: string
  incomingFuelSurchargePercent: number
  updatedByDisplay: string
  userId?: number
}

/**
 * If the carrier's fuel surcharge (when PERCENTAGE_BASED) differs from the incoming rate's
 * fuel surcharge %, updates the carrier to that % and cascades to all of the carrier's rates:
 * sets fuelSurcharge and recalculates totalRate = basePrice * (1 + fuel%/100), and records history.
 * Call this when adding/updating rates (manual or bulk) so carrier and all its rates stay in sync.
 */
export async function syncCarrierFuelSurchargeFromRate(
  params: SyncCarrierFuelSurchargeParams
): Promise<void> {
  const {
    carrierId: paramCarrierId,
    carrierName: inputCarrierName,
    incomingFuelSurchargePercent,
    updatedByDisplay,
    userId,
  } = params

  const incomingNum = Number(incomingFuelSurchargePercent)
  if (Number.isNaN(incomingNum) || incomingNum < 0) return

  let carrier: {
    id: string
    name: string
    fuelSurchargeType: FuelSurchargeType
    fuelSurcharge: unknown
  } | null = null

  if (paramCarrierId) {
    carrier = await prisma.carrier.findUnique({
      where: { id: paramCarrierId },
      select: { id: true, name: true, fuelSurchargeType: true, fuelSurcharge: true },
    })
  }
  if (!carrier) {
    const found = await prisma.carrier.findFirst({
      where: { name: { equals: inputCarrierName.trim(), mode: 'insensitive' } },
      select: { id: true, name: true, fuelSurchargeType: true, fuelSurcharge: true },
    })
    carrier = found
  }

  if (!carrier) return

  const currentFuelNum =
    carrier.fuelSurchargeType === 'PERCENTAGE_BASED' && carrier.fuelSurcharge != null
      ? Number(carrier.fuelSurcharge)
      : null

  if (currentFuelNum !== null && Math.abs(currentFuelNum - incomingNum) < 0.01) return

  const effectiveDate = new Date()

  await prisma.$transaction([
    prisma.carrier.update({
      where: { id: carrier.id },
      data: {
        fuelSurchargeType: 'PERCENTAGE_BASED' as FuelSurchargeType,
        fuelSurcharge: incomingNum,
        fuelSurchargeEffectiveDate: effectiveDate,
        lastPricingUpdatedAt: effectiveDate,
        lastPricingUpdatedById: userId ?? undefined,
      },
    }),
    prisma.carrierFuelSurchargeHistory.create({
      data: {
        carrierId: carrier.id,
        fuelSurchargeType: 'PERCENTAGE_BASED',
        fuelSurcharge: incomingNum,
        effectiveDate,
        updatedByUserId: userId ?? undefined,
      },
    }),
  ])

  const carrierName = (carrier.name || '').trim()
  const rates = await prisma.rate.findMany({
    where: {
      deletedAt: null,
      OR: [
        { carrierId: carrier.id },
        { carrierName: { equals: carrierName, mode: 'insensitive' } }
      ]
    },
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

  for (const rate of rates) {
    const base = Number(rate.basePrice)
    const newTotal = Math.round(base * (1 + incomingNum / 100) * 100) / 100
    await prisma.rate.update({
      where: { id: rate.id },
      data: { fuelSurcharge: incomingNum, totalRate: newTotal },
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
        newFuelSurcharge: incomingNum,
        prevTotalRate: prevTotal,
        newTotalRate: newTotal,
        updatedBy: updatedByDisplay,
      },
    })
  }
}
