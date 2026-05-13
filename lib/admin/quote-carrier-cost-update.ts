import { prisma } from '@/lib/prisma'
import type { CarrierCostData } from '@/lib/carrier-cost'

export type QuoteCarrierCostUpdateInput = {
  /** Route param: numeric id as string or `QTE-...` */
  quoteId: string
  carrierCost: number
  carrierQuoteId?: string
  updateStatus?: boolean
}

export type QuoteCarrierCostUpdateResult =
  | {
      ok: true
      data: CarrierCostData
      quoteSnapshot: { id: number; quoteId: string; status: string; updatedAt: Date }
    }
  | { ok: false; error: string; status: 400 | 404 }

async function resolveQuoteNumericId(id: string): Promise<{ numericId: number } | { error: string; status: 404 | 400 }> {
  if (id.startsWith('QTE-')) {
    const quote = await prisma.quote.findFirst({
      where: { quoteId: id, deletedAt: null },
      select: { id: true }
    })
    if (!quote) return { error: 'Quote not found', status: 404 }
    return { numericId: quote.id }
  }
  const numericId = parseInt(id, 10)
  if (Number.isNaN(numericId)) return { error: 'Invalid quote ID', status: 400 }
  return { numericId }
}

/**
 * Same behavior as PUT /api/admin/quotes/[id]/carrier-cost — for use from API routes
 * and other server code. Browser code should keep using HTTP + cookies via fetch.
 */
export async function applyQuoteCarrierCostUpdate(
  input: QuoteCarrierCostUpdateInput
): Promise<QuoteCarrierCostUpdateResult> {
  const { quoteId, carrierCost, carrierQuoteId, updateStatus = true } = input

  const resolved = await resolveQuoteNumericId(quoteId)
  if ('error' in resolved) {
    return { ok: false, error: resolved.error, status: resolved.status }
  }
  const numericId = resolved.numericId

  if (!carrierCost || carrierCost <= 0) {
    return { ok: false, error: 'Valid carrier cost is required', status: 400 }
  }

  const currentQuote = await prisma.quote.findFirst({
    where: { id: numericId, deletedAt: null },
    include: { vehicles: true }
  })

  if (!currentQuote) {
    return { ok: false, error: 'Quote not found', status: 404 }
  }

  const carrierCostPerVehicle =
    currentQuote.vehicles.length > 1 ? Math.round(carrierCost / currentQuote.vehicles.length) : carrierCost

  let margin: number | null = null
  let marginPercentage: number | null = null
  let profit: number | null = null

  if (currentQuote.totalPrice) {
    profit = Number(currentQuote.totalPrice) - carrierCost
    margin = profit
    marginPercentage = (profit / Number(currentQuote.totalPrice)) * 100
  }

  const updatedQuote = await prisma.quote.update({
    where: { id: numericId },
    data: {
      carrierCost,
      carrierCostPerVehicle,
      selectedCarrierQuoteId: carrierQuoteId,
      margin,
      marginPercentage,
      profit,
      ...(updateStatus && currentQuote.status === 'sourcing_rates' ? { status: 'ready_for_review' as const } : {}),
      updatedAt: new Date()
    },
    include: {
      vehicles: true,
      user: {
        select: { id: true, firstName: true, lastName: true, email: true, company: true }
      }
    }
  })

  if (carrierQuoteId) {
    await prisma.carrierQuote.updateMany({
      where: { quoteId: numericId, carrierQuoteId },
      data: { selectedForCustomer: true, selectedAt: new Date() }
    })
  }

  const data: CarrierCostData = {
    carrierCost: Number(updatedQuote.carrierCost),
    carrierCostPerVehicle: Number(updatedQuote.carrierCostPerVehicle),
    customerPrice: Number(updatedQuote.totalPrice || 0),
    pricePerVehicle: Number(updatedQuote.pricePerVehicle || 0),
    margin: Number(updatedQuote.margin || 0),
    marginPercentage: updatedQuote.marginPercentage
      ? Math.round(Number(updatedQuote.marginPercentage) * 100) / 100
      : 0,
    profit: Number(updatedQuote.profit || 0),
    vehicleCount: updatedQuote.vehicles.length,
    ratesCollected: Number(updatedQuote.carrierCost) > 0,
    selectedCarrierQuoteId: updatedQuote.selectedCarrierQuoteId ?? undefined
  }

  return {
    ok: true,
    data,
    quoteSnapshot: {
      id: updatedQuote.id,
      quoteId: updatedQuote.quoteId,
      status: String(updatedQuote.status),
      updatedAt: updatedQuote.updatedAt
    }
  }
}
