import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/middleware/auth'

// POST /api/admin/quotes/[id]/auto-select-carrier - Automatically select cheapest carrier and update quote
export async function POST(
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

    const { 
      selectionCriteria = 'cheapest', // 'cheapest', 'best_rating', 'fastest'
      updateQuoteStatus = true,
      adminNotes = ''
    } = body

    // Get current quote with vehicles and pricing
    const currentQuote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      include: {
        vehicles: true,
        pricing: true
      }
    })

    if (!currentQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Get all available carrier quotes
    const availableQuotes = await prisma.carrierQuote.findMany({
      where: {
        quoteId: numericId,
        status: 'RECEIVED'
      },
      include: {
        carrier: {
          select: {
            id: true,
            name: true,
            rating: true,
            performanceScore: true,
            onTimeRate: true,
            preferred: true
          }
        }
      }
    })

    if (availableQuotes.length === 0) {
      return NextResponse.json(
        { error: 'No carrier quotes available for selection' },
        { status: 400 }
      )
    }

    // Select carrier based on criteria
    let selectedQuote
    switch (selectionCriteria) {
      case 'best_rating':
        selectedQuote = availableQuotes.reduce((best, current) => 
          (current.carrier.rating || 0) > (best.carrier.rating || 0) ? current : best
        )
        break
      case 'fastest':
        selectedQuote = availableQuotes.reduce((fastest, current) => 
          (current.transitDays || 999) < (fastest.transitDays || 999) ? current : fastest
        )
        break
      case 'cheapest':
      default:
        selectedQuote = availableQuotes.reduce((cheapest, current) => 
          current.carrierAmount < cheapest.carrierAmount ? current : cheapest
        )
        break
    }

    // Calculate carrier cost per vehicle
    const carrierCostPerVehicle = currentQuote.vehicles.length > 1 
      ? Math.round(selectedQuote.carrierAmount / currentQuote.vehicles.length)
      : selectedQuote.carrierAmount

    // Calculate margin and profit if customer price exists
    let margin = null
    let marginPercentage = null
    let profit = null

    if (currentQuote.pricing?.totalPrice) {
      profit = currentQuote.pricing.totalPrice - selectedQuote.carrierAmount
      margin = profit
      marginPercentage = (profit / currentQuote.pricing.totalPrice) * 100
    }

    // Update all carrier quotes selection status
    await prisma.carrierQuote.updateMany({
      where: { quoteId: numericId },
      data: { selectedForCustomer: false, selectedAt: null }
    })

    // Mark the selected quote
    await prisma.carrierQuote.update({
      where: { id: selectedQuote.id },
      data: {
        selectedForCustomer: true,
        selectedAt: new Date(),
        adminNotes: adminNotes || `Auto-selected as ${selectionCriteria} option`
      }
    })

    // Update the main quote
    const updatedQuote = await prisma.quote.update({
      where: { id: numericId },
      data: {
        carrierCost: selectedQuote.carrierAmount,
        carrierCostPerVehicle: carrierCostPerVehicle,
        selectedCarrierQuoteId: selectedQuote.carrierQuoteId,
        margin: margin,
        marginPercentage: marginPercentage,
        profit: profit,
        // Auto-update status based on business logic
        ...(updateQuoteStatus && currentQuote.status === 'sourcing_rates' && {
          status: 'ready_for_review'
        }),
        updatedAt: new Date()
      },
      include: {
        vehicles: true,
        pricing: true
      }
    })

    // Create audit log for carrier selection
    await prisma.carrierQuote.update({
      where: { id: selectedQuote.id },
      data: {
        adminNotes: `${adminNotes || ''} Selected automatically using ${selectionCriteria} criteria. Carrier amount: $${selectedQuote.carrierAmount}, Margin: ${marginPercentage ? marginPercentage.toFixed(2) + '%' : 'N/A'}`
      }
    })

    // Prepare response data
    const responseData = {
      quote: {
        id: updatedQuote.id,
        quoteId: updatedQuote.quoteId,
        status: updatedQuote.status,
        carrierCost: updatedQuote.carrierCost,
        carrierCostPerVehicle: updatedQuote.carrierCostPerVehicle,
        customerPrice: updatedQuote.pricing?.totalPrice,
        margin: updatedQuote.margin,
        marginPercentage: updatedQuote.marginPercentage ? 
          Math.round(updatedQuote.marginPercentage * 100) / 100 : null,
        profit: updatedQuote.profit,
        vehicleCount: updatedQuote.vehicles.length,
        statusChanged: updatedQuote.status !== currentQuote.status
      },
      selectedCarrier: {
        id: selectedQuote.carrier.id,
        name: selectedQuote.carrier.name,
        rating: selectedQuote.carrier.rating,
        performanceScore: selectedQuote.carrier.performanceScore,
        carrierQuoteId: selectedQuote.carrierQuoteId,
        carrierAmount: selectedQuote.carrierAmount,
        estimatedPickupDate: selectedQuote.estimatedPickupDate,
        estimatedDeliveryDate: selectedQuote.estimatedDeliveryDate,
        transitDays: selectedQuote.transitDays,
        selectionCriteria: selectionCriteria
      },
      alternatives: availableQuotes
        .filter(q => q.id !== selectedQuote.id)
        .map(q => ({
          carrierName: q.carrier.name,
          carrierAmount: q.carrierAmount,
          rating: q.carrier.rating,
          transitDays: q.transitDays,
          difference: q.carrierAmount - selectedQuote.carrierAmount
        }))
        .sort((a, b) => a.carrierAmount - b.carrierAmount)
    }

    return NextResponse.json({
      success: true,
      data: responseData,
      message: `Carrier automatically selected using ${selectionCriteria} criteria. ${updatedQuote.status !== currentQuote.status ? 'Quote status updated to ready for review.' : ''}`
    })

  } catch (error) {
    console.error('Error auto-selecting carrier:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to auto-select carrier',
        details: error.message 
      },
      { status: 500 }
    )
  }
}

