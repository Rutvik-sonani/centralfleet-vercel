import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'
import { applyQuoteCarrierCostUpdate } from '@/lib/admin/quote-carrier-cost-update'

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
    const { carrierCost, carrierQuoteId, updateStatus = true } = body

    const result = await applyQuoteCarrierCostUpdate({
      quoteId: id,
      carrierCost,
      carrierQuoteId,
      updateStatus
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    const { quoteSnapshot, data } = result
    const responseData = {
      id: quoteSnapshot.id,
      quoteId: quoteSnapshot.quoteId,
      status: quoteSnapshot.status,
      ...data,
      updatedAt: quoteSnapshot.updatedAt
    }

    return NextResponse.json({
      success: true,
      data: responseData,
      message: `Carrier cost updated successfully. ${quoteSnapshot.status === 'READY_FOR_REVIEW' ? 'Quote status changed to ready for review.' : ''}`
    })

  } catch (error: unknown) {
    console.error('Error updating carrier cost:', error)
    const message = error instanceof Error ? error.message : String(error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update carrier cost',
        details: message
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