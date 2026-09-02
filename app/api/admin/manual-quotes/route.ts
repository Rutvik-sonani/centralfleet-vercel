import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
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

// POST /api/admin/manual-quotes - Create a manual carrier quote without requiring a carrier request
export async function POST(request: NextRequest) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const body = await request.json()
    const {
      quoteId, // Can be string ID like QTE-20250723-0001 or numeric
      carrierId,
      carrierAmount,
      customerAmount,
      baseRate,
      totalRate,
      includeFuelSurcharge,
      fuelSurchargePercent,
      estimatedPickupDate,
      estimatedDeliveryDate,
      transitDays,
      transportType,
      paymentTerms,
      validUntil,
      responseMessage,
      adminId,
      adminNotes
    } = body

    console.log('Creating manual quote with data:', body)

    // Validate required fields
    if (!quoteId || !carrierId || !carrierAmount || !customerAmount) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote ID, carrier ID, carrier amount, and customer amount are required' 
        },
        { status: 400 }
      )
    }

    const baseAmount = Number(baseRate ?? carrierAmount)
    if (Number.isNaN(baseAmount) || baseAmount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'A valid base amount is required'
        },
        { status: 400 }
      )
    }

    const isFuelIncludedInAmount = Boolean(includeFuelSurcharge)
    const incomingFuelPercent = isFuelIncludedInAmount
      ? 0
      : Number(fuelSurchargePercent)
    if (!isFuelIncludedInAmount && (Number.isNaN(incomingFuelPercent) || incomingFuelPercent < 0)) {
      return NextResponse.json(
        {
          success: false,
          error: 'A valid fuel surcharge % is required when checkbox is off'
        },
        { status: 400 }
      )
    }

    const parsedValidUntil = validUntil ? new Date(validUntil) : null
    if (parsedValidUntil && Number.isNaN(parsedValidUntil.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: 'Valid until date is invalid'
        },
        { status: 400 }
      )
    }

    const computedTotalRate = isFuelIncludedInAmount
      ? roundCurrency(baseAmount)
      : roundCurrency(baseAmount * (1 + incomingFuelPercent / 100))
    const requestedTotalRate = Number(totalRate)
    if (!Number.isNaN(requestedTotalRate) && Math.abs(requestedTotalRate - computedTotalRate) > 0.01) {
      return NextResponse.json(
        {
          success: false,
          error: 'Pricing mismatch detected. Please recalculate and try again.'
        },
        { status: 400 }
      )
    }

    // Get the quote (handle both string and numeric IDs)
    let quote
    if (isNaN(parseInt(quoteId))) {
      // String format like QTE-20250723-0001
      quote = await prisma.quote.findFirst({
        where: { quoteId: quoteId, deletedAt: null },
        select: {
          id: true,
          quoteId: true,
          pickupCity: true,
          pickupState: true,
          pickupAddress: true,
          deliveryCity: true,
          deliveryState: true,
          deliveryAddress: true,
          vehicles: {
            select: {
              type: true,
              transportType: true
            },
            take: 1
          }
        }
      })
    } else {
      // Numeric ID
      quote = await prisma.quote.findFirst({
        where: { id: parseInt(quoteId), deletedAt: null },
        select: {
          id: true,
          quoteId: true,
          pickupCity: true,
          pickupState: true,
          pickupAddress: true,
          deliveryCity: true,
          deliveryState: true,
          deliveryAddress: true,
          vehicles: {
            select: {
              type: true,
              transportType: true
            },
            take: 1
          }
        }
      })
    }

    if (!quote) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Quote not found' 
        },
        { status: 404 }
      )
    }

    // Verify carrier exists
    const carrier = await prisma.carrier.findUnique({
      where: { id: carrierId },
      select: { id: true, name: true }
    })

    if (!carrier) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Carrier not found' 
        },
        { status: 404 }
      )
    }

    // Calculate margin
    const calculatedMargin = computedTotalRate - computedTotalRate
    const calculatedMarginPercentage = 0

    // Check if a carrier request already exists for this quote and carrier
    let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrierId
      }
    })

    // If no request exists, create a dummy one for manual quotes (required by schema)
    if (!carrierRequest) {
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const requestCount = await prisma.carrierQuoteRequest.count({
        where: {
          requestId: {
            startsWith: `MQR-${today}-`
          }
        }
      })
      const manualRequestId = `MQR-${today}-${(requestCount + 1).toString().padStart(4, '0')}`

      carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          requestId: manualRequestId,
          quoteId: quote.id,
          carrierId: carrierId,
          status: 'RESPONDED', // Mark as already responded since it's manual
          priority: 'NORMAL',
          requestMessage: 'Manual quote entry - no request sent',
          internalNotes: adminNotes || 'Manual quote entry',
          sentByAdminId: adminId ? parseInt(adminId) : 1,
          responseReceivedAt: new Date()
        }
      })
    }

    // Create the manual carrier quote linked to the dummy request
    const carrierQuote = await prisma.carrierQuote.create({
      data: {
        quoteId: quote.id,
        carrierId: carrierId,
        carrierRequestId: carrierRequest.id, // Link to carrier request (existing or newly created)
        carrierQuoteId: `MQ-${Date.now()}`, // Manual Quote ID
        status: 'RECEIVED',
        carrierAmount: computedTotalRate,
        customerAmount: computedTotalRate,
        margin: calculatedMargin,
        marginPercentage: parseFloat(calculatedMarginPercentage.toFixed(2)),
        estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
        estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
        transitDays: transitDays ? transitDays.toString() : null,
        transportType: transportType?.toUpperCase() || 'OPEN',
        paymentTerms: paymentTerms || 'Net 30',
        validUntil: parsedValidUntil,
        responseMessage: responseMessage || 'Manual entry by admin',
        reviewedByAdminId: adminId ? parseInt(adminId) : null,
        reviewedAt: adminId ? new Date() : null,
        adminNotes: `${adminNotes || 'Manual quote entry'} | Base: ${baseAmount} | Fuel: ${incomingFuelPercent}% | Total: ${computedTotalRate}`
      },
      include: {
        quote: {
          select: {
            quoteId: true
          }
        },
        carrier: {
          select: {
            name: true
          }
        }
      }
    })

    try {
      await prisma.quoteNote.create({
        data: {
          quoteId: quote.id,
          content: `Manual carrier quote received from ${carrier.name}: ${carrierQuote.carrierQuoteId} for $${computedTotalRate.toFixed(2)}.`,
          type: 'SYSTEM_UPDATE',
          authorName: 'System',
          activityType: 'carrier_quote_received',
          isInternal: true
        }
      })
    } catch (noteError) {
      console.error('Failed to log quote note for manual quote creation:', noteError)
    }

    // Only move REQUESTED -> SOURCING_RATES. Do not regress progressed statuses (e.g., ACCEPTED).
    const sourcingStatusUpdate = await prisma.quote.updateMany({
      where: {
        id: quote.id,
        status: 'REQUESTED'
      },
      data: {
        status: 'SOURCING_RATES',
        updatedAt: new Date()
      }
    })
    const quoteStatusPreserved = sourcingStatusUpdate.count === 0

    // Sync this manual quote into rates table by exact route key.
    const fallbackFrom = parseCityState(quote.pickupAddress || '')
    const fallbackTo = parseCityState(quote.deliveryAddress || '')
    const fromCity = (quote.pickupCity || fallbackFrom.city || 'Unknown').trim()
    const fromState = (quote.pickupState || fallbackFrom.state || '').trim()
    const toCity = (quote.deliveryCity || fallbackTo.city || 'Unknown').trim()
    const toState = (quote.deliveryState || fallbackTo.state || '').trim()
    const firstVehicle = quote.vehicles?.[0]
    const vehicleType = (firstVehicle?.type || '').trim() || null
    const equipmentType = (firstVehicle?.transportType || 'OPEN').toString().toUpperCase()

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

    let routeUpdated = false
    let routeCreated = false
    let carrierFuelUpdatedCount = 0

    if (existingRate) {
      const prevBase = Number(existingRate.basePrice)
      const prevFuel = Number(existingRate.fuelSurcharge)
      const prevTotal = Number(existingRate.totalRate)
      const priceChanged =
        Math.abs(prevBase - baseAmount) > 0.009 ||
        Math.abs(prevFuel - incomingFuelPercent) > 0.009 ||
        Math.abs(prevTotal - computedTotalRate) > 0.009

      await prisma.rate.update({
        where: { id: existingRate.id },
        data: {
          carrierId: carrier.id,
          carrierName: carrier.name,
          fromAddress: quote.pickupAddress || null,
          toAddress: quote.deliveryAddress || null,
          basePrice: baseAmount,
          fuelSurcharge: incomingFuelPercent,
          totalRate: computedTotalRate,
          validUntil: parsedValidUntil
        }
      })
      routeUpdated = true

      if (priceChanged) {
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
            newBasePrice: baseAmount,
            prevFuelSurcharge: prevFuel,
            newFuelSurcharge: incomingFuelPercent,
            prevTotalRate: prevTotal,
            newTotalRate: computedTotalRate,
            updatedBy: 'Manual Quote'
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
          basePrice: baseAmount,
          fuelSurcharge: incomingFuelPercent,
          totalRate: computedTotalRate,
          validUntil: parsedValidUntil
        }
      })
      routeCreated = true
    }

    // Mapping B:
    // - checkbox ON  => includeFuelSurcharge=true, no global fuel sync
    // - checkbox OFF => includeFuelSurcharge=false, run global carrier fuel sync
    if (!isFuelIncludedInAmount) {
      await syncCarrierFuelSurchargeFromRate({
        carrierId: carrier.id,
        carrierName: carrier.name,
        incomingFuelSurchargePercent: incomingFuelPercent,
        updatedByDisplay: 'Manual Quote',
        userId: adminId ? parseInt(adminId) : undefined
      })
      const affectedRates = await prisma.rate.count({
        where: {
          deletedAt: null,
          OR: [{ carrierId: carrier.id }, { carrierName: { equals: carrier.name, mode: 'insensitive' } }]
        }
      })
      carrierFuelUpdatedCount = affectedRates
    }

    console.log('[RATES WEBHOOK] Manual quote saved, sending lane webhook', {
      fromCity,
      fromState,
      toCity,
      toState,
      carrierId: carrier.id,
      vehicleType,
      carrierRate: computedTotalRate,
    })
    try {
      await syncRateBridgeFromQuote({
        quote,
        quoteId: quote.id,
        carrierId: carrier.id,
        action: existingRate ? 'update' : 'create',
        vehicleType,
        carrierRate: computedTotalRate,
        // Manual quote create has no customer price yet — send 0, do not copy carrier rate.
        customerRate: 0,
        pickupCity: fromCity,
        pickupProvince: fromState,
        deliveryCity: toCity,
        deliveryProvince: toState,
      })
    } catch (webhookError) {
      console.error('[RATES WEBHOOK] Manual quote webhook failed:', webhookError)
    }

    return NextResponse.json({
      success: true,
      data: {
        id: carrierQuote.id,
        carrierQuoteId: carrierQuote.carrierQuoteId,
        carrierAmount: carrierQuote.carrierAmount,
        customerAmount: carrierQuote.customerAmount,
        margin: carrierQuote.margin,
        marginPercentage: carrierQuote.marginPercentage,
        receivedAt: carrierQuote.receivedAt,
        carrier: {
          id: carrierId,
          name: carrier.name
        },
        rateSync: {
          routeUpdated,
          routeCreated,
          carrierFuelUpdatedCount
        },
        quoteStatus: {
          transitionedToSourcingRates: sourcingStatusUpdate.count > 0,
          preservedCurrentStatus: quoteStatusPreserved
        }
      },
      message: `Successfully created manual quote from ${carrier.name} for ${quote.quoteId}`
    })

  } catch (error) {
    console.error('Error creating manual quote:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create manual quote',
        details: error.message 
      },
      { status: 500 }
    )
  }
}