// GET /api/admin/quotes/[id]/auto-select-carrier - Get selection recommendations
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

    const activeQuote = await prisma.quote.findFirst({
      where: {
        id: numericId,
        deletedAt: null
      },
      select: { id: true }
    })

    if (!activeQuote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Get available carrier quotes with analysis
    const availableQuotes = await prisma.carrierQuote.findMany({
      where: {
        quoteId: numericId,
        status: 'RECEIVED'
      },
      include: {
        carrier: {
          select: {
            id: true,
            name: true,
            rating: true,
            performanceScore: true,
            onTimeRate: true,
            preferred: true
          }
        }
      },
      orderBy: {
        carrierAmount: 'asc'
      }
    })

    if (availableQuotes.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          hasQuotes: false,
          recommendations: [],
          message: 'No carrier quotes available yet'
        }
      })
    }

    // Calculate recommendations
    const cheapest = availableQuotes[0]
    const bestRated = availableQuotes.reduce((best, current) => 
      (current.carrier.rating || 0) > (best.carrier.rating || 0) ? current : best
    )
    const fastest = availableQuotes.reduce((fastest, current) => 
      (current.transitDays || 999) < (fastest.transitDays || 999) ? current : fastest
    )

    const recommendations = [
      {
        type: 'cheapest',
        carrier: cheapest.carrier,
        carrierQuoteId: cheapest.carrierQuoteId,
        amount: cheapest.carrierAmount,
        reason: `Lowest cost at $${cheapest.carrierAmount}`,
        savings: 0,
        priority: 'high'
      },
      {
        type: 'best_rating',
        carrier: bestRated.carrier,
        carrierQuoteId: bestRated.carrierQuoteId,
        amount: bestRated.carrierAmount,
        reason: `Highest rating: ${bestRated.carrier.rating}/5`,
        extraCost: bestRated.carrierAmount - cheapest.carrierAmount,
        priority: bestRated.carrier.rating >= 4.5 ? 'high' : 'medium'
      },
      {
        type: 'fastest',
        carrier: fastest.carrier,
        carrierQuoteId: fastest.carrierQuoteId,
        amount: fastest.carrierAmount,
        reason: `Fastest delivery: ${fastest.transitDays} days`,
        extraCost: fastest.carrierAmount - cheapest.carrierAmount,
        priority: fastest.transitDays <= 5 ? 'high' : 'medium'
      }
    ].filter((rec, index, arr) => 
      // Remove duplicates where same carrier appears in multiple categories
      arr.findIndex(r => r.carrier.id === rec.carrier.id) === index
    )

    return NextResponse.json({
      success: true,
      data: {
        hasQuotes: true,
        totalQuotes: availableQuotes.length,
        priceRange: {
          min: cheapest.carrierAmount,
          max: availableQuotes[availableQuotes.length - 1].carrierAmount,
          spread: availableQuotes[availableQuotes.length - 1].carrierAmount - cheapest.carrierAmount
        },
        recommendations,
        allQuotes: availableQuotes.map(q => ({
          carrierQuoteId: q.carrierQuoteId,
          carrier: q.carrier,
          amount: q.carrierAmount,
          margin: q.margin,
          marginPercentage: q.marginPercentage,
          transitDays: q.transitDays,
          estimatedPickupDate: q.estimatedPickupDate,
          estimatedDeliveryDate: q.estimatedDeliveryDate,
          receivedAt: q.receivedAt
        }))
      }
    })

  } catch (error) {
    console.error('Error getting carrier recommendations:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to get recommendations',
        details: error.message 
      },
      { status: 500 }
    )
  }
}