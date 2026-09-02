import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuth } from '@/lib/auth'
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

// GET /api/admin/carrier-quotes/[quoteId] - Get single carrier quote details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { quoteId } = await params

    const carrierQuote = await prisma.carrierQuote.findUnique({
      where: { id: quoteId },
      include: {
        carrierRequest: {
          include: {
            sentByAdmin: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            followUps: {
              orderBy: {
                sentAt: 'desc'
              },
              take: 5
            }
          }
        },
        quote: {
          include: {
            user: true,
            vehicles: true
          }
        },
        carrier: {
          include: {
            contacts: true
          }
        },
        contactPerson: true,
        reviewedByAdmin: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    if (!carrierQuote) {
      return NextResponse.json(
        {
          success: false,
          error: 'Carrier quote not found'
        },
        { status: 404 }
      )
    }

    // Transform data
    const transformedQuote = {
      id: carrierQuote.id,
      carrierQuoteId: carrierQuote.carrierQuoteId,
      status: carrierQuote.status.toLowerCase(),

      // Request info
      request: {
        id: carrierQuote.carrierRequest.id,
        requestId: carrierQuote.carrierRequest.requestId,
        status: carrierQuote.carrierRequest.status.toLowerCase(),
        sentAt: carrierQuote.carrierRequest.sentAt,
        requestMessage: carrierQuote.carrierRequest.requestMessage,
        followUpCount: carrierQuote.carrierRequest.followUpCount,
        recentFollowUps: carrierQuote.carrierRequest.followUps,
        sentBy: carrierQuote.carrierRequest.sentByAdmin
      },

      // Quote info
      quote: {
        id: carrierQuote.quote.id,
        quoteId: carrierQuote.quote.quoteId,
        status: carrierQuote.quote.status.toLowerCase(),
        customer: {
          id: carrierQuote.quote.user.id,
          name: `${carrierQuote.quote.user.firstName} ${carrierQuote.quote.user.lastName}`,
          company: carrierQuote.quote.user.company,
          email: carrierQuote.quote.user.email
        },
        route: {
          pickup: {
            address: carrierQuote.quote.pickupAddress,
            city: carrierQuote.quote.pickupCity,
            state: carrierQuote.quote.pickupState,
            zip: carrierQuote.quote.pickupZip,
            date: carrierQuote.quote.pickupDate,
            contact: carrierQuote.quote.pickupContactName,
            phone: carrierQuote.quote.pickupContactPhone,
            email: carrierQuote.quote.pickupContactEmail
          },
          delivery: {
            address: carrierQuote.quote.deliveryAddress,
            city: carrierQuote.quote.deliveryCity,
            state: carrierQuote.quote.deliveryState,
            zip: carrierQuote.quote.deliveryZip,
            date: carrierQuote.quote.deliveryDate,
            contact: carrierQuote.quote.deliveryContactName,
            phone: carrierQuote.quote.deliveryContactPhone,
            email: carrierQuote.quote.deliveryContactEmail
          }
        },
        vehicles: carrierQuote.quote.vehicles.map(v => ({
          id: v.id,
          year: v.year,
          make: v.make,
          model: v.model,
          vin: v.vin,
          condition: v.condition.toLowerCase(),
          transportType: v.transportType.toLowerCase()
        })),
        specialInstructions: carrierQuote.quote.specialInstructions,
        currentPricing: {
          pricePerVehicle: carrierQuote.quote.pricePerVehicle,
          totalPrice: carrierQuote.quote.totalPrice,
          validUntil: carrierQuote.quote.validUntil,
          transitDays: carrierQuote.quote.transitDays
        }
      },

      // Carrier info
      carrier: {
        id: carrierQuote.carrier.id,
        name: carrierQuote.carrier.name,
        dotNumber: carrierQuote.carrier.dotNumber,
        mcNumber: carrierQuote.carrier.mcNumber,
        rating: carrierQuote.carrier.rating,
        performanceScore: carrierQuote.carrier.performanceScore,
        totalLoads: carrierQuote.carrier.totalLoads,
        onTimeRate: carrierQuote.carrier.onTimeRate,
        avgResponseTime: carrierQuote.carrier.avgResponseTime,
        preferred: carrierQuote.carrier.preferred,
        verified: carrierQuote.carrier.verified,
        status: carrierQuote.carrier.status.toLowerCase(),
        contacts: carrierQuote.carrier.contacts.map(c => ({
          id: c.id,
          name: c.name,
          title: c.title,
          email: c.email,
          phone: c.phone,
          type: c.type.toLowerCase(),
          isPrimary: c.isPrimary
        }))
      },

      // Pricing details
      pricing: {
        carrierAmount: carrierQuote.carrierAmount,
        customerAmount: carrierQuote.customerAmount,
        margin: carrierQuote.margin,
        marginPercentage: carrierQuote.marginPercentage,
        paymentTerms: carrierQuote.paymentTerms
      },

      // Service details
      service: {
        estimatedPickupDate: carrierQuote.estimatedPickupDate,
        estimatedDeliveryDate: carrierQuote.estimatedDeliveryDate,
        transitDays: carrierQuote.transitDays,
        transportType: carrierQuote.transportType?.toLowerCase(),
        expeditedService: carrierQuote.expeditedService,
        trackingIncluded: carrierQuote.trackingIncluded,
        storageAvailable: carrierQuote.storageAvailable
      },

      // Insurance
      insurance: {
        coverage: carrierQuote.insuranceCoverage,
        deductible: carrierQuote.deductible
      },

      // Terms and conditions
      terms: {
        validUntil: carrierQuote.validUntil,
        cancellationTerms: carrierQuote.cancellationTerms,
        specialRequirements: carrierQuote.specialRequirements
      },

      // Contact
      contactPerson: carrierQuote.contactPerson ? {
        id: carrierQuote.contactPerson.id,
        name: carrierQuote.contactPerson.name,
        title: carrierQuote.contactPerson.title,
        email: carrierQuote.contactPerson.email,
        phone: carrierQuote.contactPerson.phone
      } : null,

      // Communication
      responseMessage: carrierQuote.responseMessage,
      attachmentUrls: carrierQuote.attachmentUrls,

      // Admin tracking
      receivedAt: carrierQuote.receivedAt,
      reviewedAt: carrierQuote.reviewedAt,
      reviewedBy: carrierQuote.reviewedByAdmin,
      adminNotes: carrierQuote.adminNotes,
      selectedForCustomer: carrierQuote.selectedForCustomer,
      selectedAt: carrierQuote.selectedAt,

      // Meta
      createdAt: carrierQuote.createdAt,
      updatedAt: carrierQuote.updatedAt
    }

    return NextResponse.json({
      success: true,
      data: transformedQuote
    })

  } catch (error) {
    console.error('Error fetching carrier quote:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch carrier quote',
        details: error.message
      },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/carrier-quotes/[quoteId] - Update carrier quote (review, select, reject)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { quoteId } = await params
    const body = await request.json()
    const {
      action,
      status,
      adminId,
      adminNotes,
      pricing,
      customerQuoteData
    } = body

    if (!adminId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Admin ID is required'
        },
        { status: 400 }
      )
    }

    const carrierQuote = await prisma.carrierQuote.findUnique({
      where: { id: quoteId },
      include: {
        quote: {
          include: {
            vehicles: {
              select: {
                type: true,
                transportType: true
              },
              take: 1
            }
          }
        },
        carrier: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    if (!carrierQuote) {
      return NextResponse.json(
        {
          success: false,
          error: 'Carrier quote not found'
        },
        { status: 404 }
      )
    }

    let updatedQuote
    let message = 'Quote updated successfully'

    if (action === 'review') {
      // Mark quote as reviewed
      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: {
          status: 'UNDER_REVIEW',
          reviewedByAdminId: parseInt(adminId),
          reviewedAt: new Date(),
          adminNotes: adminNotes || carrierQuote.adminNotes
        }
      })
      message = 'Quote marked as under review'

    } else if (action === 'approve') {
      // Approve quote
      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: {
          status: 'APPROVED',
          reviewedByAdminId: parseInt(adminId),
          reviewedAt: new Date(),
          adminNotes: adminNotes || carrierQuote.adminNotes
        }
      })
      message = 'Quote approved successfully'

    } else if (action === 'reject') {
      // Reject quote
      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: {
          status: 'REJECTED',
          reviewedByAdminId: parseInt(adminId),
          reviewedAt: new Date(),
          adminNotes: adminNotes || carrierQuote.adminNotes
        }
      })
      message = 'Quote rejected'

    } else if (action === 'select_for_customer') {
      // Select this quote for the customer

      // First, unselect any other quotes for this quote
      await prisma.carrierQuote.updateMany({
        where: {
          quoteId: carrierQuote.quoteId,
          selectedForCustomer: true
        },
        data: {
          selectedForCustomer: false,
          selectedAt: null
        }
      })

      // Select this quote
      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: {
          status: 'SELECTED',
          selectedForCustomer: true,
          selectedAt: new Date(),
          reviewedByAdminId: parseInt(adminId),
          reviewedAt: new Date(),
          adminNotes: adminNotes || carrierQuote.adminNotes
        }
      })

      // Update the customer quote with this pricing
      if (customerQuoteData) {
        await prisma.quote.update({
          where: { id: carrierQuote.quoteId },
          data: {
            pricePerVehicle: customerQuoteData.pricePerVehicle ?
              parseFloat(customerQuoteData.pricePerVehicle) : carrierQuote.customerAmount,
            totalPrice: customerQuoteData.totalPrice ?
              parseFloat(customerQuoteData.totalPrice) : carrierQuote.customerAmount,
            validUntil: customerQuoteData.validUntil ?
              new Date(customerQuoteData.validUntil) : carrierQuote.validUntil,
            transitDays: carrierQuote.transitDays,
            status: 'SENT',
            sentAt: new Date()
          }
        })
      }

      message = `Selected quote from ${carrierQuote.carrier.name} for customer`

    } else if (action === 'update_pricing' && pricing) {
      // Update quote pricing
      const newMargin = parseFloat(pricing.customerAmount) - parseFloat(pricing.carrierAmount)
      const newMarginPercentage = (newMargin / parseFloat(pricing.customerAmount)) * 100

      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: {
          carrierAmount: pricing.carrierAmount ? parseFloat(pricing.carrierAmount) : carrierQuote.carrierAmount,
          customerAmount: pricing.customerAmount ? parseFloat(pricing.customerAmount) : carrierQuote.customerAmount,
          margin: newMargin,
          marginPercentage: parseFloat(newMarginPercentage.toFixed(2)),
          paymentTerms: pricing.paymentTerms || carrierQuote.paymentTerms,
          validUntil: pricing.validUntil ? new Date(pricing.validUntil) : carrierQuote.validUntil,
          reviewedByAdminId: parseInt(adminId),
          reviewedAt: new Date(),
          adminNotes: adminNotes || carrierQuote.adminNotes
        }
      })
      message = 'Quote pricing updated successfully'

      const quoteForLane = carrierQuote.quote as {
        pickupCity?: string | null
        pickupState?: string | null
        pickupAddress?: string | null
        deliveryCity?: string | null
        deliveryState?: string | null
        deliveryAddress?: string | null
        vehicles?: Array<{ type?: string | null }>
      }
      if (carrierQuote.carrier?.id) {
        await syncRateBridgeFromQuote({
          quote: quoteForLane,
          quoteId: carrierQuote.quoteId,
          carrierId: carrierQuote.carrier.id,
          action: 'update',
          vehicleType: quoteForLane.vehicles?.[0]?.type,
          carrierRate: Number(updatedQuote.carrierAmount),
          customerRate: Number(updatedQuote.customerAmount),
        })
      }

    } else if (action === 'edit_received_quote') {
      // Update received quote details
      const hasValidUntilField = Boolean(pricing && Object.prototype.hasOwnProperty.call(pricing, 'validUntil'))
      const parsedValidUntil = hasValidUntilField
        ? (pricing.validUntil ? new Date(pricing.validUntil) : null)
        : null
      if (parsedValidUntil && Number.isNaN(parsedValidUntil.getTime())) {
        return NextResponse.json(
          {
            success: false,
            error: 'Valid until date is invalid'
          },
          { status: 400 }
        )
      }
      const updateData: any = {
        reviewedByAdminId: parseInt(adminId),
        reviewedAt: new Date(),
        updatedAt: new Date()
      }
      if (hasValidUntilField) {
        updateData.validUntil = parsedValidUntil
      }

      // Update carrierAmount if provided
      if (pricing && pricing.quoteAmount !== undefined) {
        const baseRate = Number(pricing.baseRate ?? pricing.quoteAmount)
        const includeFuelSurcharge = Boolean(pricing.includeFuelSurcharge)
        const fuelSurchargePercent = includeFuelSurcharge ? 0 : Number(pricing.fuelSurchargePercent)
        const computedTotalRate = includeFuelSurcharge
          ? roundCurrency(baseRate)
          : roundCurrency(baseRate * (1 + fuelSurchargePercent / 100))

        updateData.carrierAmount = computedTotalRate

        // Recalculate margin if customer amount exists
        if (carrierQuote.customerAmount) {
          const newMargin = parseFloat(carrierQuote.customerAmount) - computedTotalRate
          const newMarginPercentage = (newMargin / parseFloat(carrierQuote.customerAmount)) * 100
          updateData.margin = newMargin
          updateData.marginPercentage = parseFloat(newMarginPercentage.toFixed(2))
        }

        const quoteData = carrierQuote.quote as any
        const fallbackFrom = parseCityState(quoteData.pickupAddress || '')
        const fallbackTo = parseCityState(quoteData.deliveryAddress || '')
        const fromCity = (quoteData.pickupCity || fallbackFrom.city || 'Unknown').trim()
        const fromState = (quoteData.pickupState || fallbackFrom.state || '').trim()
        const toCity = (quoteData.deliveryCity || fallbackTo.city || 'Unknown').trim()
        const toState = (quoteData.deliveryState || fallbackTo.state || '').trim()
        const vehicleType = (quoteData.vehicles?.[0]?.type || '').trim() || null
        const equipmentType = (quoteData.vehicles?.[0]?.transportType || 'OPEN').toString().toUpperCase()
        const carrierId = carrierQuote.carrier?.id
        const carrierName = (carrierQuote.carrier?.name || '').trim()

        let laneRateAction: 'create' | 'update' | null = null

        if (Number.isFinite(baseRate) && baseRate > 0 && Number.isFinite(fuelSurchargePercent) && fuelSurchargePercent >= 0 && carrierId) {
          const existingRate = await prisma.rate.findFirst({
            where: {
              deletedAt: null,
              isDisabled: false,
              fromCity,
              fromState,
              toCity,
              toState,
              vehicleType,
              equipmentType,
              OR: [
                { carrierId },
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
              totalRate: true
            }
          })

          laneRateAction = existingRate ? 'update' : 'create'

          if (existingRate) {
            const prevBase = Number(existingRate.basePrice)
            const prevFuel = Number(existingRate.fuelSurcharge)
            const prevTotal = Number(existingRate.totalRate)
            const changed =
              Math.abs(prevBase - baseRate) > 0.009 ||
              Math.abs(prevFuel - fuelSurchargePercent) > 0.009 ||
              Math.abs(prevTotal - computedTotalRate) > 0.009
            await prisma.$transaction(async (tx) => {
              const newRate = await tx.rate.create({
                data: {
                  rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
                  carrierId,
                  carrierName,
                  sourceType: RateSourceType.MANUAL_UPLOAD,
                  fromCity,
                  fromState,
                  fromAddress: quoteData.pickupAddress || null,
                  toCity,
                  toState,
                  toAddress: quoteData.deliveryAddress || null,
                  vehicleType,
                  equipmentType,
                  basePrice: baseRate,
                  fuelSurcharge: fuelSurchargePercent,
                  totalRate: computedTotalRate,
                  ...(hasValidUntilField ? { validUntil: parsedValidUntil } : {}),
                  isDisabled: false
                },
                select: {
                  id: true
                }
              })

              await tx.rate.update({
                where: { id: existingRate.id },
                data: {
                  isDisabled: true,
                  supersededByRateId: newRate.id,
                  supersededAt: new Date()
                }
              })

              if (changed) {
                await tx.rateChangeHistory.create({
                  data: {
                    rateId: existingRate.rateId,
                    carrierName,
                    fromCity,
                    fromState,
                    toCity,
                    toState,
                    vehicleType,
                    prevBasePrice: prevBase,
                    newBasePrice: baseRate,
                    prevFuelSurcharge: prevFuel,
                    newFuelSurcharge: fuelSurchargePercent,
                    prevTotalRate: prevTotal,
                    newTotalRate: computedTotalRate,
                    updatedBy: 'Price Board Edit'
                  }
                })
              }
            })
          } else {
            await prisma.rate.create({
              data: {
                rateId: `R-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
                carrierId,
                carrierName,
                sourceType: RateSourceType.MANUAL_UPLOAD,
                fromCity,
                fromState,
                fromAddress: quoteData.pickupAddress || null,
                toCity,
                toState,
                toAddress: quoteData.deliveryAddress || null,
                vehicleType,
                equipmentType,
                basePrice: baseRate,
                fuelSurcharge: fuelSurchargePercent,
                totalRate: computedTotalRate,
                ...(hasValidUntilField ? { validUntil: parsedValidUntil } : {}),
                isDisabled: false
              }
            })
          }

          // Mapping B: checkbox OFF => apply carrier-wide fuel surcharge sync
          if (!includeFuelSurcharge) {
            await syncCarrierFuelSurchargeFromRate({
              carrierId,
              carrierName,
              incomingFuelSurchargePercent: fuelSurchargePercent,
              updatedByDisplay: 'Price Board Edit',
              userId: parseInt(adminId)
            })
          }

          await syncRateBridgeFromQuote({
            quote: quoteData,
            quoteId: carrierQuote.quoteId,
            carrierId,
            action: laneRateAction || 'create',
            vehicleType,
            carrierRate: computedTotalRate,
            customerRate:
              Number(pricing?.customerAmount ?? carrierQuote.customerAmount) ||
              undefined,
            pickupCity: fromCity,
            pickupProvince: fromState,
            deliveryCity: toCity,
            deliveryProvince: toState,
          })
        }
      }

      // Update transitDays if provided
      if (pricing && pricing.transitDays !== undefined) {
        updateData.transitDays = pricing.transitDays
      }

      // Update adminNotes if provided
      if (pricing && pricing.notes !== undefined) {
        updateData.adminNotes = pricing.notes
      }

      updatedQuote = await prisma.carrierQuote.update({
        where: { id: quoteId },
        data: updateData
      })
      message = 'Received quote updated successfully'

      // If this carrier quote is the one selected for the main quote, sync margin, carrier cost, and transit days to the Quote row
      const mainQuote = carrierQuote.quote as { id: number; totalPrice: unknown; selectedCarrierQuoteId?: string | null; vehicles?: { length: number } }
      if (mainQuote.selectedCarrierQuoteId === carrierQuote.carrierQuoteId && updatedQuote) {
        const totalPrice = Number(mainQuote.totalPrice) || 0
        const carrierAmount = Number(updatedQuote.carrierAmount) || 0
        const profit = totalPrice - carrierAmount
        const marginPct = totalPrice > 0 ? (profit / totalPrice) * 100 : 0
        const vehicleCount = mainQuote.vehicles?.length ?? 1
        await prisma.quote.update({
          where: { id: carrierQuote.quoteId },
          data: {
            carrierCost: carrierAmount,
            carrierCostPerVehicle: vehicleCount > 0 ? carrierAmount / vehicleCount : carrierAmount,
            margin: profit,
            marginPercentage: marginPct,
            profit,
            ...(updatedQuote.transitDays != null ? { transitDays: updatedQuote.transitDays } : {}),
            updatedAt: new Date()
          }
        })
      }

    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid action'
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updatedQuote.id,
        status: updatedQuote.status.toLowerCase(),
        carrierAmount: updatedQuote.carrierAmount,
        customerAmount: updatedQuote.customerAmount,
        margin: updatedQuote.margin,
        marginPercentage: updatedQuote.marginPercentage,
        selectedForCustomer: updatedQuote.selectedForCustomer,
        selectedAt: updatedQuote.selectedAt,
        reviewedAt: updatedQuote.reviewedAt,
        updatedAt: updatedQuote.updatedAt
      },
      message
    })

  } catch (error) {
    console.error('Error updating carrier quote:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update carrier quote',
        details: error.message
      },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/carrier-quotes/[quoteId] - Delete carrier quote and linked manual rates
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ quoteId: string }> }
) {
  const authError = await requireAdmin(request)
  if (authError) return authError

  try {
    const { quoteId } = await params
    const adminId = new URL(request.url).searchParams.get('adminId')

    const carrierQuote = await prisma.carrierQuote.findUnique({
      where: { id: quoteId },
      include: {
        carrier: {
          select: {
            id: true,
            name: true
          }
        },
        assignedOrders: {
          where: {
            deletedAt: null
          },
          select: {
            id: true,
            orderId: true,
            status: true
          }
        },
        quote: {
          select: {
            id: true,
            selectedCarrierQuoteId: true,
            pickupAddress: true,
            pickupCity: true,
            pickupState: true,
            deliveryAddress: true,
            deliveryCity: true,
            deliveryState: true,
            vehicles: {
              select: {
                type: true,
                transportType: true
              },
              take: 1
            }
          }
        }
      }
    })

    if (!carrierQuote) {
      return NextResponse.json(
        {
          success: false,
          error: 'Carrier quote not found'
        },
        { status: 404 }
      )
    }

    if (carrierQuote.assignedOrders.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot delete this quote because it is assigned to active order(s): ${carrierQuote.assignedOrders
            .map((o) => o.orderId)
            .join(', ')}`,
          data: {
            assignedOrders: carrierQuote.assignedOrders.map((o) => ({
              orderId: o.orderId,
              status: o.status
            }))
          }
        },
        { status: 409 }
      )
    }

    const quoteData = carrierQuote.quote as any
    const fallbackFrom = parseCityState(quoteData.pickupAddress || '')
    const fallbackTo = parseCityState(quoteData.deliveryAddress || '')
    const fromCity = (quoteData.pickupCity || fallbackFrom.city || 'Unknown').trim()
    const fromState = (quoteData.pickupState || fallbackFrom.state || '').trim()
    const toCity = (quoteData.deliveryCity || fallbackTo.city || 'Unknown').trim()
    const toState = (quoteData.deliveryState || fallbackTo.state || '').trim()
    const vehicleType = (quoteData.vehicles?.[0]?.type || '').trim() || null
    const equipmentType = (quoteData.vehicles?.[0]?.transportType || 'OPEN').toString().toUpperCase()
    const carrierId = carrierQuote.carrier?.id
    const carrierName = (carrierQuote.carrier?.name || '').trim()

    const associatedRates = await prisma.rate.findMany({
      where: {
        deletedAt: null,
        sourceType: RateSourceType.MANUAL_UPLOAD,
        fromCity,
        fromState,
        toCity,
        toState,
        vehicleType,
        equipmentType,
        OR: [
          { carrierId },
          { carrierName: { equals: carrierName, mode: 'insensitive' } }
        ]
      },
      select: {
        id: true
      }
    })

    const rateIdsToDelete = associatedRates.map((rate) => rate.id)

    await prisma.$transaction(async (tx) => {
      if (carrierQuote.quote.selectedCarrierQuoteId === carrierQuote.carrierQuoteId) {
        await tx.quote.update({
          where: { id: carrierQuote.quote.id },
          data: {
            selectedCarrierQuoteId: null,
            carrierCost: null,
            carrierCostPerVehicle: null,
            margin: null,
            marginPercentage: null,
            profit: null,
            updatedAt: new Date()
          }
        })
      }

      if (rateIdsToDelete.length > 0) {
        await tx.rate.deleteMany({
          where: {
            id: { in: rateIdsToDelete }
          }
        })
      }

      await tx.carrierQuote.delete({
        where: { id: quoteId }
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Carrier quote and associated rates deleted successfully',
      data: {
        deletedCarrierQuoteId: quoteId,
        deletedRateCount: rateIdsToDelete.length,
        requestedByAdminId: adminId ? Number(adminId) : null
      }
    })
  } catch (error) {
    console.error('Error deleting carrier quote:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete carrier quote',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}