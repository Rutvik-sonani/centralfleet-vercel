import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST /api/webhooks/rate-sourcing - Handle carrier quote responses from external rate sourcing
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate webhook signature if needed (add your signature verification logic here)
    // const signature = request.headers.get('x-webhook-signature')
    // if (!verifyWebhookSignature(body, signature)) {
    //   return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    // }

    const {
      quoteId,           // Can be QTE-xxx or numeric ID
      carrierId,         // Carrier identifier
      carrierQuoteId,    // External carrier quote reference
      carrierAmount,     // Carrier's quoted price
      estimatedPickupDate,
      estimatedDeliveryDate,
      transitDays,
      transportType,
      paymentTerms,
      validUntil,
      responseMessage,
      contactInfo,
      attachments = []
    } = body

    // Validate required fields
    if (!quoteId || !carrierId || !carrierAmount) {
      return NextResponse.json(
        { error: 'Quote ID, carrier ID, and carrier amount are required' },
        { status: 400 }
      )
    }

    // Find the quote
    let quote
    if (quoteId.toString().startsWith('QTE-')) {
      quote = await prisma.quote.findUnique({
        where: { quoteId: quoteId },
        include: {
          vehicles: true,
          pricing: true
        }
      })
    } else {
      const numericId = parseInt(quoteId)
      if (isNaN(numericId)) {
        return NextResponse.json(
          { error: 'Invalid quote ID format' },
          { status: 400 }
        )
      }
      quote = await prisma.quote.findUnique({
        where: { id: numericId },
        include: {
          vehicles: true,
          pricing: true
        }
      })
    }

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    // Find or create carrier
    let carrier = await prisma.carrier.findUnique({
      where: { id: carrierId }
    })

    if (!carrier) {
      return NextResponse.json(
        { error: 'Carrier not found' },
        { status: 404 }
      )
    }

    // Find existing carrier request or create one
    let carrierRequest = await prisma.carrierQuoteRequest.findFirst({
      where: {
        quoteId: quote.id,
        carrierId: carrierId
      }
    })

    if (!carrierRequest) {
      // Create a carrier request if it doesn't exist (for external webhooks)
      carrierRequest = await prisma.carrierQuoteRequest.create({
        data: {
          quoteId: quote.id,
          carrierId: carrierId,
          requestId: `REQ-${Date.now()}-${carrierId}`,
          status: 'SENT',
          sentAt: new Date(),
          requestDetails: 'External rate sourcing request'
        }
      })
    }

    // Calculate margins if customer pricing exists
    let customerAmount = null
    let margin = null
    let marginPercentage = null

    if (quote.pricing?.totalPrice) {
      customerAmount = quote.pricing.totalPrice
      margin = customerAmount - parseFloat(carrierAmount)
      marginPercentage = (margin / customerAmount) * 100
    }

    // Create or update carrier quote
    const existingCarrierQuote = await prisma.carrierQuote.findFirst({
      where: {
        carrierRequestId: carrierRequest.id,
        carrierQuoteId: carrierQuoteId
      }
    })

    let carrierQuoteRecord
    if (existingCarrierQuote) {
      // Update existing quote
      carrierQuoteRecord = await prisma.carrierQuote.update({
        where: { id: existingCarrierQuote.id },
        data: {
          status: 'RECEIVED',
          carrierAmount: parseFloat(carrierAmount),
          customerAmount: customerAmount,
          margin: margin,
          marginPercentage: marginPercentage,
          estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
          estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
          transitDays: transitDays ? transitDays.toString() : null,
          transportType: transportType?.toUpperCase() || null,
          paymentTerms: paymentTerms || null,
          validUntil: validUntil ? new Date(validUntil) : null,
          responseMessage: responseMessage || null,
          attachmentUrls: attachments,
          receivedAt: new Date(),
          updatedAt: new Date()
        }
      })
    } else {
      // Create new carrier quote
      carrierQuoteRecord = await prisma.carrierQuote.create({
        data: {
          carrierRequestId: carrierRequest.id,
          quoteId: quote.id,
          carrierId: carrierId,
          carrierQuoteId: carrierQuoteId || `CQ-${Date.now()}-${carrierId}`,
          status: 'RECEIVED',
          carrierAmount: parseFloat(carrierAmount),
          customerAmount: customerAmount,
          margin: margin,
          marginPercentage: marginPercentage,
          estimatedPickupDate: estimatedPickupDate ? new Date(estimatedPickupDate) : null,
          estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
          transitDays: transitDays ? transitDays.toString() : null,
          transportType: transportType?.toUpperCase() || null,
          paymentTerms: paymentTerms || null,
          validUntil: validUntil ? new Date(validUntil) : null,
          responseMessage: responseMessage || null,
          attachmentUrls: attachments,
          receivedAt: new Date()
        }
      })
    }

    // Update carrier request status
    await prisma.carrierQuoteRequest.update({
      where: { id: carrierRequest.id },
      data: {
        status: 'RESPONDED',
        responseReceivedAt: new Date()
      }
    })

    // Check if this is the cheapest quote and auto-update quote carrier cost
    const cheapestQuote = await prisma.carrierQuote.findFirst({
      where: {
        quoteId: quote.id,
        status: 'RECEIVED'
      },
      orderBy: {
        carrierAmount: 'asc'
      }
    })

    let updatedQuote = null
    if (cheapestQuote && cheapestQuote.id === carrierQuoteRecord.id) {
      // This is the new cheapest quote - update the main quote
      const carrierCostPerVehicle = quote.vehicles.length > 1 
        ? Math.round(carrierQuoteRecord.carrierAmount / quote.vehicles.length)
        : carrierQuoteRecord.carrierAmount

      updatedQuote = await prisma.quote.update({
        where: { id: quote.id },
        data: {
          carrierCost: carrierQuoteRecord.carrierAmount,
          carrierCostPerVehicle: carrierCostPerVehicle,
          selectedCarrierQuoteId: carrierQuoteRecord.carrierQuoteId,
          margin: carrierQuoteRecord.margin,
          marginPercentage: carrierQuoteRecord.marginPercentage,
          profit: carrierQuoteRecord.margin,
          // Auto-update status if appropriate
          ...(quote.status === 'sourcing_rates' && {
            status: 'ready_for_review'
          }),
          updatedAt: new Date()
        }
      })

      // Mark this quote as selected
      await prisma.carrierQuote.updateMany({
        where: { quoteId: quote.id },
        data: { selectedForCustomer: false }
      })

      await prisma.carrierQuote.update({
        where: { id: carrierQuoteRecord.id },
        data: {
          selectedForCustomer: true,
          selectedAt: new Date()
        }
      })
    }

    // Prepare response data
    const responseData = {
      carrierQuote: {
        id: carrierQuoteRecord.id,
        carrierQuoteId: carrierQuoteRecord.carrierQuoteId,
        carrierAmount: carrierQuoteRecord.carrierAmount,
        margin: carrierQuoteRecord.margin,
        marginPercentage: carrierQuoteRecord.marginPercentage,
        isSelected: cheapestQuote?.id === carrierQuoteRecord.id,
        receivedAt: carrierQuoteRecord.receivedAt
      },
      quote: {
        id: quote.id,
        quoteId: quote.quoteId,
        status: updatedQuote?.status || quote.status,
        carrierCost: updatedQuote?.carrierCost || quote.carrierCost,
        margin: updatedQuote?.margin || quote.margin,
        statusChanged: updatedQuote?.status !== quote.status
      },
      carrier: {
        id: carrier.id,
        name: carrier.name
      }
    }

    return NextResponse.json({
      success: true,
      data: responseData,
      message: `Carrier quote received successfully${cheapestQuote?.id === carrierQuoteRecord.id ? ' and set as cheapest option' : ''}`
    })

  } catch (error) {
    console.error('Error processing rate sourcing webhook:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to process carrier quote',
        details: error.message 
      },
      { status: 500 }
    )
  }
}

// GET /api/webhooks/rate-sourcing - Health check endpoint
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Rate sourcing webhook endpoint is active',
    timestamp: new Date().toISOString()
  })
}