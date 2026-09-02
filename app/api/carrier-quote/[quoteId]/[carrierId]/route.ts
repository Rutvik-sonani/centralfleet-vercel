import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { RateSourceType } from '@prisma/client'
import { syncCarrierFuelSurchargeFromRate } from '@/lib/admin/carrierFuelSurcharge'
import { syncRateBridgeFromQuote } from '@/lib/services/rate-webhook-service'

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

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

function toYMD(date: Date | null | undefined): string | undefined {
  if (!date) return undefined
  // Use local date parts to avoid UTC offset shifting the day for @db.Date fields.
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string; carrierId: string }> }
) {
  try {
    const { quoteId, carrierId } = await params
    
    // First, find the quote by quoteId (support both numeric and string IDs)
    let quote
    if (quoteId.startsWith('QTE-')) {
      quote = await prisma.quote.findFirst({
        where: { quoteId: quoteId },
        include: {
          vehicles: true,
        }
      })
    } else {
      const numericId = parseInt(quoteId)
      if (!isNaN(numericId)) {
        quote = await prisma.quote.findUnique({
          where: { id: numericId },
          include: {
            vehicles: true,
          }
        })
      }
    }

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Find the carrier - carrier.id is a string in the schema
    const carrier = await prisma.carrier.findFirst({
      where: {
        OR: [
          { id: carrierId },
          { name: { contains: carrierId, mode: 'insensitive' } },
          { dotNumber: carrierId }
        ]
      }
    })

    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Check if carrier has already submitted a quote for this quote
    const existingCarrierQuote = await prisma.carrierQuote.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrier.id
      }
    })

    // Transform quote data for carrier view (include full address details)
    const carrierQuoteData = {
      id: quote.quoteId || quote.id.toString(),
      vehicles: quote.vehicles.map(vehicle => ({
        id: vehicle.id.toString(),
        year: vehicle.year.toString(),
        make: vehicle.make,
        model: vehicle.model,
        vin: vehicle.vin || '',
        type: vehicle.type || '',
        condition: vehicle.condition,
        transportType: vehicle.transportType
      })),
      route: {
        from: `${quote.pickupCity}, ${quote.pickupState}`,
        to: `${quote.deliveryCity}, ${quote.deliveryState}`,
        pickupCity: quote.pickupCity,
        deliveryCity: quote.deliveryCity,
        pickupAddress: quote.pickupAddress || '',
        pickupState: quote.pickupState || '',
        pickupZip: quote.pickupZip || '',
        deliveryAddress: quote.deliveryAddress || '',
        deliveryState: quote.deliveryState || '',
        deliveryZip: quote.deliveryZip || '',
        distance: "Distance calculation available upon quote acceptance"
      },
      requestDate: quote.createdAt.toLocaleDateString(),
      validUntil: quote.validUntil ? quote.validUntil.toLocaleDateString() : undefined,
      carrier: {
        id: carrier.id.toString(),
        name: carrier.name,
        email: carrier.contactEmail || undefined
      }
    }

    const carrierRequests = await prisma.carrierQuoteRequest.findMany({
      where: { carrierId: carrier.id },
      include: {
        quote: {
          select: {
            quoteId: true,
            pickupCity: true,
            deliveryCity: true,
            validUntil: true,
            vehicles: {
              select: {
                year: true,
                make: true,
                model: true
              }
            }
          }
        }
      },
      orderBy: { sentAt: 'desc' }
    })

    const carrierRequestItems = carrierRequests.map((r) => {
      const q = r.quote
      const valid = r.requestDeadline ?? q.validUntil

      const status =
        r.status === 'RESPONDED'
          ? 'completed'
          : r.status === 'DECLINED'
            ? 'declined'
            : 'pending'

      return {
        id: q.quoteId || '',
        pickupCity: q.pickupCity || undefined,
        deliveryCity: q.deliveryCity || undefined,
        validUntil: toYMD(valid) || undefined,
        sentAt: r.sentAt ? r.sentAt.toISOString() : undefined,
        responseReceivedAt: r.responseReceivedAt ? r.responseReceivedAt.toISOString() : undefined,
        updatedAt: r.updatedAt ? r.updatedAt.toISOString() : undefined,
        declineReason: r.status === 'DECLINED' ? (r.internalNotes ?? undefined) : undefined,
        vehicles: (q.vehicles || []).map((v) => ({
          year: v.year.toString(),
          make: v.make,
          model: v.model,
        })),
        status,
      }
    })

    const pickupCity = quote.pickupCity
    const pickupState = quote.pickupState
    const deliveryCity = quote.deliveryCity
    const deliveryState = quote.deliveryState

    const normalizeCity = (value: string) =>
      (value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim()

    const cityKey = (city: string) => normalizeCity(city)

    const normalizeVehicleTypeForMatch = (vt: string | null | undefined) => {
      const v = (vt || "").toLowerCase()
      if (v.includes("sedan")) return "Sedan"
      if (v.includes("suv")) return "SUV"
      if (v.includes("pick")) return "Pickup"
      return vt ? vt : null
    }

    const normalizeTransportForMatch = (transportType: string | null | undefined) => {
      const t = (transportType || "").toLowerCase()
      return t.includes("enclosed") ? "Enclosed" : "Open"
    }

    const quoteVehicleType = quote.vehicles?.[0]?.type ?? null
    const desiredType = normalizeVehicleTypeForMatch(quoteVehicleType) // Sedan/SUV/Pickup
    const quoteTransportType = quote.vehicles?.[0]?.transportType ?? null
    const desiredTransport = normalizeTransportForMatch(quoteTransportType) // Open/Enclosed

    const marketRates: Array<{
      id: string
      type: string
      transport: string
      rate: number
      fuelPct: number
      fuelIncl: boolean
      src: string
      date: string
    }> = []

    if (pickupCity && pickupState && deliveryCity && deliveryState) {
      const rates = await prisma.rate.findMany({
        where: {
          deletedAt: null,
          carrierId: carrier.id,
          fromCity: { contains: pickupCity, mode: 'insensitive' },
          fromState: { equals: pickupState, mode: 'insensitive' },
          toCity: { contains: deliveryCity, mode: 'insensitive' },
          toState: { equals: deliveryState, mode: 'insensitive' },
        },
        select: {
          id: true,
          vehicleType: true,
          equipmentType: true,
          basePrice: true,
          fuelSurcharge: true,
          totalRate: true,
          sourceType: true,
          validUntil: true,
          createdAt: true,
          rateId: true,
        },
        take: 80,
        orderBy: { createdAt: 'desc' },
      })

      const normalizeType = (vt: string | null) => {
        const v = (vt || "").toLowerCase()
        if (v.includes("sedan")) return "Sedan"
        if (v.includes("suv")) return "SUV"
        if (v.includes("pick")) return "Pickup"
        return vt || "Vehicle"
      }

      const normalizeTransport = (eq: string | null) => {
        const e = (eq || "").toLowerCase()
        return e.includes("enclosed") ? "Enclosed" : "Open"
      }

      const srcLabel = (st: string) => {
        const s = (st || "").toLowerCase()
        if (s.includes("quote")) return "Market rate"
        if (s.includes("price")) return "Historical avg"
        if (s.includes("manual")) return "Historical avg"
        return "Market rate"
      }

      const mapped = rates.map((r) => {
        const base = Number(r.basePrice)
        const total = Number(r.totalRate)
        const fuelPct = Number(r.fuelSurcharge ?? 0)
        const fuelIncl = Math.abs(total - base) < 0.01
        const dateSource = r.validUntil ?? r.createdAt
        const date = dateSource
          ? dateSource.toLocaleDateString("en-CA", { month: "short", day: "numeric" })
          : ""

        return {
          id: r.rateId ? String(r.rateId) : String(r.id),
          type: normalizeType(r.vehicleType),
          transport: normalizeTransport(r.equipmentType),
          rate: Math.round(base),
          fuelPct: Math.round(fuelPct * 10) / 10,
          fuelIncl,
          src: srcLabel(String(r.sourceType)),
          date,
          sortKey: dateSource ? dateSource.getTime() : 0,
        }
      })

      // Pick the most recent rate per vehicle type (Sedan/SUV/Pickup) for the UI cards.
      const bestByType = new Map<string, (typeof mapped)[number]>()
      mapped.forEach((r) => {
        const key = r.type
        const existing = bestByType.get(key)
        if (!existing || r.sortKey > existing.sortKey) bestByType.set(key, r)
      })

      // Keep order: Sedan, SUV, Pickup (matches the HTML sample ordering).
      const order = ["Sedan", "SUV", "Pickup"]
      marketRates.push(
        ...order
          .map((t) => bestByType.get(t))
          .filter(Boolean)
          .map((x) => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { sortKey, ...rest } = x as (typeof mapped)[number]
            return rest
          })
      )

      // If fewer than 3 found, fill with remaining types.
      if (marketRates.length < 3) {
        const remaining = Array.from(bestByType.values()).filter((r) => !order.includes(r.type))
        marketRates.push(
          ...remaining.slice(0, 3 - marketRates.length).map((x) => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { sortKey, ...rest } = x as (typeof mapped)[number]
            return rest
          })
        )
      }
    }

    return NextResponse.json({
      success: true,
      quote: carrierQuoteData,
      carrierRequests: carrierRequestItems,
      marketRates,
      alreadySubmitted: !!existingCarrierQuote
    })
  } catch (error) {
    console.error('Carrier quote fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string; carrierId: string }> }
) {
  try {
    const { quoteId, carrierId } = await params
    const data = await request.json()

    const action = data?.action as string | undefined
    const declineReason = (data?.declineReason ?? data?.reason ?? data?.internalNotes) as string | undefined

    // Carrier request decline (reject) action.
    if (action === "decline") {
      // First, find the quote by quoteId (support both numeric and string IDs)
      let quote
      if (quoteId.startsWith("QTE-")) {
        quote = await prisma.quote.findFirst({
          where: { quoteId: quoteId },
          select: { id: true },
        })
      } else {
        const numericId = parseInt(quoteId)
        if (!isNaN(numericId)) {
          quote = await prisma.quote.findUnique({
            where: { id: numericId },
            select: { id: true },
          })
        }
      }

      if (!quote) {
        return NextResponse.json({ error: "Quote not found" }, { status: 404 })
      }

      // Find the carrier - carrier.id is a string in the schema
      const carrier = await prisma.carrier.findFirst({
        where: {
          OR: [
            { id: carrierId },
            { name: { contains: carrierId, mode: "insensitive" } },
            { dotNumber: carrierId },
          ],
        },
      })

      if (!carrier) {
        return NextResponse.json({ error: "Carrier not found" }, { status: 404 })
      }

      // Find the CarrierQuoteRequest for this carrier + quote.
      const carrierRequest = await prisma.carrierQuoteRequest.findFirst({
        where: {
          quoteId: quote.id,
          carrierId: carrier.id,
        },
      })

      if (!carrierRequest) {
        return NextResponse.json(
          { error: "Carrier quote request not found" },
          { status: 404 },
        )
      }

      await prisma.carrierQuoteRequest.update({
        where: { id: carrierRequest.id },
        data: {
          status: "DECLINED",
          responseReceivedAt: new Date(),
          internalNotes: declineReason ?? carrierRequest.internalNotes,
          updatedAt: new Date(),
        },
      })

      // Optional: log a system note for admin activity timeline.
      try {
        await prisma.quoteNote.create({
          data: {
            quoteId: quote.id,
            content: `Carrier ${carrier.name} declined the quote request.${declineReason ? ` Reason: ${declineReason}` : ""}`,
            type: "SYSTEM_UPDATE",
            authorName: "System",
            activityType: "carrier_request_declined",
            isInternal: true,
          },
        })
      } catch (noteError) {
        // Don’t fail the decline if note logging fails.
        console.error("Failed to log decline quote note:", noteError)
      }

      return NextResponse.json({ success: true })
    }

    // Carrier request reopen action (let them submit quote again)
    if (action === "reopen") {
      // First, find the quote by quoteId (support both numeric and string IDs)
      let quote
      if (quoteId.startsWith("QTE-")) {
        quote = await prisma.quote.findFirst({
          where: { quoteId: quoteId },
          select: { id: true },
        })
      } else {
        const numericId = parseInt(quoteId)
        if (!isNaN(numericId)) {
          quote = await prisma.quote.findUnique({
            where: { id: numericId },
            select: { id: true },
          })
        }
      }

      if (!quote) {
        return NextResponse.json({ error: "Quote not found" }, { status: 404 })
      }

      // Find the carrier
      const carrier = await prisma.carrier.findFirst({
        where: {
          OR: [
            { id: carrierId },
            { name: { contains: carrierId, mode: "insensitive" } },
            { dotNumber: carrierId },
          ],
        },
      })

      if (!carrier) {
        return NextResponse.json({ error: "Carrier not found" }, { status: 404 })
      }

      const carrierRequest = await prisma.carrierQuoteRequest.findFirst({
        where: { quoteId: quote.id, carrierId: carrier.id },
      })

      if (!carrierRequest) {
        return NextResponse.json(
          { error: "Carrier quote request not found" },
          { status: 404 },
        )
      }

      await prisma.carrierQuoteRequest.update({
        where: { id: carrierRequest.id },
        data: {
          status: "SENT",
          sentAt: new Date(),
          responseReceivedAt: null,
          internalNotes: null,
          updatedAt: new Date(),
        },
      })

      try {
        await prisma.quoteNote.create({
          data: {
            quoteId: quote.id,
            content: `Carrier ${carrier.name} reopened the quote request.`,
            type: "SYSTEM_UPDATE",
            authorName: "System",
            activityType: "carrier_request_reopened",
            isInternal: true,
          },
        })
      } catch (noteError) {
        console.error("Failed to log reopen quote note:", noteError)
      }

      return NextResponse.json({ success: true })
    }
    
    const {
      carrierAmount,
      baseRate,
      totalRate,
      includeFuelSurcharge,
      fuelSurchargePercent,
      validUntil,
      transitTime,
      estimatedPickupDate,
      notes,
      multiRates,
    } = data

    // Validate required fields
    if (!carrierAmount || !transitTime) {
      return NextResponse.json(
        { error: 'Quote amount and transit time are required' },
        { status: 400 }
      )
    }

    if (isNaN(Number(carrierAmount)) || Number(carrierAmount) <= 0) {
      return NextResponse.json(
        { error: 'Invalid quote amount' },
        { status: 400 }
      )
    }

    const baseAmount = Number(baseRate ?? carrierAmount)
    if (Number.isNaN(baseAmount) || baseAmount <= 0) {
      return NextResponse.json(
        { error: 'Invalid base rate amount' },
        { status: 400 }
      )
    }
    const isFuelIncludedInAmount = Boolean(includeFuelSurcharge)
    const fuelPercent = isFuelIncludedInAmount ? 0 : Number(fuelSurchargePercent)
    if (!isFuelIncludedInAmount && (Number.isNaN(fuelPercent) || fuelPercent < 0)) {
      return NextResponse.json(
        { error: 'Invalid fuel surcharge percentage' },
        { status: 400 }
      )
    }
    const computedTotalRate = isFuelIncludedInAmount
      ? roundCurrency(baseAmount)
      : roundCurrency(baseAmount * (1 + fuelPercent / 100))
    const requestedTotalRate = Number(totalRate)
    if (!Number.isNaN(requestedTotalRate) && Math.abs(requestedTotalRate - computedTotalRate) > 0.01) {
      return NextResponse.json(
        { error: 'Pricing mismatch. Please recalculate and submit again.' },
        { status: 400 }
      )
    }
    const parsedValidUntil = validUntil ? new Date(validUntil) : null
    if (parsedValidUntil && Number.isNaN(parsedValidUntil.getTime())) {
      return NextResponse.json(
        { error: 'Invalid valid until date' },
        { status: 400 }
      )
    }

    // Find the quote
    let quote
    if (quoteId.startsWith('QTE-')) {
      quote = await prisma.quote.findFirst({
        where: { quoteId: quoteId, deletedAt: null },
        include: {
          vehicles: {
            select: {
              type: true,
              transportType: true
            },
          }
        }
      })
    } else {
      const numericId = parseInt(quoteId)
      if (!isNaN(numericId)) {
        quote = await prisma.quote.findFirst({
          where: { id: numericId, deletedAt: null },
          include: {
            vehicles: {
              select: {
                type: true,
                transportType: true
              },
            }
          }
        })
      }
    }

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Find the carrier - carrier.id is a string in the schema
    const carrier = await prisma.carrier.findFirst({
      where: {
        OR: [
          { id: carrierId },
          { name: { contains: carrierId, mode: 'insensitive' } },
          { dotNumber: carrierId }
        ]
      }
    })

    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Check if carrier has already submitted a quote
    const existingCarrierQuote = await prisma.carrierQuote.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrier.id
      }
    })

    if (existingCarrierQuote) {
      return NextResponse.json(
        { error: 'Quote already submitted for this carrier' },
        { status: 400 }
      )
    }

    // Find the CarrierQuoteRequest that should have been created when quote was sent to carrier
    let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrier.id
      }
    })

    if (!carrierRequest) {
      // If no CarrierQuoteRequest exists, create one but log a warning
      // This should not happen in normal flow - requests should be created when quotes are sent
      console.warn(`No CarrierQuoteRequest found for quote ${quote.id} and carrier ${carrier.id}. Creating one with current timestamp.`)
      
      carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          quoteId: quote.id,
          carrierId: carrier.id,
          requestId: `CQR-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${quote.id.toString().padStart(4, '0')}-${carrier.id.slice(-3)}`,
          status: 'SENT',
          priority: 'NORMAL',
          sentByAdminId: 1, // Default admin user
          sentAt: new Date(), // This will make response time near zero - not ideal
          requestMessage: 'Auto-created request on carrier response'
        }
      })
    } else {
      // Update the existing request status to show response was received
      await prisma.carrierQuoteRequest.update({
        where: { id: carrierRequest.id },
        data: {
          status: 'RESPONDED',
          responseReceivedAt: new Date()
        }
      })
    }

    // Calculate customer pricing (add margin to carrier amount)
    const carrierAmountNum = computedTotalRate
    const customerAmountNum = carrierAmountNum * 1.15 // 15% margin
    const marginNum = customerAmountNum - carrierAmountNum
    const marginPercentageNum = (marginNum / customerAmountNum) * 100

    // Create carrier quote
    const carrierQuote = await prisma.carrierQuote.create({
      data: {
        carrierRequestId: carrierRequest.id,
        quoteId: quote.id,
        carrierId: carrier.id,
        carrierAmount: carrierAmountNum,
        customerAmount: customerAmountNum,
        margin: marginNum,
        marginPercentage: marginPercentageNum,
        estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
        transitDays: transitTime ? transitTime.toString() : null,
        validUntil: parsedValidUntil,
        responseMessage: notes || null,
        status: 'RECEIVED',
        receivedAt: new Date(),
        // Generate a unique carrier quote ID (limited to 50 chars)
        carrierQuoteId: `CQ-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${quote.id.toString().padStart(4, '0')}-${carrier.id.slice(-6)}`
      }
    })

    try {
      await prisma.quoteNote.create({
        data: {
          quoteId: quote.id,
          content: `Carrier ${carrier.name} submitted quote ${carrierQuote.carrierQuoteId} for $${carrierAmountNum.toFixed(2)} (${transitTime} transit).`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'carrier_quote_received',
          isInternal: true
        }
      })
    } catch (noteError) {
      console.error('Failed to log quote note for carrier response:', noteError)
    }

    // Optional: Update quote status if this is the first carrier response
    const carrierQuoteCount = await prisma.carrierQuote.count({
      where: {
        quoteId: quote.id,
        status: 'RECEIVED'
      }
    })

    // If this is the first carrier quote and quote is still in sourcing, update status
    if (carrierQuoteCount === 1 && quote.status === 'SOURCING_RATES') {
      await prisma.quote.update({
        where: { id: quote.id },
        data: { 
          status: 'READY_FOR_REVIEW',
          updatedAt: new Date()
        }
      })
    }

    // Keep Rate table in sync with carrier quote submission (same behavior as Add Manual Quote flow).
    const fallbackFrom = parseCityState(quote.pickupAddress || '')
    const fallbackTo = parseCityState(quote.deliveryAddress || '')
    const fromCity = (quote.pickupCity || fallbackFrom.city || 'Unknown').trim()
    const fromState = (quote.pickupState || fallbackFrom.state || '').trim()
    const toCity = (quote.deliveryCity || fallbackTo.city || 'Unknown').trim()
    const toState = (quote.deliveryState || fallbackTo.state || '').trim()
    const primaryVehicleType = (quote.vehicles?.[0]?.type || '').trim() || null
    const primaryEquipmentType = (quote.vehicles?.[0]?.transportType || 'OPEN').toString().toUpperCase()

    const normalizeVehicleTypeKey = (raw: string): string | null => {
      const v = (raw || '').toLowerCase()
      if (!v) return null
      if (v.includes('sedan')) return 'sedan'
      if (v.includes('suv')) return 'suv'
      if (v.includes('pick')) return 'pickup'
      return v
    }

    const multiRateMap = new Map<string, { baseRate: number; fuelIncl: boolean; fuelPct: number }>()
    if (Array.isArray(multiRates)) {
      for (const mr of multiRates) {
        const key = normalizeVehicleTypeKey(String(mr?.vehicleType ?? ''))
        if (!key) continue
        const base = Number(mr?.baseRate)
        const fuelPctNum = Number(mr?.fuelPct)
        if (Number.isNaN(base) || base <= 0) continue
        multiRateMap.set(key, {
          baseRate: base,
          fuelIncl: Boolean(mr?.fuelIncl),
          fuelPct: Number.isNaN(fuelPctNum) ? 0 : fuelPctNum,
        })
      }
    }

    const isMultiRateSubmission = Array.isArray(multiRates) && multiRates.length > 0
    const requiredMultiTypes = ['sedan', 'suv', 'pickup'] as const
    const vehicleTypeLabelByKey: Record<string, string> = {
      sedan: 'Sedan',
      suv: 'SUV',
      pickup: 'Pickup',
    }

    if (isMultiRateSubmission) {
      const missingTypes = requiredMultiTypes.filter((typeKey) => !multiRateMap.has(typeKey))
      if (missingTypes.length > 0) {
        return NextResponse.json(
          { error: 'By Vehicle Type requires valid rates for Sedan, SUV, and Pickup.' },
          { status: 400 }
        )
      }
    }

    const rateRowsToProcess: Array<{
      vehicleType: string
      equipmentType: string
      baseAmount: number
      fuelIncluded: boolean
      fuelPercent: number
    }> = isMultiRateSubmission
      ? requiredMultiTypes.map((typeKey) => {
          const row = multiRateMap.get(typeKey)!
          return {
            vehicleType: vehicleTypeLabelByKey[typeKey],
            equipmentType: (primaryEquipmentType || 'OPEN').toString().toUpperCase(),
            baseAmount: row.baseRate,
            fuelIncluded: row.fuelIncl,
            fuelPercent: row.fuelIncl ? 0 : row.fuelPct,
          }
        })
      : (() => {
          const quoteVehicles = Array.isArray(quote.vehicles) ? quote.vehicles : []
          const vehiclesToProcess = quoteVehicles.length > 0 ? quoteVehicles : [{ type: primaryVehicleType, transportType: primaryEquipmentType }]
          return (vehiclesToProcess as any[])
            .map((qv) => {
              const vehicleType = (qv?.type || '').trim() || primaryVehicleType
              const equipmentType = (qv?.transportType || primaryEquipmentType || 'OPEN').toString().toUpperCase()
              if (!vehicleType) return null
              const normKey = normalizeVehicleTypeKey(vehicleType) || ''
              const multi = normKey ? multiRateMap.get(normKey) : undefined
              return {
                vehicleType,
                equipmentType,
                baseAmount: multi?.baseRate ?? baseAmount,
                fuelIncluded: multi?.fuelIncl ?? isFuelIncludedInAmount,
                fuelPercent: (multi?.fuelIncl ?? isFuelIncludedInAmount) ? 0 : (multi?.fuelPct ?? fuelPercent),
              }
            })
            .filter(Boolean) as Array<{
            vehicleType: string
            equipmentType: string
            baseAmount: number
            fuelIncluded: boolean
            fuelPercent: number
          }>
        })()

    for (const row of rateRowsToProcess) {
      const vehicleType = row.vehicleType
      const equipmentType = row.equipmentType
      const perBaseAmount = row.baseAmount
      const perFuelIncl = row.fuelIncluded
      const perFuelPct = row.fuelPercent
      const perComputedTotalRate = perFuelIncl
        ? roundCurrency(perBaseAmount)
        : roundCurrency(perBaseAmount * (1 + perFuelPct / 100))
      const perFuelSurcharge = perFuelIncl ? 0 : perFuelPct

      const existingRate = await prisma.rate.findFirst({
        where: {
          deletedAt: null,
          fromCity,
          fromState,
          toCity,
          toState,
          vehicleType,
          equipmentType,
          OR: [
            { carrierId: carrier.id },
            { carrierName: { equals: carrier.name, mode: 'insensitive' } }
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
          totalRate: true
        }
      })

      if (existingRate) {
        const prevBase = Number(existingRate.basePrice)
        const prevFuel = Number(existingRate.fuelSurcharge)
        const prevTotal = Number(existingRate.totalRate)
        const changed =
          Math.abs(prevBase - perBaseAmount) > 0.009 ||
          Math.abs(prevFuel - perFuelSurcharge) > 0.009 ||
          Math.abs(prevTotal - perComputedTotalRate) > 0.009

        await prisma.rate.update({
          where: { id: existingRate.id },
          data: {
            carrierId: carrier.id,
            carrierName: carrier.name,
            fromAddress: quote.pickupAddress || null,
            toAddress: quote.deliveryAddress || null,
            basePrice: perBaseAmount,
            fuelSurcharge: perFuelSurcharge,
            totalRate: perComputedTotalRate,
            validUntil: parsedValidUntil
          }
        })

        if (changed) {
          await prisma.rateChangeHistory.create({
            data: {
              rateId: existingRate.rateId,
              carrierName: carrier.name,
              fromCity,
              fromState,
              toCity,
              toState,
              vehicleType,
              prevBasePrice: prevBase,
              newBasePrice: perBaseAmount,
              prevFuelSurcharge: prevFuel,
              newFuelSurcharge: perFuelSurcharge,
              prevTotalRate: prevTotal,
              newTotalRate: perComputedTotalRate,
              updatedBy: 'Carrier Quote Portal'
            }
          })
        }
      } else {
        await prisma.rate.create({
          data: {
            rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            carrierId: carrier.id,
            carrierName: carrier.name,
            sourceType: RateSourceType.MANUAL_UPLOAD,
            fromCity,
            fromState,
            fromAddress: quote.pickupAddress || null,
            toCity,
            toState,
            toAddress: quote.deliveryAddress || null,
            vehicleType,
            equipmentType,
            basePrice: perBaseAmount,
            fuelSurcharge: perFuelSurcharge,
            totalRate: perComputedTotalRate,
            validUntil: parsedValidUntil
          }
        })
      }
    }

    // Mapping B: when includeFuelSurcharge=false, sync carrier fuel setting and all carrier rates.
    if (!isFuelIncludedInAmount) {
      await syncCarrierFuelSurchargeFromRate({
        carrierId: carrier.id,
        carrierName: carrier.name,
        incomingFuelSurchargePercent: fuelPercent,
        updatedByDisplay: 'Carrier Quote Portal',
      })
    }

    await syncRateBridgeFromQuote({
      quote,
      quoteId: quote.id,
      carrierId: carrier.id,
      action: 'create',
      vehicleType: rateRowsToProcess[0]?.vehicleType || quote.vehicles?.[0]?.type,
      carrierRate: computedTotalRate,
      customerRate: customerAmountNum,
      pickupCity: fromCity,
      pickupProvince: fromState,
      deliveryCity: toCity,
      deliveryProvince: toState,
      pricingOverrides: rateRowsToProcess.map((row) => {
        const total = row.fuelIncluded
          ? roundCurrency(row.baseAmount)
          : roundCurrency(row.baseAmount * (1 + row.fuelPercent / 100))
        return {
          vehicleType: row.vehicleType,
          carrierRate: total,
          customerRate: roundCurrency(total * 1.15),
        }
      }),
    })

    return NextResponse.json({
      success: true,
      message: 'Quote submitted successfully',
      carrierQuoteId: carrierQuote.carrierQuoteId
    })

  } catch (error) {
    console.error('Carrier quote submission error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}