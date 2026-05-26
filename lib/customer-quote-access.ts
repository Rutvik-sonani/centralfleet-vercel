import { prisma } from './prisma'
import type { Prisma } from '@prisma/client'

const quoteInclude = {
  user: true,
  vehicles: true,
} satisfies Prisma.QuoteInclude

export type CustomerQuoteWithRelations = Prisma.QuoteGetPayload<{
  include: typeof quoteInclude
}>

/**
 * Resolve a quote only when the URL userId matches the quote owner (public link security).
 */
export async function resolveQuoteForCustomerPublicAccess(
  quoteIdParam: string,
  userIdParam: string
): Promise<CustomerQuoteWithRelations | null> {
  const userId = parseInt(userIdParam, 10)
  if (Number.isNaN(userId) || userId <= 0) {
    return null
  }

  const baseWhere = { userId, deletedAt: null } as const

  if (quoteIdParam.startsWith('QTE-')) {
    return prisma.quote.findFirst({
      where: { quoteId: quoteIdParam, ...baseWhere },
      include: quoteInclude,
    })
  }

  const numericId = parseInt(quoteIdParam, 10)
  if (!Number.isNaN(numericId)) {
    return prisma.quote.findFirst({
      where: { id: numericId, ...baseWhere },
      include: quoteInclude,
    })
  }

  return null
}

export function formatCustomerQuoteForPublicApi(quote: CustomerQuoteWithRelations) {
  const status = (quote.status as string).toLowerCase()
  return {
    id: quote.quoteId,
    numericId: quote.id,
    status,
    customerName: [quote.user.firstName, quote.user.lastName].filter(Boolean).join(' ') || 'Customer',
    customerEmail: quote.user.email,
    company: quote.user.company,
    vehicles: quote.vehicles.map((v) => ({
      id: v.id.toString(),
      year: v.year.toString(),
      make: v.make,
      model: v.model,
      condition: v.condition,
      transportType: v.transportType,
    })),
    route: {
      from: `${quote.pickupCity || ''}, ${quote.pickupState || ''}`.replace(/^,\s*|,\s*$/g, '').trim(),
      to: `${quote.deliveryCity || ''}, ${quote.deliveryState || ''}`.replace(/^,\s*|,\s*$/g, '').trim(),
      pickupAddress: quote.pickupAddress,
      pickupCity: quote.pickupCity,
      pickupState: quote.pickupState,
      pickupZip: quote.pickupZip,
      deliveryAddress: quote.deliveryAddress,
      deliveryCity: quote.deliveryCity,
      deliveryState: quote.deliveryState,
      deliveryZip: quote.deliveryZip,
    },
    pricing:
      quote.totalPrice != null
        ? {
            totalPrice: Number(quote.totalPrice),
            pricePerVehicle: quote.pricePerVehicle != null ? Number(quote.pricePerVehicle) : null,
            validUntil: quote.validUntil ? quote.validUntil.toISOString().slice(0, 10) : null,
          }
        : null,
    transitDays: quote.transitDays,
    specialInstructions: quote.specialInstructions,
    sentAt: quote.sentAt?.toISOString() ?? null,
    respondedAt: quote.respondedAt?.toISOString() ?? null,
    canRespond: status === 'sent',
  }
}
