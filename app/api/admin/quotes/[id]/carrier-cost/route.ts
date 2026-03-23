import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// PUT /api/admin/quotes/[id]/carrier-cost - Update carrier cost and recalculate margins
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    const body = await request.json()
    
    let numericId: number
    
    // Handle both quote_id (QTE-) and numeric id
    if (id.startsWith('QTE-')) {
      const quote = await prisma.quote.findFirst({
        where: {
          quoteId: id,
          deletedAt: null
        },
        select: { id: true }
      })
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericId = quote.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }

    const { carrierCost, carrierQuoteId, updateStatus = true } = body

    if (!carrierCost || carrierCost <= 0) {
      return NextResponse.json(
        { error: 'Valid carrier cost is required' },
        { status: 400 }
      )
    }

    // Get current quote with vehicles
    const currentQuote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      include: {
        vehicles: true
      }
    })

    if (!currentQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Calculate per-vehicle carrier cost if multiple vehicles
    const carrierCostPerVehicle = currentQuote.vehicles.length > 1 
      ? Math.round(carrierCost / currentQuote.vehicles.length)
      : carrierCost

    // Calculate margin and profit if customer price exists
    let margin = null
    let marginPercentage = null
    let profit = null

    if (currentQuote.totalPrice) {
      profit = currentQuote.totalPrice - carrierCost
      margin = profit
      marginPercentage = (profit / currentQuote.totalPrice) * 100
    }

    // Update quote with carrier cost information
    const updatedQuote = await prisma.quote.update({
      where: { id: numericId },
      data: {
        carrierCost: carrierCost,
        carrierCostPerVehicle: carrierCostPerVehicle,
        selectedCarrierQuoteId: carrierQuoteId,
        margin: margin,
        marginPercentage: marginPercentage,
        profit: profit,
        // Auto-update status based on business logic
        ...(updateStatus && currentQuote.status === 'sourcing_rates' && {
          status: 'ready_for_review'
        }),
        updatedAt: new Date()
      },
      include: {
        vehicles: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            company: true
          }
        }
      }
    })

    // Mark the selected carrier quote if provided
    if (carrierQuoteId) {
      await prisma.carrierQuote.updateMany({
        where: { 
          quoteId: numericId,
          carrierQuoteId: carrierQuoteId
        },
        data: {
          selectedForCustomer: true,
          selectedAt: new Date()
        }
      })
    }

    // Calculate display values for response
    const responseData = {
      id: updatedQuote.id,
      quoteId: updatedQuote.quoteId,
      status: updatedQuote.status,
      carrierCost: updatedQuote.carrierCost,
      carrierCostPerVehicle: updatedQuote.carrierCostPerVehicle,
      customerPrice: updatedQuote.totalPrice,
      pricePerVehicle: updatedQuote.pricePerVehicle,
      margin: updatedQuote.margin,
      marginPercentage: updatedQuote.marginPercentage ? 
        Math.round(updatedQuote.marginPercentage * 100) / 100 : null,
      profit: updatedQuote.profit,
      vehicleCount: updatedQuote.vehicles.length,
      selectedCarrierQuoteId: updatedQuote.selectedCarrierQuoteId,
      updatedAt: updatedQuote.updatedAt
    }

    return NextResponse.json({
      success: true,
      data: responseData,
      message: `Carrier cost updated successfully. ${updatedQuote.status === 'ready_for_review' ? 'Quote status changed to ready for review.' : ''}`
    })

  } catch (error) {
    console.error('Error updating carrier cost:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update carrier cost',
        details: error.message 
      },
      { status: 500 }
    )
  }
}

// GET /api/admin/quotes/[id]/carrier-cost - Get current carrier cost and calculations
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Require admin authentication
  const authError = await requireAdmin(request)
  if (authError) return authError
  
  try {
    const { id } = await params
    
    let numericId: number
    
    // Handle both quote_id (QTE-) and numeric id
    if (id.startsWith('QTE-')) {
      const quote = await prisma.quote.findFirst({
        where: {
          quoteId: id,
          deletedAt: null
        },
        select: { id: true }
      })
      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        )
      }
      numericId = quote.id
    } else {
      numericId = parseInt(id)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID' },
          { status: 400 }
        )
      }
    }

    // Get quote with all carrier cost related data
    const quote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      include: {
        vehicles: true,
        carrierQuotes: {
          where: { selectedForCustomer: true },
          include: {
            carrier: {
              select: {
                id: true,
                name: true,
                rating: true
              }
            }
          }
        }
      }
    })

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Get cheapest available carrier quote if no carrier cost is set
    let cheapestCarrierQuote = null
    if (!quote.carrierCost) {
      cheapestCarrierQuote = await prisma.carrierQuote.findFirst({
        where: { 
          quoteId: numericId,
          status: { in: ['RECEIVED', 'APPROVED'] }
        },
        orderBy: { carrierAmount: 'asc' },
        include: {
          carrier: {
            select: {
              id: true,
              name: true,
              rating: true
            }
          }
        }
      })
    }

    const responseData = {
      quoteId: quote.quoteId,
      status: quote.status,
      carrierCost: quote.carrierCost || 0,
      carrierCostPerVehicle: quote.carrierCostPerVehicle || 0,
      customerPrice: quote.totalPrice || 0,
      pricePerVehicle: quote.pricePerVehicle || 0,
      margin: quote.margin || 0,
      marginPercentage: quote.marginPercentage || 0,
      profit: quote.profit || 0,
      vehicleCount: quote.vehicles.length,
      selectedCarrierQuoteId: quote.selectedCarrierQuoteId,
      selectedCarrier: quote.carrierQuotes[0]?.carrier || null,
      cheapestAvailableQuote: cheapestCarrierQuote ? {
        carrierQuoteId: cheapestCarrierQuote.carrierQuoteId,
        carrierAmount: cheapestCarrierQuote.carrierAmount,
        carrier: cheapestCarrierQuote.carrier
      } : null,
      hasCarrierQuotes: cheapestCarrierQuote !== null,
      ratesCollected: quote.carrierCost > 0
    }

    return NextResponse.json({
      success: true,
      data: responseData
    })

  } catch (error) {
    console.error('Error fetching carrier cost:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch carrier cost',
        details: error.message 
      },
      { status: 500 }
    )
  }
}